import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { parseCouponBrandIds } from '@/lib/coupon-brand-rules'

export async function GET() {
  const rows = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json(rows)
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const rawCode = typeof body.code === 'string' ? body.code.trim() : ''
  if (!rawCode) return jsonError('Code is required')
  const code = rawCode.toUpperCase()

  const discountPercent = Math.min(100, Math.max(0, Number(body.discountPercent)))
  if (Number.isNaN(discountPercent)) return jsonError('Valid discount percent is required')

  const exp = body.expiryDate != null ? new Date(String(body.expiryDate)) : null
  if (!exp || Number.isNaN(exp.getTime())) return jsonError('Valid expiry date is required')

  const isActive = body.isActive !== false

  const includedBrandIds = parseCouponBrandIds(body.includedBrandIds)
  const excludedBrandIds = parseCouponBrandIds(body.excludedBrandIds)

  try {
    const c = await prisma.coupon.create({
      data: {
        code,
        discountPercent,
        expiryDate: exp,
        isActive,
        includedBrandIds: includedBrandIds as unknown as Prisma.InputJsonValue,
        excludedBrandIds: excludedBrandIds as unknown as Prisma.InputJsonValue,
      },
    })
    return NextResponse.json(c)
  } catch (e: unknown) {
    const codeErr = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (codeErr === 'P2002') return jsonError('That coupon code already exists', 409)
    console.error(e)
    return jsonError('Could not create coupon', 500)
  }
}
