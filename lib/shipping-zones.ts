/** Delivery zones and flat fees (ALL / Lek). */

export const SHIPPING_COUNTRIES = ['Albania', 'Kosovo'] as const
export type ShippingCountry = (typeof SHIPPING_COUNTRIES)[number]

/** Tirana only — 200 Lek. All other Albanian cities below — 300 Lek. */
export const TIRANA_CITY = 'Tirana'

export const FEES_LEK = {
  albaniaTirana: 200,
  albaniaOther: 300,
  kosovo: 600,
} as const

export const CITIES_BY_COUNTRY: Record<ShippingCountry, readonly string[]> = {
  Albania: [
    TIRANA_CITY,
    'Durrës',
    'Vlorë',
    'Shkodër',
    'Fier',
    'Korçë',
    'Elbasan',
    'Berat',
    'Lushnjë',
    'Kavajë',
    'Lezhë',
    'Gjirokastër',
    'Sarandë',
    'Kukës',
    'Patos',
    'Kuçovë',
    'Pogradec',
    'Krujë',
    'Laç',
    'Ersekë',
    'Peshkopi',
    'Delvinë',
    'Himarë',
    'Çorovodë',
    'Ballsh',
    'Rrëshen',
    'Librazhd',
    'Tepelenë',
    'Gramsh',
    'Maliq',
    'Burrel',
    'Belsh',
    'Divjakë',
    'Roskovec',
    'Memaliaj',
    'Peqin',
    'Përmet',
    'Has',
    'Mirditë',
  ],
  Kosovo: [
    'Pristina',
    'Prizren',
    'Peja',
    'Mitrovica',
    'Gjilan',
    'Ferizaj',
    'Gjakova',
    'Rahovec',
    'Podujeva',
    'Vushtrri',
    'Suhareka',
    'Istog',
    'Klina',
    'Dragash',
    'Obiliq',
    'Kamenica',
    'Deçan',
    'Malisheva',
    'Skenderaj',
    'Lipjan',
    'Shtërpca',
    'Kaçanik',
    'Hani i Elezit',
    'Junik',
    'Mamusha',
    'Partesh',
    'Ranillug',
    'Graçanica',
    'North Mitrovica',
  ],
}

export function isShippingCountry(value: string): value is ShippingCountry {
  return (SHIPPING_COUNTRIES as readonly string[]).includes(value)
}

export function isValidDestination(country: string, city: string): boolean {
  if (!country?.trim() || !city?.trim()) return false
  if (!isShippingCountry(country)) return false
  return CITIES_BY_COUNTRY[country].includes(city.trim())
}

/** Returns fee in ALL, or null if country/city pair is invalid. */
export function shippingFeeForDestination(country: string, city: string): number | null {
  if (!isValidDestination(country, city)) return null
  const c = country.trim() as ShippingCountry
  const ct = city.trim()

  if (c === 'Albania') {
    return ct === TIRANA_CITY ? FEES_LEK.albaniaTirana : FEES_LEK.albaniaOther
  }
  if (c === 'Kosovo') return FEES_LEK.kosovo
  return null
}

export function citiesForCountry(country: string): readonly string[] {
  if (!isShippingCountry(country)) return []
  return CITIES_BY_COUNTRY[country]
}
