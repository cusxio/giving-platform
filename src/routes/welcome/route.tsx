import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'

import { AuthFrame } from '#/components/auth-frame'
import { config } from '#/core/brand'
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

/** The steps after sign up. They cannot be skipped, so the frame has no close. */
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
  const progress = `Step ${(at + 1).toString()} of ${steps.length.toString()}`

  return (
    <AuthFrame closable={false}>
      <div className="mb-6 flex flex-col gap-2">
        <span aria-hidden className="text-label text-fg-label uppercase">
          {progress}
        </span>
        <progress
          aria-label="Account setup"
          aria-valuetext={progress}
          className="sr-only"
          max={steps.length}
          value={at + 1}
        />
        <div aria-hidden className="flex gap-1">
          {steps.map((name, index) => (
            <span
              className={cx('h-1 flex-1 rounded-full', index <= at ? 'bg-fg' : 'bg-well')}
              key={name}
            />
          ))}
        </div>
      </div>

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
    </AuthFrame>
  )
}
