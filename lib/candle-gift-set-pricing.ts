import type { CartLine } from '@/lib/cart-store'
import type { CandleGiftSetConfig } from '@/lib/candle-gift-set-config'
import { sanitizeCartItems, isValidCartLine } from '@/lib/cart-line-sanitize'
import { roundMoney } from '@/lib/pricing'

export function cartLineKey(productId: string, variantId: string): string {
  return `${productId}:${variantId}`
}

export type CandleGiftSetPricingLine = {
  lineKey: string
  productId: string
  quantity: number
  unitPrice: number
}

export type CandleGiftSetPricingResult = {
  regularSubtotal: number
  adjustedSubtotal: number
  discountAmount: number
  completeSets: number
  adjustedLineTotals: Map<string, number>
}

function computeAdjustedEligibleTotal(
  unitPrices: number[],
  requiredQuantity: number,
  bundlePriceLek: number
): number {
  if (unitPrices.length === 0 || requiredQuantity < 1) return 0
  const sorted = [...unitPrices].sort((a, b) => a - b)
  const n = sorted.length
  const completeSets = Math.floor(n / requiredQuantity)
  const remainder = n % requiredQuantity
  let total = completeSets * bundlePriceLek
  for (let i = n - remainder; i < n; i++) {
    total += sorted[i]!
  }
  return roundMoney(total)
}

/** Distribute a discount across lines proportionally; fixes rounding on the largest line. */
function distributeDiscount(
  lineRegularTotals: Map<string, number>,
  discount: number
): Map<string, number> {
  const out = new Map<string, number>()
  if (discount <= 0) {
    for (const [key, regular] of lineRegularTotals) out.set(key, regular)
    return out
  }

  const eligibleRegular = [...lineRegularTotals.values()].reduce((s, v) => s + v, 0)
  if (eligibleRegular <= 0) return out

  let allocated = 0
  let largestKey = ''
  let largestRegular = 0

  for (const [key, regular] of lineRegularTotals) {
    const share = regular / eligibleRegular
    const lineDiscount = roundMoney(discount * share)
    allocated += lineDiscount
    out.set(key, roundMoney(regular - lineDiscount))
    if (regular > largestRegular) {
      largestRegular = regular
      largestKey = key
    }
  }

  const drift = roundMoney(discount - allocated)
  if (drift !== 0 && largestKey) {
    out.set(largestKey, roundMoney((out.get(largestKey) ?? 0) - drift))
  }

  return out
}

export function computeCandleGiftSetPricing(
  lines: CandleGiftSetPricingLine[],
  config: CandleGiftSetConfig
): CandleGiftSetPricingResult {
  const regularSubtotal = roundMoney(
    lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
  )

  const adjustedLineTotals = new Map<string, number>()
  for (const line of lines) {
    adjustedLineTotals.set(line.lineKey, roundMoney(line.unitPrice * line.quantity))
  }

  if (!config.enabled || config.productIds.length === 0) {
    return {
      regularSubtotal,
      adjustedSubtotal: regularSubtotal,
      discountAmount: 0,
      completeSets: 0,
      adjustedLineTotals,
    }
  }

  const eligibleIds = new Set(config.productIds)
  const unitPrices: number[] = []
  const eligibleLineRegular = new Map<string, number>()

  for (const line of lines) {
    if (!eligibleIds.has(line.productId)) continue
    const regular = line.unitPrice * line.quantity
    eligibleLineRegular.set(
      line.lineKey,
      (eligibleLineRegular.get(line.lineKey) ?? 0) + regular
    )
    for (let i = 0; i < line.quantity; i++) {
      unitPrices.push(line.unitPrice)
    }
  }

  const eligibleRegular = roundMoney([...eligibleLineRegular.values()].reduce((s, v) => s + v, 0))
  if (unitPrices.length === 0 || eligibleRegular <= 0) {
    return {
      regularSubtotal,
      adjustedSubtotal: regularSubtotal,
      discountAmount: 0,
      completeSets: 0,
      adjustedLineTotals,
    }
  }

  const requiredQty = Math.max(1, Math.floor(Number(config.requiredQuantity)) || 1)

  const completeSets = Math.floor(unitPrices.length / requiredQty)
  const adjustedEligible = computeAdjustedEligibleTotal(
    unitPrices,
    requiredQty,
    config.bundlePriceLek
  )
  const discountAmount = roundMoney(Math.max(0, eligibleRegular - adjustedEligible))

  const eligibleAdjusted = distributeDiscount(eligibleLineRegular, discountAmount)
  for (const [key, total] of eligibleAdjusted) {
    adjustedLineTotals.set(key, total)
  }

  const adjustedSubtotal = roundMoney(
    [...adjustedLineTotals.values()].reduce((sum, v) => sum + v, 0)
  )

  return {
    regularSubtotal,
    adjustedSubtotal,
    discountAmount,
    completeSets,
    adjustedLineTotals,
  }
}

export function computeCandleGiftSetPricingFromCartItems(
  items: CartLine[],
  config: CandleGiftSetConfig
): CandleGiftSetPricingResult & {
  getLineTotal: (productId: string, variantId: string) => number
  getEffectiveUnitPrice: (productId: string, variantId: string, quantity: number) => number
} {
  const safeItems = sanitizeCartItems(items)
  const lines: CandleGiftSetPricingLine[] = safeItems.map((item) => ({
    lineKey: cartLineKey(item.product.id, item.variant.id),
    productId: item.product.id,
    quantity: item.quantity,
    unitPrice: Number(item.variant.price) || 0,
  }))

  const result = computeCandleGiftSetPricing(lines, config)

  const findLine = (productId: string, variantId: string) =>
    safeItems.find((i) => i.product.id === productId && i.variant.id === variantId)

  return {
    ...result,
    getLineTotal: (productId, variantId) => {
      const line = findLine(productId, variantId)
      if (!line || !isValidCartLine(line)) return 0
      return (
        result.adjustedLineTotals.get(cartLineKey(productId, variantId)) ??
        roundMoney(line.variant.price * line.quantity)
      )
    },
    getEffectiveUnitPrice: (productId, variantId, quantity) => {
      const line = findLine(productId, variantId)
      if (!line || quantity <= 0) return 0
      const lineTotal =
        result.adjustedLineTotals.get(cartLineKey(productId, variantId)) ??
        roundMoney(line.variant.price * line.quantity)
      return roundMoney(lineTotal / quantity)
    },
  }
}

export type OrderLineForCandleGiftSet = {
  productId: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

/** Server-side: apply bundle pricing to priced order lines before coupons / totals. */
export function applyCandleGiftSetToOrderLines(
  orderLines: OrderLineForCandleGiftSet[],
  config: CandleGiftSetConfig
): { discountAmount: number; completeSets: number } {
  const pricingLines: CandleGiftSetPricingLine[] = orderLines.map((line, index) => ({
    lineKey: String(index),
    productId: line.productId,
    quantity: line.quantity,
    unitPrice: line.unitPrice,
  }))

  const pricing = computeCandleGiftSetPricing(pricingLines, config)
  if (pricing.discountAmount <= 0) {
    return { discountAmount: 0, completeSets: pricing.completeSets }
  }

  for (let i = 0; i < orderLines.length; i++) {
    const adjusted = pricing.adjustedLineTotals.get(String(i))
    if (adjusted == null) continue
    const line = orderLines[i]!
    line.lineTotal = adjusted
    line.unitPrice = line.quantity > 0 ? roundMoney(adjusted / line.quantity) : line.unitPrice
  }

  return { discountAmount: pricing.discountAmount, completeSets: pricing.completeSets }
}
