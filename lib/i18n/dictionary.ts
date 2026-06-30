import { revalidatePath } from 'next/cache'
import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import {
  STRING_CATALOG,
  type AppLocale,
  getCatalogDefaultString,
  getCatalogEntry,
} from '@/lib/i18n/string-catalog'

/** Re-run static generation / clear full-route cache after admin edits. */
export function revalidateAfterTranslationSave() {
  revalidatePath('/', 'layout')
  revalidatePath('/')
}

/**
 * Resolves all catalog keys for a locale. DB value wins when a row exists (including explicit
 * empty string → show nothing); otherwise per-locale default from the catalog (`sq` / `en`).
 * Wrapped in React `cache` to dedupe within a single RSC pass.
 */
export const getResolvedStorefrontDictionary = cache(
  async (locale: AppLocale): Promise<Record<string, string>> => {
    const fromDb = new Map<string, string>()
    try {
      const rows = await prisma.storefrontTranslation.findMany({
        where: { locale },
        select: { key: true, value: true },
      })
      for (const r of rows) {
        fromDb.set(r.key, r.value)
      }
    } catch {
      // Table missing (migration not applied) or DB down — use catalog only.
    }
    const out: Record<string, string> = {}
    for (const entry of STRING_CATALOG) {
      if (fromDb.has(entry.key)) {
        out[entry.key] = (fromDb.get(entry.key) ?? '').trim()
        continue
      }
      out[entry.key] = getCatalogDefaultString(entry.key, locale)
    }
    return out
  }
)

export async function getStorefrontString(key: string, locale: AppLocale) {
  const map = await getResolvedStorefrontDictionary(locale)
  if (key in map) return map[key]
  return getCatalogDefaultString(key, locale)
}
