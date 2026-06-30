import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'

type Ctx = { params: Promise<{ termId: string }> }

export async function DELETE(_req: Request, ctx: Ctx) {
  const { termId } = await ctx.params
  try {
    await prisma.attributeTerm.delete({ where: { id: termId } })
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2025') return jsonError('Term not found', 404)
    return jsonError('Could not delete term', 500)
  }
}
