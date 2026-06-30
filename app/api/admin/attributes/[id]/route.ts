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
  if (typeof body.type === 'string') data.type = body.type
  try {
    await prisma.attribute.update({ where: { id }, data })
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2025') return jsonError('Attribute not found', 404)
    if (code === 'P2002') return jsonError('Slug already exists', 409)
    return jsonError('Could not update attribute', 500)
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  try {
    await prisma.attribute.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2025') return jsonError('Attribute not found', 404)
    return jsonError('Could not delete attribute', 500)
  }
}
