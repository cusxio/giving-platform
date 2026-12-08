import { Drawer } from '@base-ui/react/drawer'
import type { KeyboardEvent, ReactNode, RefObject } from 'react'
import { createContext, use, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { CloseIcon } from '#/components/icons'
import { useMediaQuery } from '#/hooks/use-media-query'

interface SheetProps {
  children: ReactNode
  /** Where focus goes when the sheet opens. The sheet itself by default. */
  initialFocus?: RefObject<HTMLElement | null>
  /** Where focus goes when the sheet closes. The element focused before it opened by default. */
  finalFocus?: RefObject<HTMLElement | null>
  /** The sheet's accessible name. */
  label: string
  /** While a payment opens, nothing closes the sheet and it can't be dragged. */
  locked?: boolean
  onOpenChange: (open: boolean) => void
  /** Runs once the sheet has finished rising or leaving. A route-driven sheet navigates here. */
  onOpenChangeComplete?: (open: boolean) => void
  open: boolean
}

const LockedContext = createContext(false)

/**
 * The scrim ignores taps this long after the sheet opens, so a slow double tap on a row never
 * closes the sheet the first tap opened. It matches each width's entrance.
 */
function scrimGuardMs() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return 160
  }
  return matchMedia('(min-width: 40rem)').matches ? 220 : 500
}

/**
 * A bottom sheet below 640px that a finger drags down to close, and a centred dialog from 640px.
 * Both are one Base UI Drawer: at 640px and up, and while locked, the popup opts out of swiping.
 */
export function Sheet(props: SheetProps) {
  const { children, finalFocus, initialFocus, label, locked = false, open } = props
  const { onOpenChange, onOpenChangeComplete } = props
  const wide = useMediaQuery('(min-width: 40rem)')
  const draggable = !wide && !locked
  const popup = useRef<HTMLDivElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const actions = useRef<Drawer.Root.Actions>(null)
  const readyAt = useRef(0)
  // Base UI plays the entrance only when `open` changes, so a sheet that mounts open (a route, a
  // deep link) opens a frame later and still rises.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setMounted(true)
    })
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [])
  const shown = open && mounted
  const release = useFingerRules(popup, actions, shown && draggable)

  useLayoutEffect(() => {
    if (!shown) {
      return
    }
    readyAt.current = performance.now() + scrimGuardMs()
    turnRound([popup.current, scrim.current])
  }, [shown])

  return (
    <LockedContext value={locked}>
      <Drawer.Root
        actionsRef={actions}
        disablePointerDismissal={locked}
        onOpenChange={(next, details) => {
          const early = details.reason === 'outside-press' && performance.now() < readyAt.current
          const held = details.reason === 'swipe' && release.current === 'stay'
          if (!next && (locked || early || held)) {
            details.cancel()
            return
          }
          onOpenChange(next)
        }}
        onOpenChangeComplete={onOpenChangeComplete}
        open={shown}
      >
        {/* A field near the foot stays above a phone's keyboard. */}
        <Drawer.VirtualKeyboardProvider>
          <Drawer.Portal container={layer()}>
            <Drawer.Backdrop className="scrim" ref={scrim} />
            <Drawer.Viewport className="sheet-frame">
              <Drawer.Popup
                aria-label={label}
                className="sheet"
                data-base-ui-swipe-ignore={draggable ? undefined : ''}
                finalFocus={finalFocus}
                initialFocus={initialFocus}
                onKeyDown={wrapTab}
                ref={popup}
              >
                <span aria-hidden className="grab" />
                {children}
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.Portal>
        </Drawer.VirtualKeyboardProvider>
      </Drawer.Root>
    </LockedContext>
  )
}

/** The title row: the sheet's heading and its close button. A scrolling sheet drags by this row. */
function SheetHeader(props: { children: ReactNode }) {
  const locked = use(LockedContext)
  return (
    <div className="between">
      <Drawer.Title className="title">{props.children}</Drawer.Title>
      <Drawer.Close aria-label="Close" className="xbtn" disabled={locked}>
        <CloseIcon />
      </Drawer.Close>
    </div>
  )
}

Sheet.Header = SheetHeader

/** Sheets render into the root's `#layer`, after the page. */
function layer() {
  return typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('#layer')
}

/**
 * A sheet reopened while it leaves turns round where it is and rises on its full entrance, as the
 * prototype's does. Left to Base UI, the exit runs one more frame and then reverses, and the browser
 * shortens a reversed transition, so the sheet would jump.
 */
function turnRound(elements: (HTMLElement | null)[]) {
  const leaving = elements.filter(
    (el): el is HTMLElement => el !== null && 'endingStyle' in el.dataset,
  )
  for (const el of leaving) {
    const { opacity, transform } = getComputedStyle(el)
    Object.assign(el.style, { opacity, transform, transition: 'none' })
    delete el.dataset.endingStyle
  }
  if (leaving.length === 0) {
    return
  }
  void document.body.offsetHeight
  for (const el of leaving) {
    Object.assign(el.style, { opacity: '', transform: '', transition: '' })
  }
}

