import { Form } from '@base-ui/react/form'
import { useState } from 'react'

import { LockIcon } from '#/components/icons'
import { Button } from '#/components/ui/button'
import { Field } from '#/components/ui/field'
import type { User } from '#/modules/account'
import { useUpdateUserMutation } from '#/modules/account'

const NAME_MAX = 32

/** What is wrong with a name field: `message` when it is empty, else null. */
function nameProblem(value: unknown, message: string) {
  return typeof value === 'string' && value.trim() !== '' ? null : message
}

/**
 * The name step. Without earlier gifts there is nothing left to choose, so saving the name also
 * starts the donor's history fresh.
 */
export function WelcomeForm(props: {
  hasEarlierGifts: boolean
  onSaved: () => void
  user: Pick<User, 'email' | 'firstName' | 'lastName'>
}) {
  const { hasEarlierGifts, onSaved, user } = props
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const updateUser = useUpdateUserMutation()

  const save = async (values: { firstName: string; lastName: string }) => {
    setSaving(true)
    setFailed(false)
    const res = await updateUser
      .mutateAsync({
        firstName: values.firstName,
        journey: hasEarlierGifts ? undefined : 'start_fresh',
        lastName: values.lastName,
      })
      .catch(() => null)
    // A signed-out caller is already on its way to login.
    if (res === undefined) {
      return
    }
    if (res?.type === 'SUCCESS') {
      onSaved()
      return
    }
    setSaving(false)
    if (res?.type === 'VALIDATION_ERROR') {
      setErrors(Object.fromEntries(res.errors.map((error) => [error.path.slice(1), error.message])))
    } else {
      setFailed(true)
    }
  }

  return (
    <Form
      className="flex flex-col"
      errors={errors}
      onFormSubmit={(values) => {
        if (!saving) {
          void save({ firstName: String(values.firstName), lastName: String(values.lastName) })
        }
      }}
    >
      <h1 className="text-display text-balance">Confirm your details</h1>
      <p className="sub lead">
        {hasEarlierGifts
          ? 'Check your name. We filled it in from your earlier gifts.'
          : 'Tell us your name to finish your account.'}
      </p>

      <div className="form">
        <Field
          autoCapitalize="words"
          autoComplete="given-name"
          defaultValue={user.firstName ?? ''}
          enterKeyHint="next"
          label="First name"
          maxLength={NAME_MAX}
          name="firstName"
          placeholder="Daniel"
          validate={(value) => nameProblem(value, 'Enter your first name.')}
        />
        <Field
          autoCapitalize="words"
          autoComplete="family-name"
          defaultValue={user.lastName ?? ''}
          enterKeyHint="done"
          label="Last name"
          maxLength={NAME_MAX}
          name="lastName"
          placeholder="Tan"
          validate={(value) => nameProblem(value, 'Enter your last name.')}
        />
        <div className="flex flex-col gap-1.5">
          <Field
            aria-describedby="welcome-email-hint"
            icon={<LockIcon />}
            label="Email"
            readOnly
            type="email"
            value={user.email}
          />
          <p className="text-small text-fg-label" id="welcome-email-hint">
            The email you signed up with. It can’t be changed here.
          </p>
        </div>

        {failed && (
          <p className="text-small text-error" role="alert">
            We couldn’t save your details. Try again in a moment.
          </p>
        )}

        <Button block type="submit" variant="main" waiting={saving && 'Saving…'}>
          Continue
        </Button>
      </div>
    </Form>
  )
}
