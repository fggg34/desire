import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')
  const data: Record<string, unknown> = {}
  if (typeof body.name === 'string') data.name = body.name.trim()
  if (typeof body.slug === 'string' && body.slug.trim()) data.slug = slugify(body.slug)
  if (body.description !== undefined) data.description = body.description ? String(body.description).trim() : null
  if (body.image !== undefined) data.image = body.image ? String(body.image).trim() : null
  if (body.pageImage !== undefined) data.pageImage = body.pageImage ? String(body.pageImage).trim() : null
  if (body.website !== undefined) data.website = body.website ? String(body.website).trim() : null
  try {
    await prisma.brand.update({ where: { id }, data })
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2025') return jsonError('Brand not found', 404)
    if (code === 'P2002') return jsonError('Slug already exists', 409)
    return jsonError('Could not update brand', 500)
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  try {
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.updateMany({
        where: { brandId: id },
        data: { brandId: null },
      })
      await tx.brand.delete({ where: { id } })
      return updated.count
    })
    return NextResponse.json({ ok: true, unassignedProducts: result })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2025') return jsonError('Brand not found', 404)
    return jsonError('Could not delete brand', 500)
  }
}
