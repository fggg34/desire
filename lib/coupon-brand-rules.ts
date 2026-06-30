import { roundMoney } from '@/lib/pricing'

export function parseCouponBrandIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .map((s) => s.trim())
}

export function lineEligibleForCoupon(
  brandId: string | null | undefined,
  includedBrandIds: string[],
  excludedBrandIds: string[]
): boolean {
  const inc = parseCouponBrandIds(includedBrandIds)
  const exc = parseCouponBrandIds(excludedBrandIds)
  if (inc.length > 0) {
    return !!brandId && inc.includes(brandId)
  }
  if (exc.length > 0) {
    if (!brandId) return true
    return !exc.includes(brandId)
  }
  return true
}

export function couponEligibleMerchandiseSubtotal(
  lines: { lineTotal: number; brandId: string | null; isGiftCard?: boolean | null }[],
  includedBrandIds: string[],
  excludedBrandIds: string[]
): number {
  let sum = 0
  for (const l of lines) {
    if (l.isGiftCard) continue
    if (lineEligibleForCoupon(l.brandId, includedBrandIds, excludedBrandIds)) {
      sum += l.lineTotal
    }
  }
  return roundMoney(sum)
}

/** Subtotal that can be paid with a stored-value gift card (excludes gift-card product lines). */
export function giftCardRedemptionEligibleMerchandiseSubtotal(
  lines: { lineTotal: number; isGiftCard?: boolean | null }[]
): number {
  let sum = 0
  for (const l of lines) {
    if (l.isGiftCard) continue
    sum += l.lineTotal
  }
  return roundMoney(sum)
}
