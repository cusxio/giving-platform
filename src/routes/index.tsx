import { createFileRoute, Link, redirect } from '@tanstack/react-router'

import { FundDot } from '#/components/fund-mark'
import { BarrierIcon, RepeatIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { Logo } from '#/core/brand/logo'
import { now } from '#/core/date'
import { createCurrencyFormatter } from '#/core/formatters'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { currentUserQuery, useOptionalAuthUser } from '#/modules/account'
import type { LastGift } from '#/modules/history'
import { fundOf, lastGiftQuery } from '#/modules/history'
import { savedPaymentMethodsQuery } from '#/modules/payments'

import { GiveHeader } from './-components/give-header'
import { GivingForm } from './-components/giving-form/giving-form'
import { linkedGift, opensOnDetails, parseFundSearch } from './-hooks/fund-search'
import { backAfterGap, lastGiftDay } from './-hooks/last-gift'
import { useGivingUrl } from './-hooks/use-giving-url'

export const Route = createFileRoute('/')({
  async beforeLoad({ context, search }) {
    if (context.isMaintenanceMode) {
      return { donor: null, isMaintenanceMode: true }
    }

    const result = await context.queryClient.query({ ...currentUserQuery(), staleTime: 'static' })

    if (result.type === 'SUCCESS' && result.value.user.journey === null) {
      throw redirect({ replace: true, search, to: '/welcome' })
    }

    const donor =
      result.type === 'SUCCESS' && result.value.user.journey !== null
        ? { journey: result.value.user.journey, userId: result.value.user.id }
        : null

    return {
      donor,
      isMaintenanceMode: false,
      shouldPreloadPaymentMethods: donor !== null && opensOnDetails(linkedGift(search)),
    }
  },

  component: RouteComponent,

  async loader({ context }) {
    const { donor, queryClient } = context
    await Promise.all([
      context.shouldPreloadPaymentMethods === true &&
        queryClient.query({ ...savedPaymentMethodsQuery(true), staleTime: 'static' }),
      donor !== null &&
        queryClient.query({ ...lastGiftQuery(donor.userId, donor.journey), staleTime: 'static' }),
    ])
  },

  validateSearch: parseFundSearch,
})

const ringgit = createCurrencyFormatter({ showSymbol: true })

function IndexContent() {
  const authUser = useOptionalAuthUser()
  const user = authUser?.user
  const { donor } = Route.useRouteContext()
  const { gift, setFundsInUrl, clearUrl } = useGivingUrl()

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-118 flex-col px-4 lg:max-w-268 lg:pb-16">
      <GiveHeader
        donor={
          user && {
            initial: (user.firstName ?? user.email).charAt(0).toUpperCase(),
            privacyMode: authUser?.userSettings.privacyMode ?? false,
          }
        }
      />
      <main className="pt-6 lg:pt-7">
        <GivingForm
          gift={gift}
          initialView={opensOnDetails(gift) ? 'details' : 'amounts'}
          hero={<GiveHero donor={donor} firstName={user?.firstName ?? ''} />}
          lastGift={
            donor && (
              <LastGift donor={donor} privacyMode={authUser?.userSettings.privacyMode ?? false} />
            )
          }
          onBack={clearUrl}
          onContinue={setFundsInUrl}
          user={user}
        />
      </main>
    </div>
  )
}

interface Donor {
  journey: Parameters<typeof lastGiftQuery>[1]
  userId: number
}

interface GiveHeroProps {
  donor: Donor | null
  firstName: string
}

function GiveHero(props: GiveHeroProps) {
  const { donor, firstName } = props
  return (
    <div className="flex flex-col gap-1.5 pb-2 lg:px-1">
      <h1 className="text-display tracking-[-0.025em]">
        I would <span className="text-love">love</span> to give,
      </h1>
      <p className="text-[15px] text-fg-secondary">
        {donor && firstName !== '' ? <Lead donor={donor} firstName={firstName} /> : defaultLead}
      </p>
    </div>
  )
}

const defaultLead = 'to Collective Central. Pick a fund and an amount.'

function Lead(props: { donor: Donor; firstName: string }) {
  const { donor, firstName } = props
  const { data: lastGift } = useSuspenseQueryDeferred(lastGiftQuery(donor.userId, donor.journey))
  return lastGift !== null && backAfterGap(lastGift.date, now())
    ? `Good to see you, ${firstName}. Pick a fund and an amount.`
    : defaultLead
}

function LastGift(props: { donor: Donor; privacyMode: boolean }) {
  const { donor, privacyMode } = props
  const { data: lastGift } = useSuspenseQueryDeferred(lastGiftQuery(donor.userId, donor.journey))
  return lastGift && <LastGiftCard lastGift={lastGift} privacyMode={privacyMode} today={now()} />
}

interface LastGiftCardProps {
  lastGift: LastGift
  privacyMode: boolean
  today: Date
}

function LastGiftCard(props: LastGiftCardProps) {
  const { lastGift, privacyMode, today } = props
  return (
    <section
      aria-label="Your last gift"
      className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-4 lg:-mx-5 lg:rounded-none lg:border-x-0 lg:border-t-0 lg:bg-transparent lg:px-5 lg:pt-0 lg:pb-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-label text-fg-label uppercase">
          Your last gift · {lastGiftDay(lastGift.date, today)}
        </span>
        <span className="text-[16px] font-medium tabular-nums">
          {ringgit.format(lastGift.amount, privacyMode)}
        </span>
      </div>
      <ul className="flex flex-wrap gap-2">
        {lastGift.items.map((item) => {
          const fund = fundOf(item.fundName)
          return (
            <li
              className="flex h-7 items-center gap-1.5 rounded-full bg-well px-2.5 text-[13px] text-fg-chip"
              key={item.fundName}
            >
              {fund && <FundDot fund={fund} />}
              {item.fundName} {ringgit.format(item.amount, privacyMode)}
            </li>
          )
        })}
      </ul>
      <Link className={buttonVariants.second} search={lastGift.give} to="/">
        <RepeatIcon className="hidden lg:block" size={16} />
        Give the same again
      </Link>
    </section>
  )
}

function RouteComponent() {
  const { isMaintenanceMode } = Route.useRouteContext()

  if (isMaintenanceMode) {
    return <Maintenance />
  }

  return <IndexContent />
}

function Maintenance() {
  return (
    <div className="flex min-h-dvh flex-col px-4">
      <header className="flex h-14 shrink-0 items-center justify-center">
        <Logo className="w-24 fill-current" />
      </header>
      <main className="-mt-14 flex flex-1 flex-col items-center justify-center gap-3.5 px-3 py-6 text-center">
        <span className="flex size-18 animate-pop items-center justify-center rounded-full bg-confirming-tint text-confirming">
          <BarrierIcon size={34} />
        </span>
        <h1 className="mt-1 animate-rise text-display tracking-[-0.025em] text-balance [animation-delay:120ms]">
          We’ll be right back
        </h1>
        <p className="max-w-80 animate-rise text-balance text-fg-secondary [animation-delay:180ms]">
          We’re performing scheduled maintenance to improve performance and reliability. Thanks for
          your patience.
        </p>
      </main>
    </div>
  )
}
