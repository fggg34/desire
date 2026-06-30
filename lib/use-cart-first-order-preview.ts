'use client'

import { useMemo } from 'react'
import { firstOrderDiscountAmount } from '@/lib/checkout-rules'
import { firstOrderDiscountableMerchandiseSubtotal } from '@/lib/first-order-exclusions'
import { roundMoney } from '@/lib/pricing'
import { useFirstOrderPromo } from '@/lib/use-first-order-eligible'
import type { CartLine } from '@/lib/cart-store'

/**
 * Preview of the logged-in “first order” 10% discount for cart UIs (matches checkout / place-order).
 * Uses merchandise excluding gift cards and admin-configured brand/product exclusions.
 */
export function useCartFirstOrderPreview(
  items: CartLine[],
  subtotal: number,
  couponDiscountAmount: number
) {
  const { eligible: firstOrderEligible, exclusions } = useFirstOrderPromo()

  const firstOrderDiscountableSubtotal = useMemo(
    () =>
      firstOrderDiscountableMerchandiseSubtotal(
        items.map((i) => ({
          lineTotal: i.variant.price * i.quantity,
          isGiftCard: i.product.isGiftCard === true,
          brandId: i.product.brandId ?? null,
          productSlug: i.product.slug,
        })),
        exclusions
      ),
    [items, exclusions]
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
    () => roundMoney(Math.max(0, subtotal - couponDiscountAmount - firstOrderDiscountPreview)),
    [subtotal, couponDiscountAmount, firstOrderDiscountPreview]
  )

  return {
    firstOrderEligible,
    firstOrderExclusions: exclusions,
    firstOrderDiscountPreview,
    estimatedMerchandiseTotal,
  }
}
