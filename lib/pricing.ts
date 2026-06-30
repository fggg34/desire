/** Round to 2 decimal places (display currency). */
export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100
}

/** Base unit price before product-wide % promotion (variant or simple product). */
export function baseUnitPriceFromValues(price: number, salePrice: number | null | undefined): number {
  if (salePrice != null && !Number.isNaN(salePrice)) return salePrice
  return price
}

/** True when the variation has a positive sell price (not free / placeholder). */
export function variationIsSellable(price: number, salePrice: number | null | undefined): boolean {
  const u = baseUnitPriceFromValues(price, salePrice)
  return Number.isFinite(u) && u > 0
}

/**
 * Coerce variation `price` from admin JSON. `0` is valid (e.g. OOS placeholder); do not use `|| productPrice`.
 * Non-finite values fall back to the product base price.
 */
export function variationPriceFromBody(raw: unknown, fallbackProductPrice: number): number {
  const n = Number(raw)
  return Number.isFinite(n) ? n : fallbackProductPrice
}

/**
 * Apply a resolved promotion % (0–100) to a base unit price (after sale price).
 * Returns final customer unit price and optional compare-at (original) for UI.
 */
export function unitAfterProductDiscount(
  baseUnit: number,
  discountPercentage: number
): { unit: number; compareAt?: number } {
  const pct = Math.min(100, Math.max(0, discountPercentage || 0))
  if (pct <= 0) return { unit: baseUnit }
  return {
    unit: roundMoney(baseUnit * (1 - pct / 100)),
    compareAt: baseUnit,
  }
}

/** Order-level coupon: % off merchandise subtotal (after product promos). */
export function orderCouponDiscountAmount(merchandiseSubtotal: number, couponPercent: number): number {
  const pct = Math.min(100, Math.max(0, couponPercent))
  if (pct <= 0) return 0
  return roundMoney(merchandiseSubtotal * (pct / 100))
}

/** One-time gift card credit: up to face value, capped by eligible merchandise subtotal. */
export function orderGiftCardCreditAmount(eligibleMerchandiseSubtotal: number, faceValue: number): number {
  const cap = Math.max(0, eligibleMerchandiseSubtotal)
  const v = Math.max(0, faceValue)
  if (cap <= 0 || v <= 0) return 0
  return roundMoney(Math.min(cap, v))
}
