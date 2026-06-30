import type { Prisma } from '@prisma/client'

/** Serializable promotion rules for fast per-product discount lookup */
export type PromotionRule = {
  id: string
  discountPercent: number
  includedProductIds: Set<string>
  includedCategoryIds: Set<string>
  includedBrandIds: Set<string>
  excludedCategoryIds: Set<string>
  excludedBrandIds: Set<string>
}

function isPromotionInWindow(
  validFrom: Date | null,
  validUntil: Date | null,
  now: Date
): boolean {
  if (validFrom && now < validFrom) return false
  if (validUntil && now > validUntil) return false
  return true
}

function hasAnyIncludeRule(rule: PromotionRule): boolean {
  return (
    rule.includedProductIds.size > 0 ||
    rule.includedCategoryIds.size > 0 ||
    rule.includedBrandIds.size > 0
  )
}

/** Product matches if listed explicitly, or (when those sets are used) by category or brand. */
function productMatchesInclude(
  productId: string,
  brandId: string | null,
  categoryIds: string[],
  rule: PromotionRule
): boolean {
  if (!hasAnyIncludeRule(rule)) return false
  if (rule.includedProductIds.size > 0 && rule.includedProductIds.has(productId)) return true
  if (
    rule.includedCategoryIds.size > 0 &&
    categoryIds.some((cid) => rule.includedCategoryIds.has(cid))
  )
    return true
  if (
    rule.includedBrandIds.size > 0 &&
    brandId != null &&
    rule.includedBrandIds.has(brandId)
  )
    return true
  return false
}

function productBlockedByExclusions(
  categoryIds: string[],
  brandId: string | null,
  rule: PromotionRule
): boolean {
  if (categoryIds.some((cid) => rule.excludedCategoryIds.has(cid))) return true
  if (brandId != null && rule.excludedBrandIds.has(brandId)) return true
  return false
}

export function promotionRowsToRules(
  rows: Array<{
    id: string
    discountPercent: number
    validFrom: Date | null
    validUntil: Date | null
    includedProducts: { productId: string }[]
    includedCategories: { categoryId: string }[]
    includedBrands: { brandId: string }[]
    excludedCategories: { categoryId: string }[]
    excludedBrands: { brandId: string }[]
  }>,
  now = new Date()
): PromotionRule[] {
  return rows
    .filter((r) => isPromotionInWindow(r.validFrom, r.validUntil, now))
    .map((r) => ({
      id: r.id,
      discountPercent: r.discountPercent,
      includedProductIds: new Set(r.includedProducts.map((x) => x.productId)),
      includedCategoryIds: new Set(r.includedCategories.map((x) => x.categoryId)),
      includedBrandIds: new Set(r.includedBrands.map((x) => x.brandId)),
      excludedCategoryIds: new Set(r.excludedCategories.map((x) => x.categoryId)),
      excludedBrandIds: new Set(r.excludedBrands.map((x) => x.brandId)),
    }))
}

/**
 * Eligible if the product matches at least one include rule (manual product, included category,
 * or included brand), and is not blocked by excluded categories or excluded brands.
 */
export function maxPromotionDiscountPercent(
  productId: string,
  categoryIds: string[],
  brandId: string | null,
  rules: PromotionRule[],
  opts?: { isGiftCard?: boolean }
): number {
  if (opts?.isGiftCard) return 0
  let max = 0
  for (const rule of rules) {
    if (!productMatchesInclude(productId, brandId, categoryIds, rule)) continue
    if (productBlockedByExclusions(categoryIds, brandId, rule)) continue
    max = Math.max(max, rule.discountPercent)
  }
  return Math.min(100, max)
}

const promotionInclude = {
  includedProducts: { select: { productId: true } },
  includedCategories: { select: { categoryId: true } },
  includedBrands: { select: { brandId: true } },
  excludedCategories: { select: { categoryId: true } },
  excludedBrands: { select: { brandId: true } },
} as const

export async function loadActivePromotionRules(): Promise<PromotionRule[]> {
  const { prisma } = await import('@/lib/prisma')
  const rows = await prisma.promotion.findMany({
    where: { isActive: true },
    include: promotionInclude,
  })
  return promotionRowsToRules(rows)
}

export async function loadActivePromotionRulesTx(
  tx: Prisma.TransactionClient
): Promise<PromotionRule[]> {
  const rows = await tx.promotion.findMany({
    where: { isActive: true },
    include: promotionInclude,
  })
  return promotionRowsToRules(rows)
}

/** Strips gift-card catalog products from explicit promotion product lists (admin saves). */
export async function filterPromotionExplicitProductIds(productIds: string[]): Promise<string[]> {
  if (!productIds.length) return []
  const { prisma } = await import('@/lib/prisma')
  const blocked = await prisma.product.findMany({
    where: { id: { in: productIds }, isGiftCard: true },
    select: { id: true },
  })
  const blockedSet = new Set(blocked.map((b) => b.id))
  return productIds.filter((id) => !blockedSet.has(id))
}
