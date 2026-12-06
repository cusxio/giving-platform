import { useEffect, useState } from 'react'

import { shortGiftId } from '#/core/formatters'

import { CopyIcon } from './icons'

/** The gift ID a donor reads out to finance. Pressing it copies the whole ID. */
export function GiftIdRow(props: { id: string }) {
  const { id } = props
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
    <div className="flex flex-col gap-1">
      <div className="flex h-12 items-center justify-between gap-3 rounded-well bg-well pr-1 pl-4">
        <span className="text-fg-secondary">Gift ID</span>
        <button
          aria-label={`Copy the gift ID ${id}`}
          className="flex h-11 press items-center gap-2 rounded-full px-3"
          onClick={() => {
            void navigator.clipboard?.writeText(id).then(() => {
              setCopied(true)
            })
          }}
          type="button"
        >
          <span className="font-mono text-small">{copied ? 'Copied' : shortGiftId(id)}</span>
          <CopyIcon className="text-fg-secondary" size={16} />
        </button>
      </div>
      <output aria-live="polite" className="block min-h-4.5 px-1 text-small text-fg-label">
        {copied ? 'Gift ID copied.' : ''}
      </output>
    </div>
  )
}
