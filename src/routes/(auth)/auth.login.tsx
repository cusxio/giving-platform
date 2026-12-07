import { createFileRoute } from '@tanstack/react-router'
import * as v from 'valibot'

import { config } from '#/core/brand/config'
import type { FundSearch } from '#/routes/-hooks/fund-search'
import { parseFundSearch } from '#/routes/-hooks/fund-search'

import { AuthForm } from './-components/auth-form'

const searchSchema = v.object({
  email: v.optional(v.pipe(v.string(), v.toLowerCase(), v.email())),
  // A gift ID, so sign in can only lead back to a receipt.
  receipt: v.optional(v.pipe(v.string(), v.regex(/^[A-Za-z0-9_]{1,64}$/u))),
})

export const Route = createFileRoute('/(auth)/auth/login')({
  component: RouteComponent,

  head: () => ({ meta: [{ title: `Login · ${config.entity}` }] }),

  validateSearch(search): FundSearch & { email?: string; receipt?: string } {
    const email = v.safeParse(searchSchema.entries.email, search.email)
    const receipt = v.safeParse(searchSchema.entries.receipt, search.receipt)
    // "Sign in and keep this gift" names the gift's amounts, so the review opens on them after.
    const gift = parseFundSearch(search)

    return {
      email: email.success ? email.output : undefined,
      receipt: receipt.success ? receipt.output : undefined,
      ...gift,
    }
  },
})

function RouteComponent() {
  const { email, receipt, ...gift } = Route.useSearch()

  return <AuthForm email={email} gift={gift} mode="login" receipt={receipt} />
}
