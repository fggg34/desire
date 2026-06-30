import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { roundMoney } from '@/lib/pricing'

/** Toggle store cashback (earn, spend, gift-card surplus credit). */
export const CASHBACK_ENABLED = false

/** Earn rate on order total (ALL) when status becomes completed or delivered. */
export const CASHBACK_EARN_RATE = 0.05

export function cashbackEarnAmountFromOrderTotalLek(orderTotal: number): number {
  const t = Number(orderTotal)
  if (!Number.isFinite(t) || t <= 0) return 0
  return Math.floor(t * CASHBACK_EARN_RATE)
}

const COMPLETED_STATUSES = new Set(['completed', 'delivered'])

/**
 * Credits the customer once when an order is completed/delivered. Idempotent per order.
 * Only for orders linked to a user (logged-in checkout).
 */
export async function creditCashbackIfOrderCompleted(orderId: string): Promise<void> {
  if (!CASHBACK_ENABLED) return
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        userId: true,
        status: true,
        total: true,
        cashbackCreditProcessed: true,
      },
    })
    if (!order?.userId) return
    if (order.cashbackCreditProcessed) return
    if (!COMPLETED_STATUSES.has(order.status)) return

    const earned = cashbackEarnAmountFromOrderTotalLek(order.total)

    const locked = await tx.order.updateMany({
      where: { id: orderId, cashbackCreditProcessed: false },
      data: { cashbackCreditProcessed: true, cashbackEarned: earned },
    })
    if (locked.count !== 1) return

    if (earned > 0) {
      const user = await tx.user.update({
        where: { id: order.userId },
        data: { cashbackBalance: { increment: earned } },
        select: { cashbackBalance: true },
      })
      await tx.cashbackTransaction.create({
        data: {
          userId: order.userId,
          type: 'EARNED',
          amountLek: earned,
          balanceAfter: roundMoney(user.cashbackBalance),
          orderId: order.id,
        },
      })
    }
  })
}

export type CashbackSpendTx = Prisma.TransactionClient

/**
 * Apply cashback spend inside an existing transaction. Caller must pass the order id after order row exists if linking is required —
 * for place-order, pass the new order id after create.
 */
export async function applyCashbackSpendInTx(
  tx: CashbackSpendTx,
  args: {
    userId: string
    amountLek: number
    orderId: string
  }
): Promise<void> {
  if (!CASHBACK_ENABLED) return
  const raw = Math.floor(Number(args.amountLek))
  if (!Number.isFinite(raw) || raw <= 0) return

  const updated = await tx.user.updateMany({
    where: { id: args.userId, cashbackBalance: { gte: raw } },
    data: { cashbackBalance: { decrement: raw } },
  })
  if (updated.count !== 1) {
    throw new Error('Insufficient cashback balance.')
  }

  const user = await tx.user.findUnique({
    where: { id: args.userId },
    select: { cashbackBalance: true },
  })
  if (!user) throw new Error('Account not found.')

  await tx.cashbackTransaction.create({
    data: {
      userId: args.userId,
      type: 'SPENT',
      amountLek: raw,
      balanceAfter: roundMoney(user.cashbackBalance),
      orderId: args.orderId,
    },
  })
}

/**
 * When a gift card's face value exceeds the amount applied to the order, credit the remainder as cashback (signed-in only).
 */
export async function creditGiftCardSurplusAsCashbackInTx(
  tx: CashbackSpendTx,
  args: { userId: string; amountLek: number; orderId: string }
): Promise<void> {
  if (!CASHBACK_ENABLED) return
  const raw = Math.floor(Number(args.amountLek))
  if (!Number.isFinite(raw) || raw <= 0) return

  const user = await tx.user.update({
    where: { id: args.userId },
    data: { cashbackBalance: { increment: raw } },
    select: { cashbackBalance: true },
  })

  await tx.cashbackTransaction.create({
    data: {
      userId: args.userId,
      type: 'GIFT_CARD_SURPLUS',
      amountLek: raw,
      balanceAfter: roundMoney(user.cashbackBalance),
      orderId: args.orderId,
    },
  })
}
