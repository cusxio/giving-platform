import { Field } from '@base-ui/react/field'
import { Form } from '@base-ui/react/form'
import { Link } from '@tanstack/react-router'
import type { KeyboardEvent, RefObject } from 'react'
import { Suspense, useEffect, useRef, useState } from 'react'

import { FundDot } from '#/components/fund-mark'
import { InfoIcon, LockIcon } from '#/components/icons'
import { Avatar } from '#/components/ui/avatar'
import { Button, buttonVariants } from '#/components/ui/button'
import type { PayWith } from '#/components/ui/payment-methods'
import { PayWithChoice } from '#/components/ui/payment-methods'
import { Sheet } from '#/components/ui/sheet'
import { toast } from '#/components/ui/toaster'
import { funds } from '#/core/brand'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import type { User } from '#/modules/account'
import { useOptionalAuthUser } from '#/modules/account'
import { useLogoutMutation } from '#/modules/auth'
import { savedPaymentMethodsQuery, useStartContributionMutation } from '#/modules/payments'
import type { Amounts } from '#/routes/-hooks/give-amounts'
import {
  fundLabel,
  ringgitExact,
  toContributions,
  toSearch,
  totalCents,
} from '#/routes/-hooks/give-amounts'
import type { GuestField, Toast } from '#/routes/-hooks/submission-outcome'
import { TOASTS, sendGift } from '#/routes/-hooks/submission-outcome'
import { cx } from '#/styles/cx'

interface ReviewSheetProps {
  /** What Pay charges: the gift the URL names. */
  amounts: Amounts
  /** Review, where focus goes back when the sheet closes. */
  finalFocus: RefObject<HTMLElement | null>
  onOpenChange: (open: boolean) => void
  onOpenChangeComplete: (open: boolean) => void
  open: boolean
}

/**
 * Review your gift: who gives, what to each fund, and how they pay, then Pay. From Pay until the
 * browser leaves for eGHL, nothing closes the sheet.
 */
export function ReviewSheet(props: ReviewSheetProps) {
  const { amounts, finalFocus, onOpenChange, onOpenChangeComplete, open } = props
  const [locked, setLocked] = useState(false)
  return (
    <Sheet
      finalFocus={finalFocus}
      label="Review your gift"
      locked={locked}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
      open={open}
    >
      <Sheet.Header>Review your gift</Sheet.Header>
      <Suspense fallback={<div className="review-wait" />}>
        <Review amounts={amounts} lock={setLocked} locked={locked} />
      </Suspense>
    </Sheet>
  )
}

type Guest = Record<GuestField, string>

const NO_GUEST: Guest = { email: '', firstName: '', lastName: '' }

function raise(which: Toast) {
  if (which === 'unexpected') {
    toast.unexpected()
    return
  }
  const { description, title } = TOASTS[which]
  toast.error(title, { description })
}

interface ReviewProps {
  amounts: Amounts
  lock: (locked: boolean) => void
  locked: boolean
}

function Review(props: ReviewProps) {
  const { amounts, lock, locked } = props
  const user = useOptionalAuthUser()?.user
  const { data: cards } = useSuspenseQueryDeferred(savedPaymentMethodsQuery(user !== undefined))
  const [payWith, setPayWith] = useState<PayWith>(() =>
    cards[0] === undefined ? { kind: 'other' } : { kind: 'card', token: cards[0].token },
  )
  const [guest, setGuest] = useState(NO_GUEST)
  const [errors, setErrors] = useState<Partial<Record<GuestField, string>>>({})
  // The address the server found an account for. The note shows while the email field holds it.
  const [emailWithAccount, setEmailWithAccount] = useState<string | null>(null)
  const emailInput = useRef<HTMLInputElement>(null)
  const start = useStartContributionMutation()
  const total = ringgitExact(totalCents(amounts))
  const hasAccount = user === undefined && guest.email !== '' && emailWithAccount === guest.email

  // Back from eGHL, the browser can restore this page as it was left, locked. Open it again.
  useEffect(() => {
    const unlock = (event: PageTransitionEvent) => {
      if (event.persisted) {
        lock(false)
      }
    }
    globalThis.addEventListener('pageshow', unlock)
    return () => {
      globalThis.removeEventListener('pageshow', unlock)
    }
  }, [lock])

  const pay = async () => {
    if (locked) {
      return
    }
    lock(true)
    const outcome = await sendGift(
      {
        contributions: toContributions(amounts),
        ...(user === undefined ? guest : detailsOf(user)),
        ...(payWith.kind === 'card' ? { token: payWith.token } : {}),
      },
      start.mutateAsync,
      user !== undefined,
    )
    switch (outcome.kind) {
      case 'redirect': {
        // The sheet stays locked until the browser leaves for eGHL.
        globalThis.location.replace(outcome.url)
        return
      }
      case 'email-has-account': {
        setEmailWithAccount(outcome.email)
        break
      }
      case 'field-errors': {
        setErrors(outcome.errors)
        break
      }
      case 'toast': {
        raise(outcome.toast)
        break
      }
    }
    lock(false)
  }

  return (
    <Form
      className="flex flex-col gap-3"
      errors={errors}
      onFormSubmit={() => {
        void pay()
      }}
    >
      {user === undefined ? (
        <GuestFields
          emailInput={emailInput}
          guest={guest}
          locked={locked}
          onChange={(field, value) => {
            setGuest((last) => ({ ...last, [field]: value }))
          }}
        />
      ) : (
        <Who error={errors.email} user={user} />
      )}

      <div className="well lines">
        {funds
          .filter((fund) => amounts[fund] !== undefined)
          .map((fund) => (
            <div className="line" key={fund}>
              <FundDot fund={fund} />
              <span className="grow">{fundLabel(fund)}</span>
              <span>{ringgitExact(amounts[fund] ?? 0)}</span>
            </div>
          ))}
        <div className="line total">
          <span className="grow">Total</span>
          <b>{total}</b>
        </div>
      </div>

      {cards.length > 0 && <PayWithChoice cards={cards} onChange={setPayWith} value={payWith} />}

      {hasAccount ? (
        <>
          <p className="well note">
            <InfoIcon size={16} />
            <span>
              <b>This email already has an account.</b> Sign in to give with it. Your gift of{' '}
              {total} stays as it is.
            </span>
          </p>
          <Link
            className={cx(buttonVariants.main, 'w-full')}
            search={{ email: guest.email, ...toSearch(amounts) }}
            to="/auth/login"
          >
            Sign in and keep this gift
          </Link>
          <Button
            block
            onClick={() => {
              setGuest((last) => ({ ...last, email: '' }))
              setEmailWithAccount(null)
              emailInput.current?.focus()
            }}
            variant="text"
          >
            Use a different email
          </Button>
        </>
      ) : (
        <Button
          block
          data-act="pay"
          type="submit"
          variant="main"
          waiting={locked && 'Opening eGHL…'}
        >
          Continue to pay {total}
        </Button>
      )}

      <p className="foot">
        <LockIcon size={14} />
        You finish on eGHL’s secure page.
      </p>
    </Form>
  )
}

