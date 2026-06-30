import type { CartLine } from '@/lib/cart-store'
import type { CandleGiftSetConfig } from '@/lib/candle-gift-set-config'

export function eligibleProductIdSet(productIds: string[]): Set<string> {
  return new Set(productIds)
}

export function isCandleGiftSetProduct(productId: string, config: CandleGiftSetConfig): boolean {
  if (!config.enabled || config.productIds.length === 0) return false
  return config.productIds.includes(productId)
}

/** Total units of admin-selected candle products in the cart (quantity counts, same SKU allowed). */
export function countEligibleCandleUnits(
  items: Pick<CartLine, 'product' | 'quantity'>[],
  productIds: string[] | Set<string>
): number {
  const ids = productIds instanceof Set ? productIds : eligibleProductIdSet(productIds)
  return items.reduce((sum, line) => {
    const productId = line?.product?.id
    const qty = Number(line?.quantity)
    if (!productId || !Number.isFinite(qty) || qty < 1) return sum
    if (ids.has(productId)) return sum + Math.floor(qty)
    return sum
  }, 0)
}

/** How many more eligible units are needed to complete the current gift-set group. */
export function candleGiftSetRemaining(count: number, required: number): number {
  if (count <= 0 || required < 1) return required
  const mod = count % required
  return mod === 0 ? 0 : required - mod
}

export type CandleGiftSetNoticeKind = 'remaining' | 'unlocked'

export type CandleGiftSetNotice = {
  kind: CandleGiftSetNoticeKind
  eligibleCount: number
  remaining: number
  requiredQuantity: number
  bundlePriceLek: number
}

export function getCandleGiftSetNotice(
  items: Pick<CartLine, 'product' | 'quantity'>[],
  config: CandleGiftSetConfig
): CandleGiftSetNotice | null {
  if (!config.enabled || config.productIds.length === 0) return null
  const eligibleCount = countEligibleCandleUnits(items, config.productIds)
  if (eligibleCount <= 0) return null

  const remaining = candleGiftSetRemaining(eligibleCount, config.requiredQuantity)
  if (remaining > 0) {
    return {
      kind: 'remaining',
      eligibleCount,
      remaining,
      requiredQuantity: config.requiredQuantity,
      bundlePriceLek: config.bundlePriceLek,
    }
  }

  return {
    kind: 'unlocked',
    eligibleCount,
    remaining: 0,
    requiredQuantity: config.requiredQuantity,
    bundlePriceLek: config.bundlePriceLek,
  }
}
