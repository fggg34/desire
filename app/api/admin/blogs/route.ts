import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import { parseBlogTagNamesFromBody, syncBlogPostTags } from '@/lib/blog-admin-sync'

function revalidateBlogs(slug?: string) {
  revalidatePath('/admin/blogs')
  revalidatePath('/blog')
  if (slug) revalidatePath(`/blog/${slug}`)
}

export async function GET() {
  const rows = await prisma.blogPost.findMany({
    orderBy: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }],
    include: {
      category: { select: { id: true, name: true, slug: true } },
      tags: { select: { id: true, name: true, slug: true } },
    },
  })
  return NextResponse.json(rows)
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const title = typeof body.title === 'string' ? body.title.trim() : ''
  if (!title) return jsonError('Title is required')

  const slugRaw = typeof body.slug === 'string' ? body.slug.trim() : ''
  const slug = slugify(slugRaw || title)
  if (!slug) return jsonError('Slug is required')

  const excerpt = typeof body.excerpt === 'string' ? body.excerpt.trim() || null : null
  const content = typeof body.content === 'string' && body.content.trim() ? body.content.trim() : '<p></p>'
  const coverImage = typeof body.coverImage === 'string' ? body.coverImage.trim() || null : null
  const published = typeof body.published === 'boolean' ? body.published : true
  const metaTitle = typeof body.metaTitle === 'string' ? body.metaTitle.trim() || null : null
  const metaDescription =
    typeof body.metaDescription === 'string' ? body.metaDescription.trim() || null : null
  const metaImage = typeof body.metaImage === 'string' ? body.metaImage.trim() || null : null

  const categoryId =
    body.categoryId === null || body.categoryId === ''
      ? null
      : typeof body.categoryId === 'string' && body.categoryId.trim()
        ? body.categoryId.trim()
        : null

  const parsedTags = parseBlogTagNamesFromBody(body as Record<string, unknown>)
  const tagNames = parsedTags ?? []

  try {
    const created = await prisma.blogPost.create({
      data: {
        title,
        slug,
        excerpt,
        content,
        coverImage,
        published,
        publishedAt: published ? new Date() : null,
        metaTitle,
        metaDescription,
        metaImage,
        categoryId,
      },
    })
    await syncBlogPostTags(created.id, tagNames)
    revalidateBlogs(created.slug)
    return NextResponse.json({ id: created.id })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('Slug already exists', 409)
    return jsonError('Could not create blog post', 500)
  }
}
