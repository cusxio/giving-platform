import { centsToRinggit } from '#/core/money'
import type { User } from '#/modules/account'

/** How long the device that started a gift may show its amounts without signing in. */
export const GIVING_DEVICE_HOURS = 24

interface ReceiptRow<TransactionStatus> {
  readonly payment: { readonly message: string | null } | null
  readonly transaction: {
    readonly amount: number
    readonly createdAt: Date
    readonly id: string
    readonly status: TransactionStatus
    readonly userId: User['id']
  }
  readonly user: Pick<User, 'email' | 'firstName' | 'status'>
}

/** Who opened the receipt link. */
export interface ReceiptViewer {
  /** The browser carries the proof the giving device got when the gift started. */
  readonly gaveHere: boolean
  readonly privacyMode: boolean
  readonly userId: User['id'] | null
}

/** The donor's view, or `null` for anyone else: someone signed in as the donor, or the giving device for a day. */
export function donorAccess(
  gift: { readonly createdAt: Date; readonly userId: User['id'] },
  viewer: ReceiptViewer,
  now: Date,
): { readonly signedIn: boolean } | null {
  if (viewer.userId === gift.userId) {
    return { signedIn: true }
  }
  const age = now.getTime() - gift.createdAt.getTime()
  return viewer.gaveHere && age >= 0 && age < GIVING_DEVICE_HOURS * 60 * 60 * 1000
    ? { signedIn: false }
    : null
}

interface ReceiptItemRow {
  readonly amount: number
  readonly fundName: string
}

/** What the donor sees beyond the status: the amounts, who gave, and what eGHL said. */
interface ReceiptDonor {
  /** Ringgit. */
  amount: number
  /** Shown to a signed-in donor and pre-fills a guest's sign-up. `null` otherwise. */
  email: string | null
  /** eGHL's message on the latest reply, for a gift that didn't go through. */
  eghlMessage: string | null
  firstGift: boolean
  /** Only a signed-in donor's name is shown. */
  firstName: string | null
  guest: boolean
  hideAmounts: boolean
  items: { amount: number; fundName: string }[]
  signedIn: boolean
}

export interface TransactionReceipt<TransactionStatus> {
  /** `null` for someone other than the donor, who sees only the status, the day and the ID. */
  donor: ReceiptDonor | null
  gift: { createdAt: Date; id: string; status: TransactionStatus }
}

export interface DonorRows {
  readonly access: { readonly signedIn: boolean }
  /** Gifts of the donor that went through, up to and including this one. */
  readonly countedSoFar: number
  readonly items: readonly ReceiptItemRow[]
  readonly privacyMode: boolean
}

export function toTransactionReceipt<TransactionStatus>(
  row: ReceiptRow<TransactionStatus>,
  donor: DonorRows | null,
): TransactionReceipt<TransactionStatus> {
  const { payment, transaction, user } = row
  const gift = { createdAt: transaction.createdAt, id: transaction.id, status: transaction.status }
  if (donor === null) {
    return { donor: null, gift }
  }
  const { signedIn } = donor.access
  const guest = user.status === 'guest'
  return {
    donor: {
      amount: centsToRinggit(transaction.amount),
      email: signedIn || guest ? user.email : null,
      eghlMessage: payment?.message ?? null,
      firstGift: transaction.status === 'success' && donor.countedSoFar === 1,
      firstName: signedIn ? user.firstName : null,
      guest,
      hideAmounts: signedIn && donor.privacyMode,
      items: donor.items.map((item) => ({
        amount: centsToRinggit(item.amount),
        fundName: item.fundName,
      })),
      signedIn,
    },
    gift,
  }
}
