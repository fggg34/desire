'use client'

import { useMemo } from 'react'
import { useCart } from '@/lib/cart-context'
import {
  couponEligibleMerchandiseSubtotal,
  giftCardRedemptionEligibleMerchandiseSubtotal,
} from '@/lib/coupon-brand-rules'
import { firstOrderDiscountAmount } from '@/lib/checkout-rules'
import { firstOrderDiscountableMerchandiseSubtotal } from '@/lib/first-order-exclusions'
import { orderCouponDiscountAmount, orderGiftCardCreditAmount, roundMoney } from '@/lib/pricing'
import { computeCandleGiftSetPricingFromCartItems } from '@/lib/candle-gift-set-pricing'
import { useCandleGiftSetConfig } from '@/lib/use-candle-gift-set-config'
import { sanitizeCartItems } from '@/lib/cart-line-sanitize'
import { useFirstOrderPromo } from '@/lib/use-first-order-eligible'
import type { CartLine } from '@/lib/cart-store'

function buildCouponLines(
  items: CartLine[],
  getLineTotal: (productId: string, variantId: string) => number
) {
  return items
    .filter((i) => i?.product?.id && i?.variant?.id)
    .map((i) => ({
      lineTotal: getLineTotal(i.product.id, i.variant.id),
      brandId: i.product.brandId ?? null,
      isGiftCard: i.product.isGiftCard === true,
    }))
}

function fallbackPricing(items: CartLine[]) {
  const subtotal = items.reduce(
    (sum, i) => sum + (Number(i?.variant?.price) || 0) * (Number(i?.quantity) || 0),
    0
  )
  const getLineTotal = (productId: string, variantId: string) => {
    const line = items.find((i) => i.product?.id === productId && i.variant?.id === variantId)
    if (!line) return 0
    return roundMoney((Number(line.variant.price) || 0) * (Number(line.quantity) || 0))
  }
  const getEffectiveUnitPrice = (productId: string, variantId: string, quantity: number) => {
    if (quantity <= 0) return 0
    return roundMoney(getLineTotal(productId, variantId) / quantity)
  }
  return {
    regularSubtotal: roundMoney(subtotal),
    adjustedSubtotal: roundMoney(subtotal),
    discountAmount: 0,
    completeSets: 0,
    getLineTotal,
    getEffectiveUnitPrice,
  }
}

/**
 * Cart / checkout merchandise totals with candle gift-set bundle pricing applied.
 */
export function useMerchandiseTotals() {
  const cart = useCart()
  const { items: rawItems, appliedCoupon } = cart
  const items = useMemo(() => sanitizeCartItems(rawItems), [rawItems])
  const { config: candleGiftSetConfig } = useCandleGiftSetConfig()
  const { eligible: firstOrderEligible, exclusions: firstOrderExclusions } = useFirstOrderPromo()

  const pricing = useMemo(() => {
    try {
      return computeCandleGiftSetPricingFromCartItems(items, candleGiftSetConfig)
    } catch {
      return fallbackPricing(items)
    }
  }, [items, candleGiftSetConfig])

  const couponDiscountAmount = useMemo(() => {
    if (!appliedCoupon) return 0
    const lines = buildCouponLines(items, pricing.getLineTotal)
    if (appliedCoupon.kind === 'giftCard') {
      const eligible = giftCardRedemptionEligibleMerchandiseSubtotal(
        lines.map((l) => ({ lineTotal: l.lineTotal, isGiftCard: l.isGiftCard }))
      )
      return orderGiftCardCreditAmount(eligible, appliedCoupon.amount)
    }
    const eligible = couponEligibleMerchandiseSubtotal(
      lines,
      appliedCoupon.includedBrandIds ?? [],
      appliedCoupon.excludedBrandIds ?? []
    )
    return orderCouponDiscountAmount(eligible, appliedCoupon.discountPercent)
  }, [appliedCoupon, items, pricing])

  const firstOrderDiscountableSubtotal = useMemo(
    () =>
      firstOrderDiscountableMerchandiseSubtotal(
        items.map((i) => ({
          lineTotal: pricing.getLineTotal(i.product.id, i.variant.id),
          isGiftCard: i.product.isGiftCard === true,
          brandId: i.product.brandId ?? null,
          productSlug: i.product.slug,
        })),
        firstOrderExclusions
      ),
    [items, pricing, firstOrderExclusions]
  )

  const firstOrderDiscountPreview = useMemo(
    () =>
      firstOrderDiscountAmount(
        firstOrderDiscountableSubtotal,
        couponDiscountAmount,
        firstOrderEligible
      ),
    [firstOrderDiscountableSubtotal, couponDiscountAmount, firstOrderEligible]
  )

  const estimatedMerchandiseTotal = useMemo(
    () =>
      roundMoney(
        Math.max(0, pricing.adjustedSubtotal - couponDiscountAmount - firstOrderDiscountPreview)
      ),
    [pricing.adjustedSubtotal, couponDiscountAmount, firstOrderDiscountPreview]
  )

  return {
    ...cart,
    subtotal: pricing.adjustedSubtotal,
    regularSubtotal: pricing.regularSubtotal,
    candleGiftSetDiscount: pricing.discountAmount,
    candleGiftSetCompleteSets: pricing.completeSets,
    getLineTotal: pricing.getLineTotal,
    getEffectiveUnitPrice: pricing.getEffectiveUnitPrice,
    couponDiscountAmount,
    firstOrderEligible,
    firstOrderExclusions,
    firstOrderDiscountPreview,
    estimatedMerchandiseTotal,
  }
}
