import type { MouseEvent, PointerEvent } from 'react'
import { useRef, useState } from 'react'

/** Horizontal travel before a touch counts as a scrub rather than a tap or a scroll. */
const SCRUB_AFTER_PX = 10

/**
 * A finger dragged sideways across `count` equal columns picks the one under it at once. The
 * element keeps `touch-action: pan-y`, so a vertical drag still scrolls the page, and the tap
 * that ends a scrub picks nothing more. A mouse is left alone: it picks by hovering.
 */
export function useScrub(count: number, onPick: (index: number) => void) {
  const [scrubbing, setScrubbing] = useState(false)
  const touch = useRef<{ id: number; scrubbing: boolean; x: number } | null>(null)
  const swallowClick = useRef(false)

  const end = (event: PointerEvent) => {
    if (touch.current?.id !== event.pointerId) {
      return
    }
    swallowClick.current = touch.current.scrubbing
    touch.current = null
    setScrubbing(false)
  }

  return {
    scrubbing,
    handlers: {
      onClickCapture(event: MouseEvent) {
        if (swallowClick.current) {
          swallowClick.current = false
          event.preventDefault()
          event.stopPropagation()
        }
      },
      onPointerCancel: end,
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.pointerType !== 'mouse' && touch.current === null) {
          touch.current = { id: event.pointerId, scrubbing: false, x: event.clientX }
          swallowClick.current = false
        }
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const { current } = touch
        if (current?.id !== event.pointerId) {
          return
        }
        if (!current.scrubbing) {
          if (Math.abs(event.clientX - current.x) < SCRUB_AFTER_PX) {
            return
          }
          current.scrubbing = true
          event.currentTarget.setPointerCapture(event.pointerId)
          setScrubbing(true)
        }
        const box = event.currentTarget.getBoundingClientRect()
        const index = Math.floor(((event.clientX - box.left) / box.width) * count)
        onPick(Math.min(count - 1, Math.max(0, index)))
      },
      onPointerUp: end,
    },
  }
}
