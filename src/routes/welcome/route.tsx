import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'

import { AppShell } from '#/components/app-shell'
import { config } from '#/core/brand'
import { Logo } from '#/core/brand/logo'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { welcomeQuery } from '#/modules/account'
import { parseFundSearch } from '#/routes/-hooks/fund-search'
import { cx } from '#/styles/cx'

import type { Choice } from './-components/welcome-done'
import { WelcomeDone } from './-components/welcome-done'
import { WelcomeForm } from './-components/welcome-form'
import { WelcomeGifts, totalOf } from './-components/welcome-gifts'
import { WelcomeIntro } from './-components/welcome-intro'

export const Route = createFileRoute('/welcome')({
  component: RouteComponent,

  head: () => ({ meta: [{ title: `Welcome · ${config.entity}` }] }),

  async loader({ context, deps }) {
    const { user } = await context.queryClient.query({ ...welcomeQuery(), staleTime: 'static' })

    if (user.journey !== null) {
      throw redirect({ replace: true, search: deps, to: '/' })
    }
  },

  loaderDeps: ({ search }) => search,

  // A gift the donor started before signing in waits here and opens again once they finish.
  validateSearch: parseFundSearch,
})

type Step = 'done' | 'form' | 'gifts' | 'intro'

function RouteComponent() {
  const { data } = useSuspenseQueryDeferred(welcomeQuery())
  const { earlierGifts, user } = data
  const gift = Route.useSearch()
  const hasEarlierGifts = earlierGifts.length > 0
  const steps: Step[] = hasEarlierGifts
    ? ['intro', 'form', 'gifts', 'done']
    : ['intro', 'form', 'done']
  const [step, setStep] = useState<Step>('intro')
  const [choice, setChoice] = useState<Choice>('none')
  const at = steps.indexOf(step)

  return (
    <AppShell variant="auth">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-6">
        <header className="flex flex-col gap-2.5 pb-2">
          <div className="flex h-14 items-center justify-between">
            <Logo className="w-24 fill-current" />
            <span className="text-small text-fg-label">
              Step {at + 1} of {steps.length}
            </span>
          </div>
          <progress
            aria-label="Account setup"
            aria-valuetext={`Step ${(at + 1).toString()} of ${steps.length.toString()}`}
            className="sr-only"
            max={steps.length}
            value={at + 1}
          />
          <div aria-hidden className="flex gap-1.5">
            {steps.map((name, index) => (
              <span
                className={cx(
                  'h-0.75 flex-1 rounded-full transition-colors duration-150',
                  index <= at ? 'bg-fg' : 'bg-raised',
                )}
                key={name}
              />
            ))}
          </div>
        </header>

        <div className="flex flex-1 flex-col">
          {step === 'intro' && (
            <WelcomeIntro
              email={user.email}
              onStart={() => {
                setStep('form')
              }}
            />
          )}
          {step === 'form' && (
            <WelcomeForm
              hasEarlierGifts={hasEarlierGifts}
              onSaved={() => {
                setStep(hasEarlierGifts ? 'gifts' : 'done')
              }}
              user={user}
            />
          )}
          {step === 'gifts' && (
            <WelcomeGifts
              email={user.email}
              gifts={earlierGifts}
              onChosen={(chosen) => {
                setChoice(chosen)
                setStep('done')
              }}
            />
          )}
          {step === 'done' && (
            <WelcomeDone
              choice={choice}
              earlier={{ count: earlierGifts.length, total: totalOf(earlierGifts) }}
              firstName={user.firstName ?? ''}
              gift={gift}
            />
          )}
        </div>
      </div>
    </AppShell>
  )
}
