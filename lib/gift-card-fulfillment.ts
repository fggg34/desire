import crypto from 'crypto'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { sendGiftCardEmail, type GiftCardEmailRecipient } from '@/lib/mail'

type AddressLike = Record<string, unknown> | null | undefined

function readString(source: AddressLike, key: string): string {
  if (!source) return ''
  const value = source[key]
  return typeof value === 'string' ? value.trim() : ''
}

function resolveBillingEmail(order: {
  billingAddress: unknown
  shippingAddress: unknown
  user: { email: string | null } | null
}): string {
  const bill = order.billingAddress as AddressLike
  const ship = order.shippingAddress as AddressLike
  const fromBill = readString(bill, 'email')
  const fromShip = readString(ship, 'email')
  return (fromBill || fromShip || order.user?.email || '').trim()
}

function resolveBuyerName(order: {
  billingAddress: unknown
  shippingAddress: unknown
  user: { name: string | null } | null
}): string {
  const bill = order.billingAddress as AddressLike
  const ship = order.shippingAddress as AddressLike
  return (
    readString(bill, 'fullName') ||
    readString(ship, 'fullName') ||
    order.user?.name ||
    ''
  ).trim()
}

type ItemGiftRecipient = {
  firstName: string
  lastName: string
  email?: string
  phone?: string
  message?: string
}

function parseItemRecipient(value: unknown): ItemGiftRecipient | null {
  if (!value || typeof value !== 'object') return null
  const r = value as Record<string, unknown>
  const firstName = typeof r.firstName === 'string' ? r.firstName.trim() : ''
  const lastName = typeof r.lastName === 'string' ? r.lastName.trim() : ''
  const email = typeof r.email === 'string' ? r.email.trim() : ''
  const phone = typeof r.phone === 'string' ? r.phone.trim() : ''
  const message =
    typeof r.message === 'string' && r.message.trim() ? r.message.trim() : undefined
  if (!firstName || !lastName) return null
  /** Legacy rows: email only. Current rows: phone (+ optional email). */
  if (!phone && !email) return null
  return {
    firstName,
    lastName,
    email: email || undefined,
    phone: phone || undefined,
    message,
  }
}

async function generateUniqueGiftCode(tx: Prisma.TransactionClient): Promise<string> {
  for (let i = 0; i < 16; i++) {
    const code = `DESIRE-${crypto.randomBytes(5).toString('hex').toUpperCase()}`
    const exists = await tx.giftCard.findUnique({ where: { code } })
    if (!exists) return code
  }
  throw new Error('Could not allocate a unique gift card code')
}

/**
 * When an order moves to a confirmed/paid/completed state, creates gift card rows for each
 * gift-card product unit, activates them, and emails codes once (tracked via `emailSentAt`).
 * Emails are sent per OrderItem to the recipient the buyer entered on the product page
 * (falls back to the billing/shipping/account email if no recipient was collected).
 */
