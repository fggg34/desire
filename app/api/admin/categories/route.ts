import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import { categoryProductCounts } from '@/lib/catalog'
import { categoriesWithPathLabels } from '@/lib/category-path'

export async function GET() {
  const [categories, counts] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    categoryProductCounts(),
  ])
  const list = categoriesWithPathLabels(categories, counts)
  return NextResponse.json(list)
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body?.name || typeof body.name !== 'string') return jsonError('Name is required')
  const slug = typeof body.slug === 'string' && body.slug.trim() ? slugify(body.slug) : slugify(body.name)
  const parentId =
    body.parent && typeof body.parent === 'string' && body.parent !== 'none' ? body.parent : null
  try {
    const cat = await prisma.category.create({
      data: {
        name: body.name.trim(),
        slug,
        description: body.description?.trim() || null,
        image: body.image?.trim() || null,
        parentId,
      },
    })
    return NextResponse.json({ id: cat.id })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('Slug already exists', 409)
    return jsonError('Could not create category', 500)
  }
}
