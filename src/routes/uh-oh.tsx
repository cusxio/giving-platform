import { Link, createFileRoute } from '@tanstack/react-router'
import * as v from 'valibot'

import { Error } from '#/components/error'
import { GiftIdRow } from '#/components/gift-id-row'
import { HeaderLogo } from '#/components/header-logo'
import { ClockIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { config } from '#/core/brand'
import { cx } from '#/styles/cx'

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
    <div className="flex min-h-dvh flex-col px-4">
      <HeaderLogo />

      <main className="flex flex-1 flex-col gap-3.5 px-1 pt-5">
        <span className="flex size-14 shrink-0 animate-pop items-center justify-center rounded-full bg-confirming-tint text-confirming">
          <ClockIcon size={26} />
        </span>
        <h1 className="animate-rise text-display tracking-[-0.025em] text-balance [animation-delay:120ms]">
          We couldn’t load your receipt
        </h1>
        <p className="animate-rise text-pretty text-fg-secondary [animation-delay:180ms]">
          Your payment may still have gone through.{' '}
          <span className="font-medium text-fg">Please don’t pay again yet.</span>
        </p>

        <ol
          aria-label="What to do"
          className="mt-1.5 flex animate-rise flex-col rounded-well bg-well px-4 py-0.5 [animation-delay:220ms]"
        >
          {steps.map((step, index) => (
            <Step index={index + 1} key={step.title} title={step.title}>
              {step.lead}
            </Step>
          ))}
          <Step index={steps.length + 1} title="Still unsure?">
            Email{' '}
            <a className="text-link hover:text-link-hover" href={mail}>
              {config.email.finance}
            </a>{' '}
            with the gift ID below.
          </Step>
        </ol>

        <div className="animate-rise [animation-delay:260ms]">
          <GiftIdRow id={gift} />
        </div>
      </main>

      <div className="flex animate-rise flex-col gap-2 pt-4 pb-5 [animation-delay:300ms]">
        <Link
          className={cx(buttonVariants.main, 'w-full')}
          params={{ transactionId: gift }}
          to="/transaction/receipt/$transactionId"
        >
          Open the receipt
        </Link>
        <Link className={cx(buttonVariants.text, 'h-12 w-full text-base')} replace to="/">
          Back to home
        </Link>
      </div>
    </div>
  )
}

function Step(props: { children: React.ReactNode; index: number; title: string }) {
  const { children, index, title } = props
  return (
    <li className="flex items-start gap-3 border-hairline py-3 not-first:border-t">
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
