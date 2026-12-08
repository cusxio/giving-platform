import { createFileRoute } from '@tanstack/react-router'
import * as v from 'valibot'

import { config } from '#/core/brand/config'
import type { FundSearch } from '#/routes/-hooks/fund-search'
import { parseFundSearch } from '#/routes/-hooks/fund-search'

import type { AuthStep } from './-components/auth-form'
import { AuthForm, parseAuthStep } from './-components/auth-form'

const receiptSchema = v.pipe(v.string(), v.regex(/^[A-Za-z0-9_]{1,64}$/u))

export const Route = createFileRoute('/(auth)/auth/login')({
  component: RouteComponent,

  head: () => ({ meta: [{ title: `Login · ${config.entity}` }] }),

  validateSearch(search): AuthStep & FundSearch & { receipt?: string } {
    // A gift ID, so sign in can only lead back to a receipt.
    const receipt = v.safeParse(receiptSchema, search.receipt)
    // "Sign in and keep this gift" names the gift's amounts, so the review opens on them after.
    const gift = parseFundSearch(search)

    return {
      ...parseAuthStep(search),
      receipt: receipt.success ? receipt.output : undefined,
      ...gift,
    }
  },
})

function RouteComponent() {
  const { email, receipt, step, ...gift } = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <AuthForm
      email={email}
      from={{ gift, receipt }}
      mode="login"
      onStep={(next) => void navigate({ search: (search) => ({ ...search, ...next }) })}
      step={step}
    />
  )
}
