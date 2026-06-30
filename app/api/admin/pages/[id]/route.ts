import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import { isReservedCmsPageSlug, STRUCTURED_PAGE_SLUGS } from '@/lib/cms-structured-pages'

type Ctx = { params: Promise<{ id: string }> }

function revalidatePages(oldSlug?: string | null, nextSlug?: string | null) {
  revalidatePath('/admin/pages')
  revalidatePath('/', 'layout')
  if (oldSlug) revalidatePath(`/${oldSlug}`)
  if (nextSlug && nextSlug !== oldSlug) revalidatePath(`/${nextSlug}`)
  for (const s of [oldSlug, nextSlug]) {
    if (s && (STRUCTURED_PAGE_SLUGS as readonly string[]).includes(s)) {
      if (s === 'blog') revalidatePath('/blog')
      else revalidatePath(`/${s}`)
    }
  }
}

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const page = await prisma.page.findUnique({ where: { id } })
  if (!page) return jsonError('Page not found', 404)
  return NextResponse.json(page)
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const existing = await prisma.page.findUnique({ where: { id } })
  if (!existing) return jsonError('Page not found', 404)

  const title =
    typeof body.title === 'string' && body.title.trim() ? body.title.trim() : existing.title

  const slugRaw = typeof body.slug === 'string' ? body.slug.trim() : existing.slug
  const slug = slugify(slugRaw || title)
  if (!slug) return jsonError('Slug is required')

  const content =
    typeof body.content === 'string' && body.content.trim() ? body.content.trim() : existing.content

  const metaTitle =
    typeof body.metaTitle === 'string' ? body.metaTitle.trim() || null : existing.metaTitle
  const metaDescription =
    typeof body.metaDescription === 'string'
      ? body.metaDescription.trim() || null
      : existing.metaDescription

  const data: Prisma.PageUpdateInput = {
    title,
    slug,
    content,
    metaTitle,
    metaDescription,
  }
  if (Object.prototype.hasOwnProperty.call(body, 'structuredContent')) {
    const raw = (body as { structuredContent?: unknown }).structuredContent
    if (typeof raw === 'object' && raw !== null) data.structuredContent = raw as Prisma.InputJsonValue
  }

  try {
    const updated = await prisma.page.update({
      where: { id },
      data,
    })
    revalidatePages(existing.slug, updated.slug)
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('Slug already exists', 409)
    console.error(e)
    return jsonError('Could not update page', 500)
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const existing = await prisma.page.findUnique({ where: { id }, select: { slug: true } })
  if (!existing) return jsonError('Page not found', 404)
  if (isReservedCmsPageSlug(existing.slug)) return jsonError('Reserved page cannot be deleted', 403)

  try {
    await prisma.page.delete({ where: { id } })
    revalidatePages(existing.slug, null)
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error(e)
    return jsonError('Could not delete page', 500)
  }
}
