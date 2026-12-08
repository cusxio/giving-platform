import { Link, createFileRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import * as v from 'valibot'

import { AppShell } from '#/components/app-shell'
import { Error } from '#/components/error'
import { CopyGiftId } from '#/components/gift-id-row'
import { ClockIcon } from '#/components/icons'
import { Page } from '#/components/page'
import { buttonVariants } from '#/components/ui/button'
import { config } from '#/core/brand'

const searchSchema = v.object({
  gift: v.optional(v.pipe(v.string(), v.regex(/^[A-Za-z0-9]{1,64}$/u))),
})

export const Route = createFileRoute('/uh-oh')({
  component: RouteComponent,
  head: () => ({ meta: [{ title: `Something went wrong · ${config.entity}` }] }),
  validateSearch(search): v.InferOutput<typeof searchSchema> {
    const parsed = v.safeParse(searchSchema, search)
    return { gift: parsed.success ? parsed.output.gift : undefined }
  },
})

function RouteComponent() {
  const { gift } = Route.useSearch()
  return gift === undefined ? <Error /> : <ReceiptNotLoaded gift={gift} />
}

const steps = [
  { lead: 'eGHL sends a confirmation when a payment succeeds.', title: 'Check your email' },
  {
    lead: 'It updates as soon as eGHL confirms the payment.',
    title: 'Open the receipt for this gift',
  },
]

/** eGHL sent the donor back, but the gift could not be recorded. The money may have moved. */
function ReceiptNotLoaded(props: { gift: string }) {
  const { gift } = props
  const mail = `mailto:${config.email.finance}?subject=${encodeURIComponent(`Gift ${gift}`)}`

  return (
    <AppShell variant="bare">
      <Page className="flex flex-col gap-3 pt-6" width="col">
        <span aria-hidden className="msg-mark">
          <ClockIcon size={24} />
        </span>
        <h1 className="text-display text-balance">We couldn’t load your receipt</h1>
        <p className="text-pretty text-fg-secondary">
          Your payment may still have gone through.{' '}
          <span className="font-medium text-fg">Please don’t pay again yet.</span>
        </p>

        <ol aria-label="What to do" className="card rows px-4 py-1">
          {steps.map((step, index) => (
            <Step index={index + 1} key={step.title} title={step.title}>
              {step.lead}
            </Step>
          ))}
          <Step index={steps.length + 1} title="Still unsure?">
            Email{' '}
            <a className="linkish" href={mail}>
              {config.email.finance}
            </a>{' '}
            with the gift ID below.
          </Step>
        </ol>

        <div className="card flex items-center justify-between gap-3 py-1 pr-2 pl-4">
          <span className="text-fg-secondary">Gift ID</span>
          <CopyGiftId className="rounded-full px-2 text-fg-secondary" id={gift} />
        </div>

        <Link
          className={`${buttonVariants.main} w-full`}
          params={{ transactionId: gift }}
          to="/transaction/receipt/$transactionId"
        >
          Open the receipt
        </Link>
        <Link className={`${buttonVariants.text} w-full`} replace to="/">
          Back to home
        </Link>
      </Page>
    </AppShell>
  )
}

function Step(props: { children: ReactNode; index: number; title: string }) {
  const { children, index, title } = props
  return (
    <li className="flex items-start gap-3 py-3">
      <span
        aria-hidden
        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-raised text-small font-medium"
      >
        {index}
      </span>
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="font-medium">{title}</span>
        <span className="text-small text-pretty text-fg-secondary">{children}</span>
      </span>
    </li>
  )
}
