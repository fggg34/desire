/** Separator between stored street number and street line (not shown to users). */
export const ACCOUNT_ADDRESS_STREET_SEP = ' · '

export function composeAccountStreetLine(streetNumber: string, streetLine: string): string {
  const n = streetNumber.trim()
  const l = streetLine.trim()
  if (n && l) return `${n}${ACCOUNT_ADDRESS_STREET_SEP}${l}`
  return l || n
}

export function splitStoredAccountStreet(stored: string): {
  streetNumber: string
  streetLine: string
} {
  const s = stored.trim()
  const idx = s.indexOf(ACCOUNT_ADDRESS_STREET_SEP)
  if (idx === -1) return { streetNumber: '', streetLine: s }
  return {
    streetNumber: s.slice(0, idx).trim(),
    streetLine: s.slice(idx + ACCOUNT_ADDRESS_STREET_SEP.length).trim(),
  }
}

/** Fallback region fields when the simplified form does not collect them (Albania storefront). */
export const ACCOUNT_ADDRESS_REGION_DEFAULTS = {
  state: '—',
  postcode: '—',
  country: 'Albania',
} as const
