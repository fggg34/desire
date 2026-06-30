'use server'

import { startOfDay } from 'date-fns'
import { getServerSession } from 'next-auth/next'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth-options'
import {
  couponEligibleMerchandiseSubtotal,
  giftCardRedemptionEligibleMerchandiseSubtotal,
  parseCouponBrandIds,
} from '@/lib/coupon-brand-rules'

export type ValidateCouponResult =
  | {
      ok: true
      kind: 'coupon'
      code: string
      discountPercent: number
      includedBrandIds: string[]
      excludedBrandIds: string[]
    }
  | {
      ok: true
      kind: 'giftCard'
      code: string
      amount: number
    }
  | { ok: false; error: string }

/** Optional cart lines so we can reject brand-restricted coupons or unusable gift cards. */
export type CartLineForCoupon = {
  brandId?: string | null
  lineTotal: number
  /** When true, line is excluded from gift-card redemption subtotal. */
  isGiftCard?: boolean | null
}

export async function validateCouponCode(
  raw: string,
  cartLines?: CartLineForCoupon[]
): Promise<ValidateCouponResult> {
  const code = raw.trim().toUpperCase()
  if (!code) {
    return { ok: false, error: 'sf.coupon.err_empty' }
  }

  const coupon = await prisma.coupon.findUnique({ where: { code } })
  if (coupon) {
    if (!coupon.isActive) {
      return { ok: false, error: 'sf.coupon.err_inactive' }
    }
    const today = startOfDay(new Date())
    const exp = startOfDay(coupon.expiryDate)
    if (exp < today) {
      return { ok: false, error: 'sf.coupon.err_expired' }
    }

    const includedBrandIds = parseCouponBrandIds(coupon.includedBrandIds)
    const excludedBrandIds = parseCouponBrandIds(coupon.excludedBrandIds)

    if (cartLines && cartLines.length > 0) {
      const priced = cartLines.map((l) => ({
        lineTotal: l.lineTotal,
        brandId: l.brandId ?? null,
        isGiftCard: l.isGiftCard === true,
      }))
      const eligible = couponEligibleMerchandiseSubtotal(priced, includedBrandIds, excludedBrandIds)
      const hasRules = includedBrandIds.length > 0 || excludedBrandIds.length > 0
      if (hasRules && eligible <= 0) {
        return { ok: false, error: 'sf.coupon.err_brands' }
      }
    }

    return {
      ok: true,
      kind: 'coupon',
      code: coupon.code,
      discountPercent: coupon.discountPercent,
      includedBrandIds,
      excludedBrandIds,
    }
  }

  const giftCard = await prisma.giftCard.findUnique({ where: { code } })
  if (giftCard) {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return {
        ok: false,
        error: 'sf.coupon.err_gift_signin',
      }
    }
    if (!giftCard.isActivated) {
      return { ok: false, error: 'sf.coupon.err_gift_inactive' }
    }
    if (giftCard.redeemedAt) {
      return { ok: false, error: 'sf.coupon.err_gift_used' }
    }
    if (cartLines && cartLines.length > 0) {
      const eligible = giftCardRedemptionEligibleMerchandiseSubtotal(
        cartLines.map((l) => ({
          lineTotal: l.lineTotal,
          isGiftCard: l.isGiftCard === true,
        }))
      )
      if (eligible <= 0) {
        return {
          ok: false,
          error: 'sf.coupon.err_gift_merch_only',
        }
      }
    }
    return {
      ok: true,
      kind: 'giftCard',
      code: giftCard.code,
      amount: giftCard.amount,
    }
  }

  return { ok: false, error: 'sf.coupon.err_invalid' }
}
