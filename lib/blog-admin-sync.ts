import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'

export function parseBlogTagNamesFromBody(body: Record<string, unknown>): string[] | undefined {
  if (Array.isArray(body.tags)) {
    return (body.tags as unknown[])
      .filter((t): t is string => typeof t === 'string')
      .flatMap((t) => t.split(/[,;]+/))
      .map((s) => s.trim())
      .filter(Boolean)
  }
  if (typeof body.tags === 'string') {
    return body.tags
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
  }
  return undefined
}

/** Upsert tags by slug from display names and attach exclusively to the post. */
export async function syncBlogPostTags(postId: string, rawNames: string[]) {
  const names = [...new Set(rawNames.map((t) => t.trim()).filter(Boolean))]
  const tagIds: string[] = []
  for (const name of names) {
    const slug = slugify(name)
    if (!slug) continue
    const tag = await prisma.blogTag.upsert({
      where: { slug },
      create: { name, slug },
      update: { name },
    })
    tagIds.push(tag.id)
  }
  await prisma.blogPost.update({
    where: { id: postId },
    data: {
      tags: { set: tagIds.map((id) => ({ id })) },
    },
  })
}
