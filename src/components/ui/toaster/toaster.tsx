import { Toaster as SonnerToaster } from 'sonner'

/**
 * Errors only. On a phone a toast sits above the tab bar, across the width; on a desk, at the
 * bottom right. `--above-bar` in components.css clears the tab bar wherever it shows.
 */
export default function Toaster() {
  return (
    <SonnerToaster
      mobileOffset={{ bottom: 'var(--above-bar)', left: 16, right: 16 }}
      offset={{ bottom: 'var(--above-bar)', right: 24 }}
      position="bottom-right"
      theme="dark"
      toastOptions={{
        classNames: { description: 'text-fg-secondary!', icon: 'text-error' },
        style: {
          background: 'var(--color-sheet)',
          border: 0,
          borderRadius: 'var(--radius-well)',
          boxShadow: 'var(--shadow-edge), var(--shadow-float)',
          color: 'var(--color-fg)',
          fontSize: 'var(--text-body)',
        },
      }}
    />
  )
}
