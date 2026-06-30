import { cookies, headers } from 'next/headers'
import { DEFAULT_LOCALE, type AppLocale, SUPPORTED_LOCALES } from '@/lib/i18n/string-catalog'

function isSupported(locale: string): locale is AppLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(locale)
}

/** Resolve active storefront locale: cookie `locale` → header `x-dimo-locale` (edge) → default. */
export async function getRequestLocale(): Promise<AppLocale> {
  const c = (await cookies()).get('locale')?.value
  if (c && isSupported(c)) return c
  const h = (await headers()).get('x-dimo-locale')
  if (h && isSupported(h)) return h
  return DEFAULT_LOCALE
}
