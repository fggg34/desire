import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import { attributeToAdmin } from '@/lib/catalog'

export async function GET() {
  const attrs = await prisma.attribute.findMany({
    orderBy: { name: 'asc' },
    include: { terms: { orderBy: { name: 'asc' } } },
  })
  return NextResponse.json(attrs.map(attributeToAdmin))
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body?.name || typeof body.name !== 'string') return jsonError('Name is required')
  const slug = typeof body.slug === 'string' && body.slug.trim() ? slugify(body.slug) : slugify(body.name)
  const type = typeof body.type === 'string' ? body.type : 'select'
  try {
    const attr = await prisma.attribute.create({
      data: {
        name: body.name.trim(),
        slug,
        type,
      },
    })
    return NextResponse.json({ id: attr.id })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('Slug already exists', 409)
    return jsonError('Could not create attribute', 500)
  }
}
