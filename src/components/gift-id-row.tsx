import { useEffect, useState } from 'react'

import { shortGiftId } from '#/core/formatters'
import { cx } from '#/styles/cx'

import { CheckIcon, CopyIcon } from './icons'

/**
 * The gift ID a donor reads out to finance. Pressing it copies the whole ID. `iconOnly` draws just
 * the icon, beside an ID the page already shows in full.
 */
export function CopyGiftId(props: { className?: string; iconOnly?: boolean; id: string }) {
  const { className, iconOnly = false, id } = props
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const timer = copied
      ? setTimeout(() => {
          setCopied(false)
        }, 1400)
      : undefined
    return () => {
      clearTimeout(timer)
    }
  }, [copied])

  return (
    <button
      aria-label={`Copy the gift ID ${id}`}
      className={cx('flex h-11 press items-center gap-2', className)}
      onClick={() => {
        void navigator.clipboard?.writeText(id).then(() => {
          setCopied(true)
        })
      }}
      type="button"
    >
      {!iconOnly && (
        <span className="font-mono text-small">{copied ? 'Copied' : shortGiftId(id)}</span>
      )}
      {iconOnly && copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
      <output aria-live="polite" className="sr-only">
        {copied ? 'Gift ID copied.' : ''}
      </output>
    </button>
  )
}

/** The gift ID on its own row, for a page that has nothing else to show of the gift. */
export function GiftIdRow(props: { id: string }) {
  return (
    <div className="flex h-12 items-center justify-between gap-3 rounded-well bg-well pr-1 pl-4">
      <span className="text-fg-secondary">Gift ID</span>
      <CopyGiftId className="rounded-full px-3 text-fg-secondary" id={props.id} />
    </div>
  )
}
