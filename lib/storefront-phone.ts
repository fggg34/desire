import type { CountryCode } from 'libphonenumber-js/min'
import { isValidPhoneNumber } from 'libphonenumber-js/min'

/** Default country for phone inputs (Albania, +355). */
export const STOREFRONT_DEFAULT_PHONE_COUNTRY = 'AL' satisfies CountryCode

export function isStorefrontPhoneValid(value: string) {
  const v = value.trim()
  if (!v) return false
  return isValidPhoneNumber(v)
}
