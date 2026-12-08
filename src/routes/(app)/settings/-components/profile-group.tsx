import type { MouseEvent } from 'react'

import { CheckIcon } from '#/components/icons'
import { Button } from '#/components/ui/button'

import type { Names } from './profile-draft'
import { Group } from './settings-group'
import type { Profile } from './use-profile'

/**
 * Saving or discarding hides the save bar under the focused button, so focus moves to the form
 * and never drops to the page.
 */
const toForm = (form: HTMLFormElement | null) => {
  form?.focus({ preventScroll: true })
}

/**
 * The donor's name, which they can change, and the email they sign in with. Enter in either
 * field saves through the save bar's submit button, which names this form.
 */
export function ProfileGroup(props: { email: string; profile: Profile }) {
  const { email, profile } = props
  return (
    <Group
      aside={
        profile.phase === 'saved' && (
          <output className="badge went">
            <CheckIcon size={14} />
            Saved
          </output>
        )
      }
      note={
        profile.phase === 'failed' && (
          <p className="grp-note text-missed" role="alert">
            We couldn&apos;t save your name. Try again in a moment.
          </p>
        )
      }
      title="Profile"
    >
      <form
        id="profile"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          void profile.save().then((saved) => {
            if (saved) {
              toForm(form)
            }
          })
        }}
        tabIndex={-1}
      >
        <NameRow autoComplete="given-name" field="first" label="First name" profile={profile} />
        <NameRow autoComplete="family-name" field="last" label="Last name" profile={profile} />
      </form>
      <div className="srow">
        <span className="grow">
          {email}
          <small>You sign in with this email.</small>
        </span>
      </div>
    </Group>
  )
}

function NameRow(props: {
  autoComplete: string
  field: keyof Names
  label: string
  profile: Profile
}) {
  const { autoComplete, field, label, profile } = props
  return (
    <label className="srow">
      <span className="k">{label}</span>
      <input
        autoCapitalize="words"
        autoComplete={autoComplete}
        className="v"
        enterKeyHint="done"
        maxLength={32}
        name={field}
        onChange={(event) => {
          profile.type(field, event.target.value)
        }}
        value={profile.draft[field]}
      />
    </label>
  )
}

/**
 * Discard and Save for a changed name. It stays mounted and toggles `hidden`, so it can fade in
 * and out, sticky at the foot of the page above the tab bar.
 */
export function SaveBar(props: { profile: Profile }) {
  const { profile } = props
  const saving = profile.phase === 'saving'
  const handleDiscard = (event: MouseEvent<HTMLButtonElement>) => {
    profile.discard()
    toForm(event.currentTarget.form)
  }
  return (
    <div hidden={!profile.changed} id="savebar">
      <Button
        data-act="name-discard"
        disabled={saving}
        form="profile"
        onClick={handleDiscard}
        type="button"
        variant="text"
      >
        Discard
      </Button>
      <Button
        data-act="name-save"
        disabled={!profile.complete}
        form="profile"
        id="name-save"
        type="submit"
        variant="main"
        waiting={saving && 'Saving…'}
      >
        Save changes
      </Button>
    </div>
  )
}
