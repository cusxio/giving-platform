import { useFormStore, useFormSubmit, useFormValidate, useStoreState } from '@ariakit/react'
import { useState } from 'react'

import type { User } from '#/modules/account'
import { useUpdateUserMutation } from '#/modules/account'

/**
 * The name step. Without earlier gifts there is nothing left to choose, so saving the name also
 * starts the donor's history fresh.
 */
export function useWelcomeForm(params: {
  hasEarlierGifts: boolean
  onSaved: () => void
  user: Pick<User, 'firstName' | 'lastName'>
}) {
  const { hasEarlierGifts, onSaved, user } = params
  const [failed, setFailed] = useState(false)
  const store = useFormStore({
    defaultValues: { firstName: user.firstName ?? '', lastName: user.lastName ?? '' },
    setValues() {
      setFailed(false)
    },
  })

  useFormValidate(store, ({ values }) => {
    if (values.firstName.trim() === '') {
      store.setError(store.names.firstName, 'Enter your first name.')
    }
    if (values.lastName.trim() === '') {
      store.setError(store.names.lastName, 'Enter your last name.')
    }
  })

  const updateUser = useUpdateUserMutation()
  useFormSubmit(store, async ({ values }) => {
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
    } else if (res?.type === 'VALIDATION_ERROR') {
      for (const error of res.errors) {
        store.setError(error.path.slice(1), error.message)
      }
    } else {
      setFailed(true)
    }
  })

  const saving = useStoreState(store, 'submitting')

  return { failed, saving, store }
}
