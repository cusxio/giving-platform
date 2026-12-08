import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { config } from '#/core/brand'
import { Logo } from '#/core/brand/logo'

import { AppShell } from './app-shell'
import { CloseIcon } from './icons'
import { InkArt } from './ink-art'

/**
 * Sign in, sign up and the welcome steps: the ink behind, the wordmark, and one column. The column
 * rises on first load only, so a step change paints at once.
 */
export function AuthFrame(props: { children: ReactNode; closable?: boolean }) {
  const { children, closable = true } = props
  return (
    <AppShell variant="auth">
      <div className="auth">
        <div className="auth-art">
          <InkArt />
        </div>
        <header className="auth-bar">
          <Link aria-label="Collective, give" className="word" to="/">
            <Logo />
          </Link>
          {closable && (
            <Link aria-label="Close and go back to giving" className="xbtn glass" to="/">
              <CloseIcon />
            </Link>
          )}
        </header>
        <div className="auth-card">
          <div className="auth-form">{children}</div>
          <p className="auth-foot">
            <a href={config.termsURL}>Terms of Service</a>
            <a href={config.privacyURL}>Privacy Policy</a>
          </p>
        </div>
      </div>
    </AppShell>
  )
}
