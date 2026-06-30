'use server'

import { startOfDay } from 'date-fns'
import { Prisma } from '@prisma/client'
import { getServerSession } from 'next-auth/next'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth-options'
import { checkoutFormSchema } from '@/lib/validation/checkout'
import {
  firstOrderDiscountAmount,
  netMerchandiseLek,
  shippingLekAfterFreeShippingRule,
} from '@/lib/checkout-rules'
import {
  baseUnitPriceFromValues,
  orderCouponDiscountAmount,
  orderGiftCardCreditAmount,
  roundMoney,
  unitAfterProductDiscount,
} from '@/lib/pricing'
import { loadActivePromotionRulesTx, maxPromotionDiscountPercent } from '@/lib/promotions'
import { sendOrderEmails, sendDiscoveryTesterLowStockEmail } from '@/lib/mail'
import { DISCOVERY_TESTER_LOW_STOCK_THRESHOLD } from '@/lib/discovery-tester-stock'
import {
  couponEligibleMerchandiseSubtotal,
  giftCardRedemptionEligibleMerchandiseSubtotal,
  parseCouponBrandIds,
} from '@/lib/coupon-brand-rules'
import {
  firstOrderDiscountableMerchandiseSubtotal,
  getFirstOrderExclusions,
} from '@/lib/first-order-exclusions'
import {
  applyCashbackSpendInTx,
  CASHBACK_ENABLED,
  creditGiftCardSurplusAsCashbackInTx,
} from '@/lib/cashback'
import {
  applyGiftCardBalanceSpendInTx,
  creditGiftCardSurplusToBalanceInTx,
} from '@/lib/gift-card-balance'
import {
  DISCOVERY_TESTERS_SECTION_KEY,
  parseDiscoveryTesters,
  serializeDiscoveryTesters,
} from '@/lib/discovery-testers-config'
import { getCandleGiftSetConfig } from '@/lib/candle-gift-set-config'
import { applyCandleGiftSetToOrderLines } from '@/lib/candle-gift-set-pricing'

export type PlaceOrderResult =
  | { ok: true; orderId: string; orderNumber: string }
  | { ok: false; error: string }

