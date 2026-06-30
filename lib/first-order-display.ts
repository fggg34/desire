import { roundMoney } from '@/lib/pricing'

/** Matches checkout: 10% off merchandise on the customer’s first order (display uses per-line 10% of sell price). */
export const FIRST_ORDER_MERCHANDISE_PCT = 10

/** Unit sell price shown when first-order discount applies (10% off list sell price). */
export function firstOrderDisplayUnitPrice(unitSellPrice: number): number {
  const u = Number(unitSellPrice)
  if (!Number.isFinite(u) || u <= 0) return u
  return roundMoney(u * (1 - FIRST_ORDER_MERCHANDISE_PCT / 100))
}

export function firstOrderDisplayLineTotal(unitSellPrice: number, quantity: number): number {
  const q = Math.max(0, Math.floor(Number(quantity)) || 0)
  return roundMoney(firstOrderDisplayUnitPrice(unitSellPrice) * q)
}