const TABBABLE =
  'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea, [tabindex="0"]'

/**
 * Tab wraps inside the sheet in the same keystroke. Base UI's trap moves focus back a frame later,
 * so for one frame focus sits on a guard outside the sheet.
 */
function wrapTab(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== 'Tab') {
    return
  }
  const sheet = event.currentTarget
  const list = [...sheet.querySelectorAll<HTMLElement>(TABBABLE)]
  const first = list.at(0)
  const last = list.at(-1)
  if (!first || !last) {
    return
  }
  const at = document.activeElement
  if (event.shiftKey && (at === first || at === sheet)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && at === last) {
    event.preventDefault()
    first.focus()
  }
}

type Release = 'close' | 'stay' | null

/**
 * Base UI's Drawer carries the sheet under the finger. This layer holds it to the prototype's two
 * finger rules where Drawer's differ:
 * - One finger carries the sheet and any other is ignored. Drawer freezes the sheet while a second
 *   finger is down and ends the drag when it lifts.
 * - Letting go closes the sheet past 40% of its height, or on a flick of 0.5px/ms over 16px or
 *   more, measured over the last 100ms. Drawer closes past 50%, or at 0.5px/ms averaged over the
 *   whole drag.
 * It listens on the window in the capture phase, ahead of Drawer's document and React listeners. The
 * verdict it returns cancels a swipe close Drawer would make; when Drawer would spring the sheet
 * back instead, the layer closes it.
 */
function useFingerRules(
  popup: RefObject<HTMLElement | null>,
  actions: RefObject<Drawer.Root.Actions | null>,
  active: boolean,
) {
  const release = useRef<Release>(null)
  useEffect(
    () => (active ? listenToFingers(popup, actions, release) : undefined),
    [actions, active, popup],
  )
  return release
}

function listenToFingers(
  popup: RefObject<HTMLElement | null>,
  actions: RefObject<Drawer.Root.Actions | null>,
  release: RefObject<Release>,
) {
  let carry: number | null = null
  let samples: [number, number][] = []
  let relaying = false
  const carried = (list: TouchList) => [...list].find((t) => t.identifier === carry)
  const swiping = () => popup.current !== null && 'swiping' in popup.current.dataset

  const start = (event: TouchEvent) => {
    if (carry !== null) {
      if (swiping()) {
        event.stopImmediatePropagation()
      }
      return
    }
    const touch = event.touches.item(0)
    if (
      !touch ||
      !(event.target instanceof Node) ||
      popup.current?.contains(event.target) !== true
    ) {
      return
    }
    carry = touch.identifier
    samples = []
    release.current = null
  }
  const move = (event: TouchEvent) => {
    const touch = relaying || carry === null ? undefined : carried(event.touches)
    if (!touch) {
      return
    }
    samples.push([event.timeStamp, touch.clientY])
    while (samples.length > 2 && event.timeStamp - (samples[0]?.[0] ?? Infinity) > 100) {
      samples.shift()
    }
    if (event.touches.length === 1 || !swiping()) {
      return
    }
    // Drawer skips a move with two touches, so it gets this one with the carrying finger only.
    event.preventDefault()
    event.stopImmediatePropagation()
    const init = { touches: [touch], targetTouches: [touch], changedTouches: [touch] }
    const relay = new TouchEvent('touchmove', { ...init, bubbles: true, cancelable: true })
    relaying = true
    event.target?.dispatchEvent(relay)
    relaying = false
  }
  const end = (event: TouchEvent) => {
    if (carry === null) {
      return
    }
    if (carried(event.touches)) {
      if (swiping()) {
        event.stopImmediatePropagation()
      }
      return
    }
    carry = null
    const sheet = popup.current
    if (!sheet || !swiping()) {
      return
    }
    const travel = Number.parseFloat(sheet.style.getPropertyValue('--drawer-swipe-movement-y'))
    // A finger that stopped before it let go has no speed left, whatever it moved at earlier.
    const recent = samples.filter(([at]) => event.timeStamp - at <= 100)
    const [a, b] = [recent.at(0), recent.at(-1)]
    const speed = a && b && a !== b ? (b[1] - a[1]) / Math.max(1, b[0] - a[0]) : 0
    const shut = travel >= sheet.offsetHeight * 0.4 || (speed >= 0.5 && travel >= 16)
    release.current = shut ? 'close' : 'stay'
    // After Drawer has handled this release: if it sprang the sheet back, close it from there.
    setTimeout(() => {
      if (shut && !('swipeDismiss' in sheet.dataset)) {
        actions.current?.close()
      }
      release.current = null
    }, 0)
  }

  const options = { capture: true, passive: false }
  globalThis.addEventListener('touchstart', start, options)
  globalThis.addEventListener('touchmove', move, options)
  globalThis.addEventListener('touchend', end, options)
  globalThis.addEventListener('touchcancel', end, options)
  return () => {
    globalThis.removeEventListener('touchstart', start, options)
    globalThis.removeEventListener('touchmove', move, options)
    globalThis.removeEventListener('touchend', end, options)
    globalThis.removeEventListener('touchcancel', end, options)
  }
}
