import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'

/** Categories + tags for blog post editor dropdowns. */
export async function GET() {
  const [categories, tags] = await Promise.all([
    prisma.blogCategory.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    }),
    prisma.blogTag.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    }),
  ])
  return NextResponse.json({ categories, tags })
}

/** Quick-create a category from admin (name required). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const kind = typeof body.kind === 'string' ? body.kind : ''
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name) return jsonError('Name is required')
  const slug = slugify(typeof body.slug === 'string' && body.slug.trim() ? body.slug.trim() : name)
  if (!slug) return jsonError('Slug is required')

  try {
    if (kind === 'category') {
      const row = await prisma.blogCategory.create({
        data: { name, slug },
        select: { id: true, name: true, slug: true },
      })
      return NextResponse.json(row)
    }
    if (kind === 'tag') {
      const row = await prisma.blogTag.create({
        data: { name, slug },
        select: { id: true, name: true, slug: true },
      })
      return NextResponse.json(row)
    }
    return jsonError('kind must be category or tag', 400)
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('Slug already exists', 409)
    return jsonError('Could not create', 500)
  }
}
