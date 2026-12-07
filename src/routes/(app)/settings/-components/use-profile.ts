import { useEffect, useState } from 'react'

import type { User } from '#/modules/account'
import { useUpdateUserMutation } from '#/modules/account'

interface Names {
  first: string
  last: string
}

type Status = 'failed' | 'idle' | 'saved' | 'saving'

/** "Saved" shows this long after a save. */
const SAVED_FOR_MS = 2400

/** The donor's name as they edit it, and saving it. Unsaved edits show the save bar. */
export function useProfile(user: Pick<User, 'firstName' | 'lastName'>) {
  const saved = { first: user.firstName ?? '', last: user.lastName ?? '' }
  const [draft, setDraft] = useState<Names>(saved)
  const [missing, setMissing] = useState({ first: false, last: false })
  const [status, setStatus] = useState<Status>('idle')
  const updateUser = useUpdateUserMutation()

  useEffect(() => {
    const id =
      status === 'saved'
        ? setTimeout(() => {
            setStatus('idle')
          }, SAVED_FOR_MS)
        : undefined
    return () => {
      clearTimeout(id)
    }
  }, [status])

  const type = (field: keyof Names, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
    setMissing((prev) => ({ ...prev, [field]: false }))
    setStatus((prev) => (prev === 'saving' ? prev : 'idle'))
  }

  const discard = () => {
    setDraft(saved)
    setMissing({ first: false, last: false })
    setStatus('idle')
  }

  const save = async () => {
    if (status === 'saving') {
      return
    }
    const next = { first: draft.first.trim(), last: draft.last.trim() }
    if (next.first === '' || next.last === '') {
      setMissing({ first: next.first === '', last: next.last === '' })
      return
    }
    setStatus('saving')
    const res = await updateUser
      .mutateAsync({ firstName: next.first, lastName: next.last })
      .catch(() => null)
    if (res === undefined) {
      return
    }
    if (res?.type === 'SUCCESS') {
      setDraft(next)
      setStatus('saved')
      return
    }
    setStatus('failed')
  }

  return {
    dirty: draft.first !== saved.first || draft.last !== saved.last,
    discard,
    draft,
    missing,
    save,
    status,
    type,
  }
}
