import type { getCurrentUser, getWelcome } from './account.functions'

/** Derived from the wire, so client code never reads the schema. */
export type CurrentUserResponse = Awaited<ReturnType<typeof getCurrentUser>>

type CurrentUser = Extract<CurrentUserResponse, { type: 'SUCCESS' }>['value']

export type User = CurrentUser['user']
export type UserSettings = CurrentUser['userSettings']

/** What the welcome flow reads: the user and the gifts they made as a guest. */
export type Welcome = Awaited<ReturnType<typeof getWelcome>>
export type EarlierGift = Welcome['earlierGifts'][number]
