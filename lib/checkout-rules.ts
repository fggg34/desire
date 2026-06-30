import { roundMoney } from '@/lib/pricing'
import { shippingFeeForDestination } from '@/lib/shipping'

/** Free shipping in Albania when net merchandise (after discounts) is at or above this (ALL). */
export const FREE_SHIPPING_THRESHOLD_LEK = 9500

/**
 * Logged-in customer 10% “first order” discount (capped by merchandise left after the coupon).
 * @param firstOrderDiscountableSubtotal Sum of line totals for products that are not gift cards
 *   (same basis as gift-card redemption against merchandise).
 */
export function firstOrderDiscountAmount(
  firstOrderDiscountableSubtotal: number,
  couponDiscount: number,
  eligible: boolean
): number {
  if (!eligible) return 0
  const tenPct = roundMoney(firstOrderDiscountableSubtotal * 0.1)
  const remainingAfterCoupon = Math.max(
    0,
    roundMoney(firstOrderDiscountableSubtotal - couponDiscount)
  )
  return roundMoney(Math.min(tenPct, remainingAfterCoupon))
}

export function netMerchandiseLek(
  subtotal: number,
  couponDiscount: number,
  firstOrderDiscount: number
): number {
  return roundMoney(subtotal - couponDiscount - firstOrderDiscount)
}

/**
 * Albania: free shipping when net merchandise ≥ {@link FREE_SHIPPING_THRESHOLD_LEK}; otherwise Tirana / rest-of-Albania fee.
 * Kosovo: always the zone flat fee (no free-shipping threshold).
 */
export function shippingLekAfterFreeShippingRule(
  netMerchandiseLek: number,
  country: string,
  city: string
): number | null {
  const base = shippingFeeForDestination(country, city)
  if (base === null) return null
  const c = country.trim()
  if (c === 'Albania') {
    if (netMerchandiseLek >= FREE_SHIPPING_THRESHOLD_LEK) return 0
    return base
  }
  return base
}
