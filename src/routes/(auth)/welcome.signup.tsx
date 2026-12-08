import { createFileRoute } from '@tanstack/react-router'

import { config } from '#/core/brand/config'

import type { AuthStep } from './-components/auth-form'
import { AuthForm, parseAuthStep } from './-components/auth-form'

export const Route = createFileRoute('/(auth)/welcome/signup')({
  component: RouteComponent,

  head: () => ({ meta: [{ title: `Sign up · ${config.entity}` }] }),

  validateSearch: (search): AuthStep => parseAuthStep(search),
})

function RouteComponent() {
  const { email, step } = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <AuthForm
      email={email}
      mode="signup"
      onStep={(next) => void navigate({ search: next })}
      step={step}
    />
  )
}
