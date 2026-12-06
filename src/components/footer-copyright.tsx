import { config } from '#/core/brand'
import { clientTz, now } from '#/core/date'

export function FooterCopyright() {
  return (
    <footer className="flex h-12 items-center justify-center px-4">
      <p className="text-center text-small text-fg-label">
        © {now(clientTz).getFullYear()} {config.entity}. All rights reserved.
      </p>
    </footer>
  )
}
