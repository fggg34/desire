import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'

type Ctx = { params: Promise<{ id: string }> }

export async function POST(req: Request, ctx: Ctx) {
  const { id: attributeId } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body?.name || typeof body.name !== 'string') return jsonError('Name is required')
  const slug = typeof body.slug === 'string' && body.slug.trim() ? slugify(body.slug) : slugify(body.name)
  try {
    const term = await prisma.attributeTerm.create({
      data: {
        attributeId,
        name: body.name.trim(),
        slug,
      },
    })
    return NextResponse.json({ id: term.id })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('Term slug already exists for this attribute', 409)
    if (code === 'P2003') return jsonError('Attribute not found', 404)
    return jsonError('Could not create term', 500)
  }
}