export async function fulfillGiftCardsForOrder(orderId: string): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      user: { select: { email: true, name: true } },
    },
  })
  if (!order) return
  const st = order.status.toLowerCase()
  if (st !== 'pending' && st !== 'paid' && st !== 'completed') return

  const giftProducts = await prisma.product.findMany({
    where: { id: { in: [...new Set(order.items.map((i) => i.productId))] }, isGiftCard: true },
    select: { id: true },
  })
  const giftProductIds = new Set(giftProducts.map((p) => p.id))
  if (giftProductIds.size === 0) return

  await prisma.$transaction(async (tx) => {
    for (const item of order.items) {
      if (!giftProductIds.has(item.productId)) continue
      for (let u = 0; u < item.quantity; u++) {
        const existing = await tx.giftCard.findUnique({
          where: {
            orderItemId_unitIndex: { orderItemId: item.id, unitIndex: u },
          },
        })
        if (existing) {
          if (!existing.isActivated) {
            await tx.giftCard.update({
              where: { id: existing.id },
              data: { isActivated: true },
            })
          }
          continue
        }
        const code = await generateUniqueGiftCode(tx)
        await tx.giftCard.create({
          data: {
            code,
            orderId: order.id,
            orderItemId: item.id,
            productId: item.productId,
            unitIndex: u,
            amount: item.unitPrice,
            isActivated: true,
          },
        })
      }
    }
  })

  const pending = await prisma.giftCard.findMany({
    where: { orderId, emailSentAt: null },
    include: {
      orderItem: {
        select: { id: true, productName: true, giftRecipient: true },
      },
    },
    orderBy: [{ orderItemId: 'asc' }, { unitIndex: 'asc' }],
  })
  if (pending.length === 0) return

  const fallbackEmail = resolveBillingEmail(order)
  const fromName = resolveBuyerName(order)

  // Group pending gift cards by their OrderItem so each recipient gets one email
  // containing only the code(s) for the gift they were offered.
  const groups = new Map<
    string,
    {
      productName: string
      recipient: ItemGiftRecipient | null
      cards: typeof pending
    }
  >()

  for (const card of pending) {
    const key = card.orderItemId
    if (!groups.has(key)) {
      groups.set(key, {
        productName: card.orderItem.productName,
        recipient: parseItemRecipient(card.orderItem.giftRecipient),
        cards: [],
      })
    }
    groups.get(key)!.cards.push(card)
  }

  for (const group of groups.values()) {
    const to = group.recipient?.email?.trim() || fallbackEmail
    if (!to) {
      console.warn(
        '[gift-card] No recipient/billing email for order',
        order.orderNumber,
        'item',
        group.productName,
        group.recipient?.phone ? `(recipient phone: ${group.recipient.phone})` : ''
      )
      continue
    }

    const emailRecipient: GiftCardEmailRecipient | null = group.recipient
      ? {
          firstName: group.recipient.firstName,
          lastName: group.recipient.lastName,
          message: group.recipient.message ?? null,
          fromName: fromName || null,
        }
      : null

    const result = await sendGiftCardEmail(to, {
      orderNumber: order.orderNumber,
      lines: group.cards.map((c) => ({
        code: c.code,
        amount: c.amount,
        productName: group.productName,
      })),
      recipient: emailRecipient,
    })

    if (result.ok) {
      await prisma.giftCard.updateMany({
        where: { id: { in: group.cards.map((c) => c.id) } },
        data: { emailSentAt: new Date() },
      })
    } else {
      console.error('[gift-card] Email not sent:', result.error)
    }
  }
}

/** Admin resend: sends one card again and refreshes `emailSentAt`. */
export async function resendGiftCardEmail(giftCardId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const card = await prisma.giftCard.findUnique({
    where: { id: giftCardId },
    include: {
      order: {
        include: { user: { select: { email: true, name: true } } },
      },
      orderItem: { select: { productName: true, giftRecipient: true } },
    },
  })
  if (!card) return { ok: false, error: 'Gift card not found' }

  const recipient = parseItemRecipient(card.orderItem.giftRecipient)
  const fallbackEmail = resolveBillingEmail(card.order)
  const to = recipient?.email?.trim() || fallbackEmail
  if (!to) return { ok: false, error: 'No email on this order (recipient, billing, shipping, or account).' }

  const emailRecipient: GiftCardEmailRecipient | null = recipient
    ? {
        firstName: recipient.firstName,
        lastName: recipient.lastName,
        message: recipient.message ?? null,
        fromName: resolveBuyerName(card.order) || null,
      }
    : null

  const result = await sendGiftCardEmail(to, {
    orderNumber: card.order.orderNumber,
    lines: [
      {
        code: card.code,
        amount: card.amount,
        productName: card.orderItem.productName,
      },
    ],
    recipient: emailRecipient,
  })

  if (!result.ok) return { ok: false, error: result.error }

  await prisma.giftCard.update({
    where: { id: giftCardId },
    data: { emailSentAt: new Date() },
  })
  return { ok: true }
}