/** A signed-in donor gives as themselves. */
const detailsOf = (user: User): Guest => ({
  email: user.email,
  firstName: user.firstName ?? '',
  lastName: user.lastName ?? '',
})

/** The signed-in donor, with a way out if this is not them. */
function Who(props: { error: string | undefined; user: User }) {
  const { error, user } = props
  const logout = useLogoutMutation()
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ')
  return (
    <>
      <div className="well who">
        <Avatar name={name || user.email} />
        <div className="grow">
          <b>{name}</b>
          <small>{user.email}</small>
        </div>
        <button
          className="linkish"
          onClick={() => {
            logout.mutate()
          }}
          type="button"
        >
          Not you?
        </button>
      </div>
      {error !== undefined && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </>
  )
}

/** A phone's Next key sends Enter, which would send the form from a name field. */
const nextOnEnter = (next: GuestField) => (event: KeyboardEvent<HTMLInputElement>) => {
  if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
    event.preventDefault()
    event.currentTarget
      .closest('.review-from')
      ?.querySelector<HTMLInputElement>(`input[name="${next}"]`)
      ?.focus()
  }
}

interface GuestFieldsProps {
  emailInput: RefObject<HTMLInputElement | null>
  guest: Guest
  locked: boolean
  onChange: (field: GuestField, value: string) => void
}

/** A guest says who gives: first and last name side by side, then the email eGHL writes to. */
function GuestFields(props: GuestFieldsProps) {
  const { emailInput, guest, locked, onChange } = props
  const field = (name: GuestField, label: string, extra: Field.Control.Props) => (
    <Field.Root className="flex min-w-0 flex-col gap-1.5" name={name}>
      <Field.Label className="text-small text-fg-secondary">{label}</Field.Label>
      <span className="field">
        <Field.Control
          data-base-ui-swipe-ignore=""
          maxLength={name === 'email' ? 254 : 32}
          onValueChange={(value) => {
            onChange(name, value)
          }}
          readOnly={locked}
          required
          value={guest[name]}
          ref={name === 'email' ? emailInput : undefined}
          {...extra}
        />
      </span>
      <Field.Error className="err" />
    </Field.Root>
  )
  return (
    <div className="review-from flex flex-col gap-3">
      <div className="lbl text-label text-fg-label uppercase">From</div>
      <div className="grid grid-cols-2 gap-3">
        {field('firstName', 'First name', {
          autoCapitalize: 'words',
          autoComplete: 'given-name',
          enterKeyHint: 'next',
          onKeyDown: nextOnEnter('lastName'),
        })}
        {field('lastName', 'Last name', {
          autoCapitalize: 'words',
          autoComplete: 'family-name',
          enterKeyHint: 'next',
          onKeyDown: nextOnEnter('email'),
        })}
      </div>
      {field('email', 'Email', {
        autoComplete: 'email',
        enterKeyHint: 'go',
        inputMode: 'email',
        type: 'email',
      })}
    </div>
  )
}
