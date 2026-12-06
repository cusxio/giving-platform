import type { CSSProperties } from 'react'
import { Toaster as SonnerToaster } from 'sonner'

export default function Toaster() {
  return (
    <SonnerToaster
      richColors
      style={
        {
          '--border-radius': 'var(--radius-well)',
          '--error-bg': 'var(--color-missed-tint)',
          '--error-border': 'var(--color-missed-tint)',
          '--error-text': 'var(--color-missed)',
          '--info-bg': 'var(--color-well)',
          '--info-border': 'var(--color-hairline-strong)',
          '--info-text': 'var(--color-fg)',
          '--normal-bg': 'var(--color-well)',
          '--normal-border': 'var(--color-hairline-strong)',
          '--normal-text': 'var(--color-fg)',
          '--success-bg': 'var(--color-went-tint)',
          '--success-border': 'var(--color-went-tint)',
          '--success-text': 'var(--color-went)',
          '--warning-bg': 'var(--color-confirming-tint)',
          '--warning-border': 'var(--color-confirming-tint)',
          '--warning-text': 'var(--color-confirming)',
        } as CSSProperties
      }
      theme="dark"
    />
  )
}
