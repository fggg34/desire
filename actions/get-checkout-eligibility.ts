'use server'

import { getServerSession } from 'next-auth/next'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth-options'

import { CASHBACK_ENABLED } from '@/lib/cashback'
import {
  DEFAULT_FIRST_ORDER_EXCLUSIONS,
  getFirstOrderExclusions,
  type FirstOrderExclusions,
} from '@/lib/first-order-exclusions'

export async function getCheckoutEligibility(): Promise<{
  firstOrderEligible: boolean
  cashbackBalanceLek: number
  giftCardBalanceLek: number
  firstOrderExclusions: FirstOrderExclusions
}> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return {
      firstOrderEligible: false,
      cashbackBalanceLek: 0,
      giftCardBalanceLek: 0,
      firstOrderExclusions: DEFAULT_FIRST_ORDER_EXCLUSIONS,
    }
  }
  const [count, user, firstOrderExclusions] = await Promise.all([
    prisma.order.count({ where: { userId: session.user.id } }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { cashbackBalance: true, giftCardBalanceLek: true },
    }),
    getFirstOrderExclusions(),
  ])
  return {
    firstOrderEligible: count === 0,
    cashbackBalanceLek: CASHBACK_ENABLED
      ? Math.max(0, Math.floor(user?.cashbackBalance ?? 0))
      : 0,
    giftCardBalanceLek: CASHBACK_ENABLED
      ? 0
      : Math.max(0, Math.floor(user?.giftCardBalanceLek ?? 0)),
    firstOrderExclusions,
  }
}
