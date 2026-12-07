import { CheckIcon, PencilIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { BusyRing } from '#/components/ui/spinner'
import type { User } from '#/modules/account'
import { cx } from '#/styles/cx'

import { Group, divided } from './settings-group'
import { nameProblem } from './settings-text'
import { useProfile } from './use-profile'

const FORM_ID = 'settings-profile'

/** The donor's name, which they can change, and the email they sign in with, which they can't here. */
export function ProfileGroup(props: { user: Pick<User, 'email' | 'firstName' | 'lastName'> }) {
  const { user } = props
  const profile = useProfile(user)
  const { draft, missing, status } = profile
  const problem = nameProblem(missing)

  return (
    <>
      <Group
        aside={
          status === 'saved' &&
          !profile.dirty && (
            <output className="flex h-6 animate-fade-in items-center gap-1 rounded-full bg-went-tint px-2.5 text-[12px] font-medium text-went">
              <CheckIcon size={12} strokeWidth={2.4} />
              Saved
            </output>
          )
        }
        delay={40}
        footnote={
          <>
            {problem !== '' && (
              <p className="mx-1 mt-2 animate-rise text-small text-missed" role="alert">
                {problem}
              </p>
            )}
            {status === 'failed' && (
              <p className="mx-1 mt-2 animate-rise text-small text-missed" role="alert">
                We couldn&apos;t save your name. Try again in a moment.
              </p>
            )}
          </>
        }
        title="Profile"
      >
        <form
          id={FORM_ID}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            void profile.save()
          }}
        >
          <NameRow
            autoComplete="given-name"
            invalid={missing.first}
            label="First name"
            onType={(value) => {
              profile.type('first', value)
            }}
            value={draft.first}
          />
          <NameRow
            autoComplete="family-name"
            className={divided}
            invalid={missing.last}
            label="Last name"
            onType={(value) => {
              profile.type('last', value)
            }}
            value={draft.last}
          />
        </form>
        <div className={cx('flex min-h-14 flex-col gap-0.5 px-4 py-3', divided)}>
          <span className="truncate">{user.email}</span>
          <span className="text-small text-pretty text-fg-secondary">
            You sign in with this email.
          </span>
        </div>
      </Group>

      {profile.dirty && (
        <div className="fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-112 animate-rise items-center justify-between gap-3 rounded-[22px] border border-hairline-strong bg-floating py-2.5 pr-2.5 pl-2 shadow-float backdrop-blur-lg">
          <button
            className="h-12 press rounded-full px-3.5 font-medium text-fg-secondary hover:text-fg"
            onClick={() => {
              profile.discard()
            }}
            type="button"
          >
            Discard
          </button>
          <button
            className={cx(
              buttonVariants.main,
              'h-12 px-5.5 aria-disabled:bg-action! aria-disabled:text-on-action! aria-disabled:opacity-85',
            )}
            aria-disabled={status === 'saving'}
            form={FORM_ID}
            type="submit"
          >
            {status === 'saving' && <BusyRing />}
            {status === 'saving' ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      )}
    </>
  )
}

function NameRow(props: {
  autoComplete: string
  className?: string
  invalid: boolean
  label: string
  onType: (value: string) => void
  value: string
}) {
  const { autoComplete, className, invalid, label, onType, value } = props
  return (
    <label
      className={cx(
        'flex min-h-14 cursor-text items-center gap-3 px-4 transition-colors duration-160 focus-within:bg-well',
        invalid && 'shadow-[inset_2px_0_0_var(--color-missed)]',
        className,
      )}
    >
      <span className="w-24 shrink-0 text-fg-secondary">{label}</span>
      <input
        aria-invalid={invalid}
        autoCapitalize="words"
        autoComplete={autoComplete}
        className="h-13.5 min-w-0 flex-1 bg-transparent text-right caret-link outline-none"
        maxLength={32}
        onChange={(event) => {
          onType(event.target.value)
        }}
        value={value}
      />
      <PencilIcon className="shrink-0 text-fg-label" size={16} />
    </label>
  )
}