export async function placeOrder(raw: unknown): Promise<PlaceOrderResult> {
  const session = await getServerSession(authOptions)

  const parsed = checkoutFormSchema.safeParse(raw)
  if (!parsed.success) {
    const first =
      parsed.error.errors[0]?.message ?? 'sf.checkout_page.validation_invalid_form'
    return { ok: false, error: first }
  }

  const {
    email,
    fullName,
    phone,
    street,
    city,
    state,
    postcode,
    country,
    lines,
    couponCode,
    cashbackToUseLek: rawCashback,
    giftCardBalanceToUseLek: rawGiftBalance,
    isGiftOrder,
    giftMessage,
  } = parsed.data
  const cashbackRequest = CASHBACK_ENABLED
    ? Math.max(0, Math.floor(Number(rawCashback ?? 0)))
    : 0
  const giftCardBalanceRequest = CASHBACK_ENABLED
    ? 0
    : Math.max(0, Math.floor(Number(rawGiftBalance ?? 0)))
  if (cashbackRequest > 0 && !session?.user?.id) {
    return { ok: false, error: 'sf.checkout_page.order_err_cashback_signin' }
  }
  if (giftCardBalanceRequest > 0 && !session?.user?.id) {
    return { ok: false, error: 'sf.checkout_page.order_err_gift_balance_signin' }
  }
  if (!lines.length) {
    return { ok: false, error: 'sf.checkout_page.order_err_cart_empty' }
  }

  const shippingAddress = {
    email: email.trim().toLowerCase(),
    fullName,
    phone,
    street,
    city,
    state,
    postcode,
    country,
  }

  let linkedUserId: string | null = null
  if (session?.user?.id) {
    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user) {
      return { ok: false, error: 'sf.checkout_page.order_err_account_not_found' }
    }
    linkedUserId = user.id
  }

  const firstOrderExclusions = await getFirstOrderExclusions()

  try {
    const result = await prisma.$transaction(async (tx) => {
      const promoRules = await loadActivePromotionRulesTx(tx)

      const orderLines: {
        productId: string
        productName: string
        variantId: string | null
        variantLabel: string | null
        sku: string | null
        quantity: number
        unitPrice: number
        lineTotal: number
        image: string
        giftRecipient: {
          firstName: string
          lastName: string
          phone: string
          email?: string
          message?: string
        } | null
        lineMeta: {
          discoverySet?: {
            testerIds: string[]
            testerNames?: string[]
          }
        } | null
      }[] = []

      const pricedLines: {
        lineTotal: number
        brandId: string | null
        isGiftCard: boolean
        productSlug: string
      }[] = []
      let subtotal = 0

      for (const line of lines) {
        const product = await tx.product.findUnique({
          where: { id: line.productId },
          include: { variations: true, categories: true },
        })
        if (!product || product.status !== 'published') {
          throw new Error('sf.checkout_page.order_err_product_unavailable')
        }

        const promoPct = maxPromotionDiscountPercent(
          product.id,
          product.categories.map((c) => c.id),
          product.brandId,
          promoRules,
          { isGiftCard: product.isGiftCard === true }
        )
        const productType = (product.type ?? '').trim().toLowerCase()
        const isVariable = productType === 'variable' && product.variations.length > 0
        const requestedVariantId = String(line.variantId ?? '').trim()
        const discoveryTesterIds = (line.lineMeta?.discoverySet?.testerIds ?? [])
          .map((id) => String(id).trim())
          .filter(Boolean)
        const discoveryTesterNames = (line.lineMeta?.discoverySet?.testerNames ?? [])
          .map((name) => String(name).trim())
          .filter(Boolean)
        const lineMeta =
          discoveryTesterIds.length === 5
            ? {
                discoverySet: {
                  testerIds: discoveryTesterIds,
                  testerNames: discoveryTesterNames.length ? discoveryTesterNames : undefined,
                },
              }
            : null

        // Gift recipient must only be persisted on gift-card products.
        const rawRecipient = line.giftRecipient
        const giftRecipient =
          product.isGiftCard && rawRecipient
            ? {
                firstName: rawRecipient.firstName.trim(),
                lastName: rawRecipient.lastName.trim(),
                phone: rawRecipient.phone.trim(),
                email: rawRecipient.email?.trim()
                  ? rawRecipient.email.trim().toLowerCase()
                  : undefined,
                message: rawRecipient.message?.trim() || undefined,
              }
            : null
        if (product.isGiftCard && (!giftRecipient || !giftRecipient.phone)) {
          throw new Error('sf.checkout_page.order_err_gift_recipient_required')
        }
        const lineQuantity = product.isGiftCard ? 1 : line.quantity

        if (isVariable) {
          let variant = product.variations.find((v) => v.id === requestedVariantId)
          if (!variant && product.variations.length === 1) {
            variant = product.variations[0]
          }
          if (!variant) {
            throw new Error('sf.checkout_page.order_err_variant_unavailable')
          }
          const base = baseUnitPriceFromValues(variant.price, variant.salePrice)
          const { unit } = unitAfterProductDiscount(base, promoPct)
          const lineTotal = unit * lineQuantity
          subtotal += lineTotal
          pricedLines.push({
            lineTotal,
            brandId: product.brandId,
            isGiftCard: product.isGiftCard,
            productSlug: product.slug,
          })

          orderLines.push({
            productId: product.id,
            productName: product.name,
            variantId: variant.id,
            variantLabel: variant.label ?? null,
            sku: variant.sku,
            quantity: lineQuantity,
            unitPrice: unit,
            lineTotal,
            image: product.image,
            giftRecipient,
            lineMeta,
          })
        } else {
          const base = baseUnitPriceFromValues(product.price, product.salePrice)
          const { unit } = unitAfterProductDiscount(base, promoPct)
          const lineTotal = unit * lineQuantity
          subtotal += lineTotal
          pricedLines.push({
            lineTotal,
            brandId: product.brandId,
            isGiftCard: product.isGiftCard,
            productSlug: product.slug,
          })

          orderLines.push({
            productId: product.id,
            productName: product.name,
            variantId: null,
            variantLabel: null,
            sku: product.sku,
            quantity: lineQuantity,
            unitPrice: unit,
            lineTotal,
            image: product.image,
            giftRecipient,
            lineMeta,
          })
        }
      }

      const candleGiftSetConfig = await getCandleGiftSetConfig()
      const candleGiftSetResult = applyCandleGiftSetToOrderLines(orderLines, candleGiftSetConfig)
      if (candleGiftSetResult.discountAmount > 0) {
        subtotal = roundMoney(orderLines.reduce((sum, line) => sum + line.lineTotal, 0))
        for (let i = 0; i < orderLines.length; i++) {
          const ol = orderLines[i]!
          const pl = pricedLines[i]
          if (pl) pl.lineTotal = ol.lineTotal
        }
      }

      const discoveryNotes = orderLines
        .filter((l) => l.lineMeta?.discoverySet?.testerIds?.length === 5)
        .map((l, index) => {
          const names = l.lineMeta?.discoverySet?.testerNames?.length
            ? ` (${l.lineMeta.discoverySet.testerNames.join(', ')})`
            : ''
          return `Discovery set #${index + 1}: ${l.lineMeta?.discoverySet?.testerIds.join(', ')}${names}`
        })
      const orderNotes = [
        discoveryNotes.length ? ['Discovery set selections:', ...discoveryNotes].join('\n') : null,
        candleGiftSetResult.completeSets > 0
          ? `Candle gift set: ${candleGiftSetResult.completeSets}× bundle (${candleGiftSetConfig.bundlePriceLek} Lek each, −${candleGiftSetResult.discountAmount} Lek total)`
          : null,
      ]
        .filter(Boolean)
        .join('\n\n') || null

      let lowStockAlerts: Array<{ id: string; name: string; brandName: string; stock: number }> = []
      if (orderLines.some((l) => l.lineMeta?.discoverySet?.testerIds?.length === 5)) {
        const usageByTester = new Map<string, number>()
        for (const line of orderLines) {
          const ids = line.lineMeta?.discoverySet?.testerIds ?? []
          if (ids.length !== 5) continue
          for (const testerId of ids) {
            usageByTester.set(testerId, (usageByTester.get(testerId) ?? 0) + line.quantity)
          }
        }

        const row = await tx.homepageSectionConfig.findUnique({
          where: { key: DISCOVERY_TESTERS_SECTION_KEY },
        })
        const testers = parseDiscoveryTesters(row?.data)
        const byId = new Map(testers.map((t) => [t.id, t]))

        for (const [testerId, used] of usageByTester.entries()) {
          const tester = byId.get(testerId)
          if (!tester) {
            throw new Error('sf.checkout_page.order_err_discovery_tester_invalid')
          }
          if (tester.stock < used) {
            throw new Error('sf.checkout_page.order_err_discovery_tester_oos')
          }
        }

        const updatedTesters = testers.map((tester) => {
          const used = usageByTester.get(tester.id) ?? 0
          if (!used) return tester
          const nextStock = Math.max(0, tester.stock - used)
          if (
            tester.stock > DISCOVERY_TESTER_LOW_STOCK_THRESHOLD &&
            nextStock <= DISCOVERY_TESTER_LOW_STOCK_THRESHOLD
          ) {
            lowStockAlerts.push({
              id: tester.id,
              name: tester.name,
              brandName: tester.brandName,
              stock: nextStock,
            })
          }
          return { ...tester, stock: nextStock }
        })

        await tx.homepageSectionConfig.upsert({
          where: { key: DISCOVERY_TESTERS_SECTION_KEY },
          create: {
            key: DISCOVERY_TESTERS_SECTION_KEY,
            enabled: true,
            data: serializeDiscoveryTesters(updatedTesters) as unknown as object,
          },
          update: {
            data: serializeDiscoveryTesters(updatedTesters) as unknown as object,
          },
        })

      }

      let savedCouponCode: string | null = null
      let couponDiscount = 0
      let giftCardIdToRedeem: string | null = null
      let giftCardFaceValue: number | null = null

      if (couponCode?.trim()) {
        const code = couponCode.trim().toUpperCase()
        const coupon = await tx.coupon.findUnique({ where: { code } })
        if (coupon) {
          if (!coupon.isActive) {
            throw new Error('sf.coupon.err_expired_or_invalid')
          }
          if (startOfDay(coupon.expiryDate) < startOfDay(new Date())) {
            throw new Error('sf.coupon.err_expired_or_invalid')
          }
          const includedBrandIds = parseCouponBrandIds(coupon.includedBrandIds)
          const excludedBrandIds = parseCouponBrandIds(coupon.excludedBrandIds)
          const eligible = couponEligibleMerchandiseSubtotal(
            pricedLines.map((l) => ({
              lineTotal: l.lineTotal,
              brandId: l.brandId,
              isGiftCard: l.isGiftCard,
            })),
            includedBrandIds,
            excludedBrandIds
          )
          const hasBrandRules = includedBrandIds.length > 0 || excludedBrandIds.length > 0
          if (hasBrandRules && eligible <= 0) {
            throw new Error('sf.coupon.err_brands')
          }
          savedCouponCode = coupon.code
          couponDiscount = orderCouponDiscountAmount(eligible, coupon.discountPercent)
        } else {
          const gc = await tx.giftCard.findUnique({ where: { code } })
          if (!gc) {
            throw new Error('sf.coupon.err_expired_or_invalid')
          }
          if (!linkedUserId) {
            throw new Error('sf.coupon.err_gift_checkout_guest')
          }
          if (!gc.isActivated) {
            throw new Error('sf.coupon.err_gift_inactive')
          }
          if (gc.redeemedAt) {
            throw new Error('sf.coupon.err_gift_used')
          }
          const giftEligible = giftCardRedemptionEligibleMerchandiseSubtotal(
            pricedLines.map((l) => ({
              lineTotal: l.lineTotal,
              isGiftCard: l.isGiftCard,
            }))
          )
          if (giftEligible <= 0) {
            throw new Error('sf.checkout_page.order_err_gift_order_ineligible')
          }
          giftCardFaceValue = gc.amount
          savedCouponCode = gc.code
          couponDiscount = orderGiftCardCreditAmount(giftEligible, gc.amount)
          giftCardIdToRedeem = gc.id
        }
      }

      let giftCardSurplusCashbackLek = 0
      if (giftCardIdToRedeem != null && giftCardFaceValue != null && linkedUserId) {
        const appliedLek = Math.floor(roundMoney(couponDiscount))
        const faceLek = Math.floor(Number(giftCardFaceValue))
        giftCardSurplusCashbackLek = Math.max(0, faceLek - appliedLek)
      }

      let firstOrderEligible = false
      if (linkedUserId) {
        const priorOrders = await tx.order.count({ where: { userId: linkedUserId } })
        firstOrderEligible = priorOrders === 0
      }
      const firstOrderDiscountableSubtotal = firstOrderDiscountableMerchandiseSubtotal(
        pricedLines,
        firstOrderExclusions
      )
      const firstOrderDiscount = firstOrderDiscountAmount(
        firstOrderDiscountableSubtotal,
        couponDiscount,
        firstOrderEligible
      )

      const netMerch = netMerchandiseLek(subtotal, couponDiscount, firstOrderDiscount)
      const shipping = shippingLekAfterFreeShippingRule(netMerch, country, city)
      if (shipping === null) {
        throw new Error('sf.checkout_page.order_err_shipping_destination')
      }
      const tax = 0
      const preCashbackTotal = roundMoney(netMerch + shipping + tax)

      let cashbackUsed = 0
      if (linkedUserId && cashbackRequest > 0) {
        const u = await tx.user.findUnique({
          where: { id: linkedUserId },
          select: { cashbackBalance: true },
        })
        const balanceLek = Math.max(0, Math.floor(u?.cashbackBalance ?? 0))
        const maxUse = Math.min(balanceLek, Math.max(0, Math.floor(preCashbackTotal)))
        cashbackUsed = Math.min(cashbackRequest, maxUse)
      }

      const afterCashback = roundMoney(preCashbackTotal - cashbackUsed)
      let giftCardBalanceUsed = 0
      if (linkedUserId && giftCardBalanceRequest > 0) {
        const u = await tx.user.findUnique({
          where: { id: linkedUserId },
          select: { giftCardBalanceLek: true },
        })
        const balanceLek = Math.max(0, Math.floor(u?.giftCardBalanceLek ?? 0))
        const maxUse = Math.min(balanceLek, Math.max(0, Math.floor(afterCashback)))
        giftCardBalanceUsed = Math.min(giftCardBalanceRequest, maxUse)
      }

      const total = roundMoney(afterCashback - giftCardBalanceUsed)
      const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}`

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: linkedUserId,
          status: 'processing',
          paymentMethod: 'COD',
          subtotal,
          shipping,
          tax,
          total,
          cashbackUsed,
          giftCardBalanceUsed,
          giftCardSurplusCashbackLek,
          couponCode: savedCouponCode,
          couponDiscount,
          firstOrderDiscount,
          shippingAddress,
          billingAddress: shippingAddress,
          notes: orderNotes,
          isGiftOrder: Boolean(isGiftOrder),
          giftMessage:
            isGiftOrder && giftMessage?.trim() ? giftMessage.trim().slice(0, 500) : null,
          items: {
            create: orderLines.map((l) => ({
              productId: l.productId,
              productName: l.productName,
              variantId: l.variantId,
              variantLabel: l.variantLabel,
              sku: l.sku,
              quantity: l.quantity,
              unitPrice: l.unitPrice,
              lineTotal: l.lineTotal,
              image: l.image,
              giftRecipient: l.giftRecipient
                ? (l.giftRecipient as unknown as Prisma.InputJsonValue)
                : Prisma.JsonNull,
            })),
          },
        },
      })

      if (cashbackUsed > 0 && linkedUserId) {
        await applyCashbackSpendInTx(tx, {
          userId: linkedUserId,
          amountLek: cashbackUsed,
          orderId: order.id,
        })
      }

      if (giftCardSurplusCashbackLek > 0 && linkedUserId) {
        if (CASHBACK_ENABLED) {
          await creditGiftCardSurplusAsCashbackInTx(tx, {
            userId: linkedUserId,
            amountLek: giftCardSurplusCashbackLek,
            orderId: order.id,
          })
        } else {
          await creditGiftCardSurplusToBalanceInTx(tx, {
            userId: linkedUserId,
            amountLek: giftCardSurplusCashbackLek,
            orderId: order.id,
          })
        }
      }

      if (giftCardBalanceUsed > 0 && linkedUserId) {
        await applyGiftCardBalanceSpendInTx(tx, {
          userId: linkedUserId,
          amountLek: giftCardBalanceUsed,
          orderId: order.id,
        })
      }

      if (giftCardIdToRedeem) {
        const redeemed = await tx.giftCard.updateMany({
          where: {
            id: giftCardIdToRedeem,
            redeemedAt: null,
            isActivated: true,
          },
          data: {
            redeemedAt: new Date(),
            redeemedOrderId: order.id,
          },
        })
        if (redeemed.count !== 1) {
          throw new Error('sf.checkout_page.order_err_gift_redeem_failed')
        }
      }

      return {
        order,
        lowStockAlerts,
      }
    })

    revalidatePath('/account/orders')
    revalidatePath('/account/cashback')
    revalidatePath('/account/gift-balance')
    revalidatePath('/admin')
    revalidatePath('/admin/orders')
    revalidatePath('/admin/analytics')
    revalidatePath('/admin/coupons')
    revalidatePath('/admin/gift-cards')
    revalidatePath('/admin/testers')
    revalidatePath('/discovery-set')

    const forEmail = await prisma.order.findUnique({
      where: { id: result.order.id },
      include: { items: true },
    })
    if (forEmail) {
      void sendOrderEmails(forEmail).catch((err) =>
        console.error('[place-order] mail:', err instanceof Error ? err.message : err)
      )
    }
    if (result.lowStockAlerts.length) {
      void sendDiscoveryTesterLowStockEmail(result.lowStockAlerts).catch((err) =>
        console.error('[place-order] low-stock mail:', err instanceof Error ? err.message : err)
      )
    }

    return { ok: true, orderId: result.order.id, orderNumber: result.order.orderNumber }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'sf.checkout_page.error_generic'
    return { ok: false, error: msg }
  }
}
