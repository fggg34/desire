import { roundMoney } from '@/lib/pricing'
import { SITE_SETTINGS_ID } from '@/lib/site-settings'

export type FirstOrderExclusions = {
  excludedBrandIds: string[]
  excludedProductSlugs: string[]
}

export const DEFAULT_FIRST_ORDER_EXCLUSIONS: FirstOrderExclusions = {
  excludedBrandIds: [],
  excludedProductSlugs: [],
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null
}

function toIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((x): x is string => typeof x === 'string')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function parseFirstOrderExclusions(raw: unknown): FirstOrderExclusions {
  if (!isRecord(raw)) return { ...DEFAULT_FIRST_ORDER_EXCLUSIONS }
  return {
    excludedBrandIds: toIdList(raw.excludedBrandIds),
    excludedProductSlugs: toIdList(raw.excludedProductSlugs).map((s) => s.toLowerCase()),
  }
}

export function sanitizeFirstOrderExclusionsForSave(raw: unknown): FirstOrderExclusions {
  return parseFirstOrderExclusions(raw)
}

export function lineExcludedFromFirstOrderTenPercent(
  line: { brandId?: string | null; productSlug?: string | null },
  ex: FirstOrderExclusions
): boolean {
  const slug = (line.productSlug ?? '').trim().toLowerCase()
  if (slug) {
    const slugSet = new Set(ex.excludedProductSlugs.map((s) => s.toLowerCase()))
    if (slugSet.has(slug)) return true
  }
  const bid = line.brandId
  if (bid && ex.excludedBrandIds.includes(bid)) return true
  return false
}

/** Merchandise subtotal used for the 10% first-order discount (after excluding gift cards + admin exclusions). */
export function firstOrderDiscountableMerchandiseSubtotal(
  lines: {
    lineTotal: number
    isGiftCard?: boolean | null
    brandId?: string | null
    productSlug?: string | null
  }[],
  ex: FirstOrderExclusions
): number {
  let sum = 0
  for (const l of lines) {
    if (l.isGiftCard) continue
    if (lineExcludedFromFirstOrderTenPercent(l, ex)) continue
    sum += l.lineTotal
  }
  return roundMoney(sum)
}

export function productEligibleForFirstOrderTen(
  product: { isGiftCard?: boolean; brandId?: string; slug: string },
  accountEligible: boolean,
  ex: FirstOrderExclusions
): boolean {
  if (!accountEligible) return false
  if (product.isGiftCard === true) return false
  return !lineExcludedFromFirstOrderTenPercent(
    { brandId: product.brandId ?? null, productSlug: product.slug },
    ex
  )
}

export async function tryLoadFirstOrderExclusionsJson(): Promise<unknown | null> {
  try {
    const { prisma } = await import('@/lib/prisma')
    const row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: { firstOrderExclusions: true },
    })
    return row?.firstOrderExclusions ?? null
  } catch {
    return null
  }
}

export async function getFirstOrderExclusions(): Promise<FirstOrderExclusions> {
  const raw = await tryLoadFirstOrderExclusionsJson()
  return parseFirstOrderExclusions(raw)
}
