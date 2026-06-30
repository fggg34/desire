import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { fulfillGiftCardsForOrder } from '@/lib/gift-card-fulfillment'
import { creditCashbackIfOrderCompleted } from '@/lib/cashback'
import { sendCustomerOrderCancelledEmail } from '@/lib/mail'

type Ctx = { params: Promise<{ id: string }> }

const ALLOWED = new Set([
  'pending',
  'paid',
  'processing',
  'on-hold',
  'completed',
  'delivered',
  'cancelled',
])

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const status =
    typeof body.status === 'string' && ALLOWED.has(body.status) ? body.status : null
  if (!status) return jsonError('Invalid status', 400)

  const trackingNumber =
    body.trackingNumber !== undefined
      ? typeof body.trackingNumber === 'string'
        ? body.trackingNumber.trim() || null
        : null
      : undefined
  const notes =
    body.notes !== undefined
      ? typeof body.notes === 'string'
        ? body.notes.trim() || null
        : null
      : undefined

  try {
    const existing = await prisma.order.findUnique({
      where: { id },
      select: { status: true },
    })
    if (!existing) return jsonError('Order not found', 404)

    await prisma.order.update({
      where: { id },
      data: {
        status,
        ...(trackingNumber !== undefined ? { trackingNumber } : {}),
        ...(notes !== undefined ? { notes } : {}),
      },
    })
    if (status === 'pending' || status === 'paid' || status === 'completed') {
      try {
        await fulfillGiftCardsForOrder(id)
      } catch (e) {
        console.error('[orders PATCH] gift card fulfillment', e)
      }
    }
    if (status === 'cancelled' && existing.status !== 'cancelled') {
      try {
        const orderForEmail = await prisma.order.findUnique({
          where: { id },
          include: { items: true },
        })
        if (orderForEmail) {
          void sendCustomerOrderCancelledEmail(orderForEmail).then((r) => {
            if (!r.ok) console.error('[orders PATCH] cancellation email:', r.error)
          })
        }
      } catch (e) {
        console.error('[orders PATCH] cancellation email', e)
      }
    }
    if (status === 'completed' || status === 'delivered') {
      try {
        await creditCashbackIfOrderCompleted(id)
        revalidatePath('/account/cashback')
      } catch (e) {
        console.error('[orders PATCH] cashback credit', e)
      }
    }
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2025') return jsonError('Order not found', 404)
    console.error(e)
    return jsonError('Could not update order', 500)
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  try {
    await prisma.order.delete({ where: { id } })
    revalidatePath('/admin/orders')
    revalidatePath(`/admin/orders/${id}`)
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2025') return jsonError('Order not found', 404)
    console.error(e)
    return jsonError('Could not delete order', 500)
  }
}
