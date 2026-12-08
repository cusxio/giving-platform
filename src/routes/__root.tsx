import geistMonoFont from '@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2?url'
import geistFont from '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url'
import { TanStackDevtools } from '@tanstack/react-devtools'
import type { QueryClient } from '@tanstack/react-query'
import { ReactQueryDevtoolsPanel } from '@tanstack/react-query-devtools'
import { HeadContent, Scripts, createRootRouteWithContext } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { lazy } from 'react'

import { useArrival } from '#/components/app-shell'
import { Error } from '#/components/error'
import { config } from '#/core/brand/config'
import { GiftAmountsProvider } from '#/routes/-hooks/gift-amounts'

import css from '#/styles/globals.css?url'

const Toaster = lazy(() => import('../components/ui/toaster/toaster'))

export const Route = createRootRouteWithContext<{
  isMaintenanceMode: boolean
  queryClient: QueryClient
}>()({
  errorComponent: Error,
  head: () => ({
    links: [
      { rel: 'preload', as: 'font', type: 'font/woff2', href: geistFont, crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: css },
    ],
    meta: [
      // oxlint-disable-next-line unicorn/text-encoding-identifier-case
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { name: 'theme-color', content: '#000000' },
      { name: 'color-scheme', content: 'dark' },
      { title: config.entity },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  useArrival()

  return (
    <html className="h-full" lang="en">
      <head>
        <HeadContent />
        <style
          dangerouslySetInnerHTML={{
            __html: `
@font-face {
  font-family: 'Geist Variable';
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  src: url('${geistFont}') format('woff2-variations');
  unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;
}

@font-face {
  font-family: 'Geist Mono Variable';
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  src: url('${geistMonoFont}') format('woff2-variations');
  unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;
}`,
          }}
        />
      </head>
      <body className="relative flex min-h-full flex-col">
        {/* The gift being built lives above the routes, so leaving Give and coming back keeps it. */}
        <GiftAmountsProvider>{children}</GiftAmountsProvider>
        {/* Sheets open here, outside the shell, so the shell can go inert under one. */}
        <div id="layer" />
        {import.meta.env.MODE === 'development' && (
          <TanStackDevtools
            config={{ position: 'bottom-left', triggerHidden: true }}
            plugins={[
              { name: 'TanStack Query', render: <ReactQueryDevtoolsPanel /> },
              { name: 'Tanstack Router', render: <TanStackRouterDevtoolsPanel /> },
            ]}
          />
        )}
        <Scripts />
        <Toaster />
      </body>
    </html>
  )
}
