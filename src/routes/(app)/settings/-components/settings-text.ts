/** The line under the name rows, naming the names left empty. Empty when both are filled. */
export function nameProblem(missing: { first: boolean; last: boolean }) {
  if (missing.first && missing.last) {
    return 'Enter your first and last name.'
  }
  if (missing.first) {
    return 'Enter your first name.'
  }
  return missing.last ? 'Enter your last name.' : ''
}

/** As "Expires 12/26", from eGHL's `YYYYMM`. */
export function expiryLabel(cardExp: string) {
  return `Expires ${cardExp.slice(4, 6)}/${cardExp.slice(2, 4)}`
}

/** What the history switch does with the donor's guest gifts. */
export function earlierLine(shown: boolean, count: number, total: string) {
  const one = count === 1
  const gifts = `${count.toString()} ${one ? 'gift' : 'gifts'}, ${total} in all,`
  const where = shown
    ? `${one ? 'shows' : 'show'} in your history and totals.`
    : `${one ? 'is' : 'are'} left out of your history and totals.`
  return `${gifts} ${where} Nothing is moved or deleted either way, and you can change this whenever you like.`
}
