import { Link, createFileRoute } from '@tanstack/react-router'

import { ExternalIcon, SignOutIcon, TrendIcon } from '#/components/icons'
import { CardMark, cardLabel } from '#/components/ui/payment-methods'
import { config } from '#/core/brand'
import { createCurrencyFormatter } from '#/core/formatters'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import type { User } from '#/modules/account'
import {
  earlierTotal,
  useAuthUser,
  useUpdatePrivacyModeMutation,
  useUpdateUserMutation,
  welcomeQuery,
} from '#/modules/account'
import { useLogoutMutation } from '#/modules/auth'
import { savedPaymentMethodsQuery } from '#/modules/payments'
import { cx } from '#/styles/cx'

import { ProfileGroup } from './-components/profile-group'
import { Group, SwitchRow, divided, note } from './-components/settings-group'
import { earlierLine, expiryLabel } from './-components/settings-text'

export const Route = createFileRoute('/(app)/settings')({
  component: RouteComponent,

  head: () => ({ meta: [{ title: `You · ${config.entity}` }] }),

  async loader({ context }) {
    const { queryClient } = context
    await Promise.all([
      queryClient.query(welcomeQuery()),
      queryClient.query(savedPaymentMethodsQuery(true)),
    ])
  },
})

const ringgit = createCurrencyFormatter({ showSymbol: true })

const policies = [
  { href: config.termsURL, label: 'Terms of Service' },
  { href: config.privacyURL, label: 'Privacy Policy' },
  { href: config.refundURL, label: 'Refund Policy' },
]

function RouteComponent() {
  const { user, userSettings } = useAuthUser()
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email

  return (
    <div className="mx-auto flex w-full max-w-118 flex-col gap-7 pb-4">
      <div className="flex animate-rise items-center gap-4 px-1 pt-5">
        <span
          aria-hidden
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-raised text-[22px] font-medium"
        >
          {name.charAt(0).toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h1 className="truncate text-[28px] leading-[1.15] font-medium tracking-[-0.025em]">
            {name}
          </h1>
          <span className="truncate text-fg-secondary">{user.email}</span>
        </div>
      </div>

      <ProfileGroup user={user} />
      <PaymentGroup />
      <HistoryGroup journey={user.journey} privacyMode={userSettings.privacyMode} />
      <DisplayGroup privacyMode={userSettings.privacyMode} />
      <PoliciesGroup />
      {user.role === 'su' && <StaffGroup />}
      <AccountGroup email={user.email} />
    </div>
  )
}

/** The saved card. It is removed at eGHL, so this page only shows it. */
function PaymentGroup() {
  const { data: cards } = useSuspenseQueryDeferred(savedPaymentMethodsQuery(true))
  if (cards.length === 0) {
    return null
  }
  return (
    <Group
      delay={80}
      footnote={
        <p className={note}>A card is saved only when you tick the box on eGHL&apos;s page.</p>
      }
      title="Payment"
    >
      {cards.map((card, index) => (
        <div
          className={cx('flex min-h-16 items-center gap-3.5 px-4', index > 0 && divided)}
          key={card.token}
        >
          <CardMark card={card} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span>{cardLabel(card)}</span>
            <span className="text-small text-fg-secondary">{expiryLabel(card.cardExp)}</span>
          </div>
        </div>
      ))}
    </Group>
  )
}

/** Whether the gifts the donor made as a guest count. Shown only to a donor who made some. */
function HistoryGroup(props: { journey: User['journey']; privacyMode: boolean }) {
  const { journey, privacyMode } = props
  const { data } = useSuspenseQueryDeferred(welcomeQuery())
  const updateUser = useUpdateUserMutation()
  const gifts = data.earlierGifts
  if (gifts.length === 0) {
    return null
  }

  const pending = updateUser.isPending ? updateUser.variables.journey : undefined
  const shown = (pending ?? journey) === 'migrate'
  const failed = updateUser.data?.type === 'SERVER_ERROR' || updateUser.isError

  return (
    <Group
      delay={100}
      footnote={
        failed && (
          <p className="mx-1 mt-2 animate-rise text-small text-missed" role="alert">
            We couldn&apos;t change this. Try again in a moment.
          </p>
        )
      }
      title="Your history"
    >
      <SwitchRow
        checked={shown}
        hint={earlierLine(shown, gifts.length, ringgit.format(earlierTotal(gifts), privacyMode))}
        label="Show gifts I made before I had an account"
        onToggle={() => {
          if (!updateUser.isPending) {
            updateUser.mutate({ journey: shown ? 'start_fresh' : 'migrate' })
          }
        }}
      />
    </Group>
  )
}

function DisplayGroup(props: { privacyMode: boolean }) {
  const toggle = useUpdatePrivacyModeMutation()
  return (
    <Group delay={120} title="Display">
      <SwitchRow
        checked={props.privacyMode}
        hint="Shows RM ••• in place of every amount, share and total, on every page."
        label="Hide amounts"
        onToggle={() => {
          toggle.mutate(!props.privacyMode)
        }}
      />
    </Group>
  )
}

function PoliciesGroup() {
  return (
    <Group delay={140} title="Policies">
      {policies.map((policy, index) => (
        <a
          className={cx('flex min-h-14 items-center gap-3 px-4 text-fg', index > 0 && divided)}
          href={policy.href}
          key={policy.href}
          rel="noopener"
          target="_blank"
        >
          <span className="flex-1">{policy.label}</span>
          <ExternalIcon className="text-fg-label" size={16} />
        </a>
      ))}
    </Group>
  )
}

/** Analytics, which a phone's dock has no room for. */
function StaffGroup() {
  return (
    <Group delay={150} title="Staff">
      <Link className="flex min-h-14 items-center gap-3 px-4 text-fg" to="/analytics">
        <TrendIcon className="text-fg-secondary" />
        <span className="flex-1">Analytics</span>
      </Link>
    </Group>
  )
}

function AccountGroup(props: { email: string }) {
  const logout = useLogoutMutation()
  return (
    <Group delay={160} title="Account">
      <button
        className="flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left"
        disabled={logout.isPending}
        onClick={() => {
          logout.mutate()
        }}
        type="button"
      >
        <SignOutIcon className="text-fg-secondary" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span>{logout.isPending ? 'Signing out…' : 'Sign out'}</span>
          <span className="truncate text-small text-fg-secondary">Signed in as {props.email}</span>
        </span>
      </button>
    </Group>
  )
}
