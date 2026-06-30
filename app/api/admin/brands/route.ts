import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import { brandProductCounts } from '@/lib/catalog'

export async function GET() {
  const [brands, counts] = await Promise.all([prisma.brand.findMany({ orderBy: { name: 'asc' } }), brandProductCounts()])
  const list = brands.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    description: b.description ?? undefined,
    image: b.image ?? undefined,
    pageImage: b.pageImage ?? undefined,
    website: b.website ?? undefined,
    productCount: counts.get(b.id) ?? 0,
  }))
  return NextResponse.json(list)
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body?.name || typeof body.name !== 'string') return jsonError('Name is required')
  const slug = typeof body.slug === 'string' && body.slug.trim() ? slugify(body.slug) : slugify(body.name)
  try {
    const brand = await prisma.brand.create({
      data: {
        name: body.name.trim(),
        slug,
        description: body.description?.trim() || null,
        image: body.image?.trim() || null,
        pageImage: body.pageImage?.trim() || null,
        website: body.website?.trim() || null,
      },
    })
    return NextResponse.json({ id: brand.id })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('Slug already exists', 409)
    return jsonError('Could not create brand', 500)
  }
}
