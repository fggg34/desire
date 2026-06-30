import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import { STRUCTURED_PAGE_SLUGS } from '@/lib/cms-structured-pages'

function revalidatePages(slug?: string) {
  revalidatePath('/admin/pages')
  revalidatePath('/', 'layout')
  if (slug) revalidatePath(`/${slug}`)
  if (slug && (STRUCTURED_PAGE_SLUGS as readonly string[]).includes(slug)) {
    if (slug === 'blog') revalidatePath('/blog')
    else revalidatePath(`/${slug}`)
  }
}

export async function GET() {
  const rows = await prisma.page.findMany({
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      title: true,
      slug: true,
      metaTitle: true,
      metaDescription: true,
      updatedAt: true,
      createdAt: true,
    },
  })
  return NextResponse.json(rows)
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const title = typeof body.title === 'string' ? body.title.trim() : ''
  if (!title) return jsonError('Title is required')

  const slugInput = typeof body.slug === 'string' ? body.slug.trim() : ''
  const slug = slugify(slugInput || title)
  if (!slug) return jsonError('Slug is required')

  const content =
    typeof body.content === 'string' && body.content.trim() ? body.content.trim() : '<p></p>'

  const metaTitle =
    typeof body.metaTitle === 'string' && body.metaTitle.trim() ? body.metaTitle.trim() : null
  const metaDescription =
    typeof body.metaDescription === 'string' && body.metaDescription.trim()
      ? body.metaDescription.trim()
      : null

  let structuredContent: Prisma.InputJsonValue | undefined
  if (Object.prototype.hasOwnProperty.call(body, 'structuredContent')) {
    const raw = (body as { structuredContent?: unknown }).structuredContent
    if (typeof raw === 'object' && raw !== null) structuredContent = raw as Prisma.InputJsonValue
  }

  try {
    const created = await prisma.page.create({
      data: {
        title,
        slug,
        content,
        metaTitle,
        metaDescription,
        ...(structuredContent !== undefined ? { structuredContent } : {}),
      },
    })
    revalidatePages(created.slug)
    return NextResponse.json({ id: created.id })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('Slug already exists', 409)
    console.error(e)
    return jsonError('Could not create page', 500)
  }
}
