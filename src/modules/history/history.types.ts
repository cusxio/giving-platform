import type { getGifts, getLastGift, getOverview, getTransaction } from './history.functions'

/** Derived from the wire, so client code never reads the schema. */
export type Overview = Awaited<ReturnType<typeof getOverview>>

/** One gift of the gifts list. */
export type GiftRow = Awaited<ReturnType<typeof getGifts>>[number]

/** One gift as its sheet shows it. */
export type GiftDetail = Awaited<ReturnType<typeof getTransaction>>

/** The donor's newest gift that went through, ready to give again. */
export type LastGift = NonNullable<Awaited<ReturnType<typeof getLastGift>>>
