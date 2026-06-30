import { SITE_SETTINGS_ID } from '@/lib/site-settings'
import type { CatalogFacetTerm } from '@/lib/catalog'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export type CatalogFacetSectionId =
  | 'price'
  | 'attributes'
  | 'brands'
  | 'categories'
  | 'availability'

export const CATALOG_FACET_SECTION_IDS: CatalogFacetSectionId[] = [
  'price',
  'attributes',
  'brands',
  'categories',
  'availability',
]

export type CatalogFacetConfig = {
  /** Attribute slugs (from filter facet names) hidden on storefront archives. */
  hiddenAttributeSlugs: string[]
  /** Preferred order of attribute filter blocks; slugs not listed sort after, by name. */
  attributeOrder: string[]
  /** Order of major filter sections on /shop, category, and brand archives. */
  sectionOrder: CatalogFacetSectionId[]
  /** Major sections (price, brands, …) hidden on storefront; order above is preserved for admin. */
  hiddenSectionIds: CatalogFacetSectionId[]
}

export const DEFAULT_CATALOG_FACET_CONFIG: CatalogFacetConfig = {
  hiddenAttributeSlugs: [],
  attributeOrder: [],
  sectionOrder: [...CATALOG_FACET_SECTION_IDS],
  hiddenSectionIds: [],
}

function toSlugList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((x): x is string => typeof x === 'string')
    .map((s) => s.trim())
    .filter(Boolean)
}

function parseSectionId(raw: unknown): CatalogFacetSectionId | null {
  if (raw === 'price') return 'price'
  if (raw === 'attributes') return 'attributes'
  if (raw === 'brands') return 'brands'
  if (raw === 'categories') return 'categories'
  if (raw === 'availability') return 'availability'
  return null
}

function normalizeSectionOrder(raw: unknown): CatalogFacetSectionId[] {
  const allowed = new Set<string>(CATALOG_FACET_SECTION_IDS)
  const fromInput = Array.isArray(raw)
    ? raw.map(parseSectionId).filter((x): x is CatalogFacetSectionId => x !== null)
    : []
  const seen = new Set<CatalogFacetSectionId>()
  const out: CatalogFacetSectionId[] = []
  for (const id of fromInput) {
    if (!allowed.has(id) || seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  for (const id of CATALOG_FACET_SECTION_IDS) {
    if (!seen.has(id)) out.push(id)
  }
  return out
}

function normalizeHiddenSectionIds(raw: unknown): CatalogFacetSectionId[] {
  if (!Array.isArray(raw)) return []
  const allowed = new Set<string>(CATALOG_FACET_SECTION_IDS)
  const seen = new Set<string>()
  const out: CatalogFacetSectionId[] = []
  for (const x of raw) {
    const id = parseSectionId(x)
    if (!id || !allowed.has(id) || seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  return out
}

export function parseCatalogFacetConfig(raw: unknown): CatalogFacetConfig {
  if (!isRecord(raw)) return { ...DEFAULT_CATALOG_FACET_CONFIG }
  return {
    hiddenAttributeSlugs: toSlugList(raw.hiddenAttributeSlugs).map((s) => s.toLowerCase()),
    attributeOrder: toSlugList(raw.attributeOrder).map((s) => s.toLowerCase()),
    sectionOrder: normalizeSectionOrder(raw.sectionOrder),
    hiddenSectionIds: normalizeHiddenSectionIds(raw.hiddenSectionIds),
  }
}

export function sanitizeCatalogFacetConfigForSave(input: unknown): CatalogFacetConfig {
  return parseCatalogFacetConfig(input)
}

export type CatalogFacetAttribute = { name: string; slug: string; terms: CatalogFacetTerm[] }

/** Apply storefront rules: drop hidden attrs; sort by `attributeOrder` then name. */
export function orderCatalogFacetAttributes(
  attributes: CatalogFacetAttribute[],
  config: CatalogFacetConfig
): CatalogFacetAttribute[] {
  const hidden = new Set(config.hiddenAttributeSlugs.map((s) => s.toLowerCase()))
  const order = config.attributeOrder.map((s) => s.toLowerCase())
  const rank = (slug: string) => {
    const i = order.indexOf(slug.toLowerCase())
    return i === -1 ? 10_000 : i
  }
  return attributes
    .filter((a) => !hidden.has(a.slug.toLowerCase()))
    .sort((a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name))
}

/**
 * Load raw JSON only. If the column is missing (migration not applied) or the query fails,
 * returns null so the rest of settings can still load.
 */
export async function tryLoadCatalogFacetConfigJson(): Promise<unknown | null> {
  try {
    const { prisma } = await import('@/lib/prisma')
    const row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: { catalogFacetConfig: true },
    })
    return row?.catalogFacetConfig ?? null
  } catch {
    return null
  }
}

export async function getCatalogFacetConfig(): Promise<CatalogFacetConfig> {
  const raw = await tryLoadCatalogFacetConfigJson()
  return parseCatalogFacetConfig(raw)
}
