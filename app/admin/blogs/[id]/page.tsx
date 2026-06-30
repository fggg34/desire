import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { BlogForm, type BlogFormInitial } from '@/components/admin/blogs/blog-form'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

export default async function EditAdminBlogPage({ params }: Props) {
  const { id } = await params
  const post = await prisma.blogPost.findUnique({
    where: { id },
    include: {
      category: true,
      tags: { orderBy: { name: 'asc' } },
    },
  })
  if (!post) notFound()

  const initial: BlogFormInitial = {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content: post.content,
    coverImage: post.coverImage,
    published: post.published,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    metaImage: post.metaImage,
    categoryId: post.categoryId,
    tagNames: post.tags.map((t) => t.name).join(', '),
  }

  return <BlogForm post={initial} />
}
