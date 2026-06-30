import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { parseCouponBrandIds } from '@/lib/coupon-brand-rules'

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const existing = await prisma.coupon.findUnique({ where: { id } })
  if (!existing) return jsonError('Coupon not found', 404)

  const code =
    typeof body.code === 'string' && body.code.trim()
      ? body.code.trim().toUpperCase()
      : existing.code

  const discountPercent =
    body.discountPercent !== undefined && body.discountPercent !== null
      ? Math.min(100, Math.max(0, Number(body.discountPercent)))
      : existing.discountPercent

  let expiryDate = existing.expiryDate
  if (body.expiryDate !== undefined && body.expiryDate !== null) {
    const exp = new Date(String(body.expiryDate))
    if (Number.isNaN(exp.getTime())) return jsonError('Invalid expiry date', 400)
    expiryDate = exp
  }

  const isActive =
    body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive

  const data: Prisma.CouponUpdateInput = { code, discountPercent, expiryDate, isActive }
  if ('includedBrandIds' in body) {
    data.includedBrandIds = parseCouponBrandIds(
      (body as { includedBrandIds?: unknown }).includedBrandIds
    ) as unknown as Prisma.InputJsonValue
  }
  if ('excludedBrandIds' in body) {
    data.excludedBrandIds = parseCouponBrandIds(
      (body as { excludedBrandIds?: unknown }).excludedBrandIds
    ) as unknown as Prisma.InputJsonValue
  }

  try {
    const c = await prisma.coupon.update({
      where: { id },
      data,
    })
    return NextResponse.json(c)
  } catch (e: unknown) {
    const codeErr = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (codeErr === 'P2002') return jsonError('That coupon code already exists', 409)
    console.error(e)
    return jsonError('Could not update coupon', 500)
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  try {
    await prisma.coupon.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const codeErr = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (codeErr === 'P2025') return jsonError('Coupon not found', 404)
    return jsonError('Could not delete coupon', 500)
  }
}
