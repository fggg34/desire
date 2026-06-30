import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { sendCustomerOrderConfirmationEmail } from '@/lib/mail'

type Ctx = { params: Promise<{ id: string }> }

export async function POST(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  })
  if (!order) return jsonError('Order not found', 404)

  const result = await sendCustomerOrderConfirmationEmail(order)
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 })
  }

  return NextResponse.json({ ok: true })
}
