import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'

type Ctx = { params: Promise<{ id: string }> }

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  if (!id?.trim()) return jsonError('Invalid id', 400)
  try {
    await prisma.productReview.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
    if (code === 'P2025') return jsonError('Review not found', 404)
    console.error('[admin/reviews] DELETE', e)
    return jsonError('Could not delete review', 500)
  }
}
