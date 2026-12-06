import { createFileRoute } from '@tanstack/react-router'
import * as v from 'valibot'

import { config } from '#/core/brand/config'
import type { FundSearch } from '#/routes/-hooks/fund-search'
import { parseFundSearch } from '#/routes/-hooks/fund-search'

import { AuthForm } from './-components/auth-form'

const searchSchema = v.object({ email: v.optional(v.pipe(v.string(), v.toLowerCase(), v.email())) })

export const Route = createFileRoute('/(auth)/auth/login')({
  component: RouteComponent,

  head: () => ({ meta: [{ title: `Login · ${config.entity}` }] }),

  validateSearch(search): FundSearch & { email?: string } {
    const parseResult = v.safeParse(searchSchema, search)
    // "Sign in and keep this gift" names the gift's amounts, so the review opens on them after.
    const gift = parseFundSearch(search)

    return { email: parseResult.success ? parseResult.output.email : undefined, ...gift }
  },
})

function RouteComponent() {
  const { email, ...gift } = Route.useSearch()

  return <AuthForm email={email} gift={gift} mode="login" />
}
