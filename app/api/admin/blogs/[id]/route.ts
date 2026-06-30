import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import { parseBlogTagNamesFromBody, syncBlogPostTags } from '@/lib/blog-admin-sync'

type Ctx = { params: Promise<{ id: string }> }

function revalidateBlogs(oldSlug?: string | null, nextSlug?: string | null) {
  revalidatePath('/admin/blogs')
  revalidatePath('/blog')
  if (oldSlug) revalidatePath(`/blog/${oldSlug}`)
  if (nextSlug && nextSlug !== oldSlug) revalidatePath(`/blog/${nextSlug}`)
}

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const row = await prisma.blogPost.findUnique({
    where: { id },
    include: {
      category: true,
      tags: { orderBy: { name: 'asc' } },
    },
  })
  if (!row) return jsonError('Blog post not found', 404)
  return NextResponse.json(row)
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const existing = await prisma.blogPost.findUnique({ where: { id } })
  if (!existing) return jsonError('Blog post not found', 404)

  const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : existing.title
  const slugRaw = typeof body.slug === 'string' ? body.slug.trim() : existing.slug
  const slug = slugify(slugRaw || title)
  if (!slug) return jsonError('Slug is required')

  const excerpt = typeof body.excerpt === 'string' ? body.excerpt.trim() || null : existing.excerpt
  const content =
    typeof body.content === 'string' && body.content.trim() ? body.content.trim() : existing.content
  const coverImage =
    typeof body.coverImage === 'string' ? body.coverImage.trim() || null : existing.coverImage
  const published = typeof body.published === 'boolean' ? body.published : existing.published
  const metaTitle =
    typeof body.metaTitle === 'string' ? body.metaTitle.trim() || null : existing.metaTitle
  const metaDescription =
    typeof body.metaDescription === 'string'
      ? body.metaDescription.trim() || null
      : existing.metaDescription
  const metaImage =
    typeof body.metaImage === 'string' ? body.metaImage.trim() || null : existing.metaImage

  const categoryId =
    body.categoryId === undefined
      ? existing.categoryId
      : body.categoryId === null || body.categoryId === ''
        ? null
        : typeof body.categoryId === 'string' && body.categoryId.trim()
          ? body.categoryId.trim()
          : null

  const tagPatch = parseBlogTagNamesFromBody(body as Record<string, unknown>)

  try {
    const updated = await prisma.blogPost.update({
      where: { id },
      data: {
        title,
        slug,
        excerpt,
        content,
        coverImage,
        published,
        publishedAt: published ? existing.publishedAt ?? new Date() : null,
        metaTitle,
        metaDescription,
        metaImage,
        categoryId,
      },
    })
    if (tagPatch !== undefined) {
      await syncBlogPostTags(id, tagPatch)
    }
    revalidateBlogs(existing.slug, updated.slug)
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('Slug already exists', 409)
    return jsonError('Could not update blog post', 500)
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const existing = await prisma.blogPost.findUnique({ where: { id }, select: { slug: true } })
  if (!existing) return jsonError('Blog post not found', 404)
  await prisma.blogPost.delete({ where: { id } })
  revalidateBlogs(existing.slug, null)
  return NextResponse.json({ ok: true })
}
