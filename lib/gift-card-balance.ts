import type { Prisma } from '@prisma/client'
import { roundMoney } from '@/lib/pricing'

export type GiftCardBalanceTx = Prisma.TransactionClient

/**
 * When a gift card's face value exceeds the amount applied to the order, credit the remainder
 * to the customer's gift-card wallet (signed-in only).
 */
export async function creditGiftCardSurplusToBalanceInTx(
  tx: GiftCardBalanceTx,
  args: { userId: string; amountLek: number; orderId: string }
): Promise<void> {
  const raw = Math.floor(Number(args.amountLek))
  if (!Number.isFinite(raw) || raw <= 0) return

  const user = await tx.user.update({
    where: { id: args.userId },
    data: { giftCardBalanceLek: { increment: raw } },
    select: { giftCardBalanceLek: true },
  })

  await tx.giftCardBalanceTransaction.create({
    data: {
      userId: args.userId,
      type: 'GIFT_CARD_SURPLUS',
      amountLek: raw,
      balanceAfter: roundMoney(user.giftCardBalanceLek),
      orderId: args.orderId,
    },
  })
}

/** Apply gift-card wallet spend inside an existing transaction. */
export async function applyGiftCardBalanceSpendInTx(
  tx: GiftCardBalanceTx,
  args: {
    userId: string
    amountLek: number
    orderId: string
  }
): Promise<void> {
  const raw = Math.floor(Number(args.amountLek))
  if (!Number.isFinite(raw) || raw <= 0) return

  const updated = await tx.user.updateMany({
    where: { id: args.userId, giftCardBalanceLek: { gte: raw } },
    data: { giftCardBalanceLek: { decrement: raw } },
  })
  if (updated.count !== 1) {
    throw new Error('Insufficient gift card balance.')
  }

  const user = await tx.user.findUnique({
    where: { id: args.userId },
    select: { giftCardBalanceLek: true },
  })
  if (!user) throw new Error('Account not found.')

  await tx.giftCardBalanceTransaction.create({
    data: {
      userId: args.userId,
      type: 'SPENT',
      amountLek: raw,
      balanceAfter: roundMoney(user.giftCardBalanceLek),
      orderId: args.orderId,
    },
  })
}
