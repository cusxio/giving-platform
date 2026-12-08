/** As "Expires 12/26", from eGHL's `YYYYMM`. */
export function expiryLabel(cardExp: string) {
  return `Expires ${cardExp.slice(4, 6)}/${cardExp.slice(2, 4)}`
}
