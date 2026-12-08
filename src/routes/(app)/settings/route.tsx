import { Link, createFileRoute } from '@tanstack/react-router'

import { ChevronRightIcon, ExternalIcon, SignOutIcon, TrendIcon } from '#/components/icons'
import { Page } from '#/components/page'
import { Avatar } from '#/components/ui/avatar'
import { CardMark, cardLabel } from '#/components/ui/payment-methods'
import { SwitchRow } from '#/components/ui/switch-row'
import { config } from '#/core/brand'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { useAuthUser, useUpdatePrivacyModeMutation } from '#/modules/account'
import { useLogoutMutation } from '#/modules/auth'
import { savedPaymentMethodsQuery } from '#/modules/payments'

import { ProfileGroup, SaveBar } from './-components/profile-group'
import { Group } from './-components/settings-group'
import { expiryLabel } from './-components/settings-text'
import { useProfile } from './-components/use-profile'

export const Route = createFileRoute('/(app)/settings')({
  component: RouteComponent,

  head: () => ({ meta: [{ title: `You · ${config.entity}` }] }),

  async loader({ context }) {
    await context.queryClient.query(savedPaymentMethodsQuery(true))
  },
})

const policies = [
  { href: config.termsURL, label: 'Terms of Service' },
  { href: config.privacyURL, label: 'Privacy Policy' },
  { href: config.refundURL, label: 'Refund Policy' },
]

function RouteComponent() {
  const { user, userSettings } = useAuthUser()
  const profile = useProfile(user)
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email

  return (
    <Page className="you flex flex-col gap-5" width="col">
      <div className="you-head flex items-center gap-4 px-1 pt-4 pb-1">
        <Avatar name={name} size="big" />
        <div className="min-w-0 flex-1">
          <h1 className="line-clamp-2 text-display wrap-anywhere">{name}</h1>
          <p className="wrap-anywhere text-fg-secondary">{user.email}</p>
        </div>
      </div>

      <ProfileGroup email={user.email} profile={profile} />
      <PaymentGroup />
      <DisplayGroup privacyMode={userSettings.privacyMode} />
      <PoliciesGroup />
      {user.role === 'su' && <StaffGroup />}
      <AccountGroup email={user.email} />
      <SaveBar profile={profile} />
    </Page>
  )
}

/** The saved cards. A card is removed at eGHL, so this page only shows it. */
function PaymentGroup() {
  const { data: cards } = useSuspenseQueryDeferred(savedPaymentMethodsQuery(true))
  if (cards.length === 0) {
    return null
  }
  return (
    <Group
      note={<p className="grp-note">A card is saved only when you tick the box on eGHL’s page.</p>}
      title="Payment"
    >
      {cards.map((card) => (
        <div className="srow" key={card.token}>
          <CardMark card={card} />
          <span className="grow">
            {cardLabel(card)}
            <small>{expiryLabel(card.cardExp)}</small>
          </span>
        </div>
      ))}
    </Group>
  )
}

function DisplayGroup(props: { privacyMode: boolean }) {
  const toggle = useUpdatePrivacyModeMutation()
  return (
    <Group title="Display">
      <SwitchRow
        act="hide-switch"
        checked={props.privacyMode}
        hint={'Shows RM\u00A0••• in place of every amount, share and total, on every page.'}
        label="Hide amounts"
        onCheckedChange={(checked) => {
          toggle.mutate(checked)
        }}
      />
    </Group>
  )
}

function PoliciesGroup() {
  return (
    <Group title="Policies">
      {policies.map((policy) => (
        <a className="srow" href={policy.href} key={policy.href} rel="noopener" target="_blank">
          <span className="grow">{policy.label}</span>
          <ExternalIcon size={14} />
        </a>
      ))}
    </Group>
  )
}

/** Analytics, which the phone's tab bar has no room for. The desk sidebar has its own link. */
function StaffGroup() {
  return (
    <Group className="lg:hidden" title="Staff">
      <Link className="srow" search={{ end: undefined, start: undefined }} to="/analytics/period">
        <TrendIcon />
        <span className="grow">Analytics</span>
        <ChevronRightIcon size={14} />
      </Link>
    </Group>
  )
}

function AccountGroup(props: { email: string }) {
  const logout = useLogoutMutation()
  return (
    <Group title="Account">
      <button
        className="srow"
        disabled={logout.isPending}
        onClick={() => {
          logout.mutate()
        }}
        type="button"
      >
        <SignOutIcon />
        <span className="grow">
          {logout.isPending ? 'Signing out…' : 'Sign out'}
          <small>Signed in as {props.email}</small>
        </span>
      </button>
    </Group>
  )
}
