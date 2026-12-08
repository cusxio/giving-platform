import { useState } from 'react'

import type { User } from '#/modules/account'
import { useUpdateUserMutation } from '#/modules/account'

import type { Names } from './profile-draft'
import { draftOf } from './profile-draft'

/** `saved` shows "Saved" until the next keystroke; `failed` shows the alert until then. */
type Phase = 'editing' | 'failed' | 'saved' | 'saving'

/** The donor's name as they edit it, and saving it. A changed name opens the save bar. */
export function useProfile(user: Pick<User, 'firstName' | 'lastName'>) {
  const saved = { first: user.firstName ?? '', last: user.lastName ?? '' }
  const [draft, setDraft] = useState<Names>(saved)
  const [phase, setPhase] = useState<Phase>('editing')
  const updateUser = useUpdateUserMutation()
  const { changed, complete, next } = draftOf(saved, draft)

  const type = (field: keyof Names, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
    setPhase((prev) => (prev === 'saving' ? prev : 'editing'))
  }

  const discard = () => {
    setDraft(saved)
    setPhase('editing')
  }

  /** Resolves true once the name is saved. */
  const save = async () => {
    if (!changed || !complete || phase === 'saving') {
      return false
    }
    setPhase('saving')
    const res = await updateUser
      .mutateAsync({ firstName: next.first, lastName: next.last })
      .catch(() => null)
    // A signed-out donor is on the way to login.
    if (res === undefined) {
      return false
    }
    if (res?.type === 'SUCCESS') {
      setDraft(next)
      setPhase('saved')
      return true
    }
    setPhase('failed')
    return false
  }

  return { changed, complete, discard, draft, phase, save, type }
}

export type Profile = ReturnType<typeof useProfile>
