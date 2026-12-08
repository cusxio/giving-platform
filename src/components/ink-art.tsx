import { useEffect, useRef } from 'react'

/*
 * The sign-in art is Paper's Mesh Gradient (https://shaders.paper.design/mesh-gradient). Its
 * fragment shader is ported to WebGL 1 from @paper-design/shaders, which is licensed under
 * Apache-2.0. Powered by Paper Shaders.
 */
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res; uniform float u_time; uniform vec3 u_colors[4];
uniform float u_distortion; uniform float u_swirl; uniform float u_grainOverlay;
vec2 rotate(vec2 uv, float th) { return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv; }
float hash21(vec2 p) { p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1; p += dot(p, p + 19.19); return fract(p.x * p.y); }
float valueNoise(vec2 st) {
  vec2 i = floor(st); vec2 f = fract(st);
  float a = hash21(i); float b = hash21(i + vec2(1.0, 0.0)); float c = hash21(i + vec2(0.0, 1.0)); float d = hash21(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
vec2 getPosition(int i, float t) {
  float a = float(i) * .37;
  float b = .6 + fract(float(i) / 3.) * .9;
  float c = .8 + fract(float(i + 1) / 4.);
  return .5 + .5 * vec2(sin(t * b + a), cos(t * c + a * 1.5));
}
void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * u_res) / max(u_res.x, u_res.y) + .5;
  vec2 grainUV = uv * 1000.;
  float t = .5 * (u_time + 41.5);
  float radius = smoothstep(0., 1., length(uv - .5));
  float center = 1. - radius;
  for (float i = 1.; i <= 2.; i++) {
    uv.x += u_distortion * center / i * sin(t + i * .4 * smoothstep(.0, 1., uv.y)) * cos(.2 * t + i * 2.4 * smoothstep(.0, 1., uv.y));
    uv.y += u_distortion * center / i * cos(t + i * 2. * smoothstep(.0, 1., uv.x));
  }
  vec2 uvRotated = rotate(uv - vec2(.5), -3. * u_swirl * radius) + vec2(.5);
  vec3 color = vec3(0.); float totalWeight = 0.;
  for (int i = 0; i < 4; i++) {
    float dist = pow(length(uvRotated - getPosition(i, t)), 3.5);
    float weight = 1. / (dist + 1e-3);
    color += u_colors[i] * weight; totalWeight += weight;
  }
  color /= max(1e-4, totalWeight);
  float g = mix(valueNoise(rotate(grainUV, 1.) + vec2(3.)), valueNoise(rotate(grainUV, 2.) + vec2(-1.)), .5);
  float v = pow(g, 1.3) * 2. - 1.;
  color = mix(color, vec3(step(0., v)), min(1., .35 * pow(u_grainOverlay * abs(v), .8)));
  gl_FragColor = vec4(color, 1.);
}`

const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'

/** Ink: two greys moving through black. */
const INK = {
  colors: ['#8a8a8f', '#000000', '#1c1c1e', '#000000'],
  distortion: 1,
  grain: 0.06,
  speed: 0.5,
  swirl: 0.2,
}

/** The art never draws more than this many pixels per CSS pixel. */
const MAX_DENSITY = 1.5

/**
 * The moving ink behind sign in. It draws one still frame under reduced motion, and shows plain
 * black before it loads or if WebGL is missing.
 */
export function InkArt() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => (ref.current === null ? undefined : paint(ref.current)), [])
  return <canvas aria-hidden ref={ref} />
}

/** Starts drawing into the canvas and returns what stops it. */
function paint(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false })
  const program = gl === null ? null : link(gl)
  if (gl === null || program === null) {
    // No WebGL: the black behind the canvas stays.
    return () => {}
  }

  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

  const uniform = (name: string) => gl.getUniformLocation(program, name)
  gl.uniform3fv(uniform('u_colors'), INK.colors.flatMap(rgb))
  gl.uniform1f(uniform('u_distortion'), INK.distortion)
  gl.uniform1f(uniform('u_swirl'), INK.swirl)
  gl.uniform1f(uniform('u_grainOverlay'), INK.grain)
  const resolution = uniform('u_res')
  const time = uniform('u_time')

  const still = globalThis.matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0

  const draw = (now: number) => {
    const density = Math.min(globalThis.devicePixelRatio || 1, MAX_DENSITY)
    const width = Math.max(1, Math.round(canvas.clientWidth * density))
    const height = Math.max(1, Math.round(canvas.clientHeight * density))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
    }
    gl.uniform2f(resolution, width, height)
    gl.uniform1f(time, still.matches ? 0 : (now / 1000) * INK.speed)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  const run = (now: number) => {
    draw(now)
    frame = still.matches ? 0 : requestAnimationFrame(run)
  }

  const restart = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(run)
  }

  // A still frame has no loop to notice a new size, so a resize draws it again.
  const resized = new ResizeObserver(() => {
    if (still.matches) {
      restart()
    }
  })

  const lost = (event: Event) => {
    event.preventDefault()
    cancelAnimationFrame(frame)
  }

  resized.observe(canvas)
  still.addEventListener('change', restart)
  canvas.addEventListener('webglcontextlost', lost)
  restart()

  return () => {
    cancelAnimationFrame(frame)
    resized.disconnect()
    still.removeEventListener('change', restart)
    canvas.removeEventListener('webglcontextlost', lost)
  }
}

function link(gl: WebGLRenderingContext) {
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (shader === null) {
      return null
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  return gl.getProgramParameter(program, gl.LINK_STATUS) === true ? program : null
}

function rgb(hex: string) {
  return [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
}
