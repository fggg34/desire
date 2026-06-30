import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { BlogDeleteButton } from '@/components/admin/blogs/blog-delete-button'

export const dynamic = 'force-dynamic'

function fmtDate(d: Date | null) {
  return d ? d.toLocaleString() : '-'
}

export default async function AdminBlogsPage() {
  const posts = await prisma.blogPost.findMany({
    orderBy: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }],
    select: {
      id: true,
      title: true,
      slug: true,
      published: true,
      publishedAt: true,
      updatedAt: true,
      metaTitle: true,
      metaDescription: true,
      category: { select: { name: true } },
      tags: { select: { name: true }, orderBy: { name: 'asc' } },
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-light">Blogs</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Publish and manage blog articles with SEO metadata.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/blogs/new">New blog post</Link>
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
            <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>SEO</TableHead>
              <TableHead>Published</TableHead>
              <TableHead className="w-40 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                  No blog posts yet.
                </TableCell>
              </TableRow>
            ) : (
              posts.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.title}</TableCell>
                  <TableCell className="font-mono text-xs">/blog/{p.slug}</TableCell>
                  <TableCell className="max-w-[140px] truncate text-xs text-muted-foreground">
                    {p.category?.name ?? '—'}
                  </TableCell>
                  <TableCell className="max-w-[200px] text-xs text-muted-foreground">
                    {p.tags.length > 0 ? p.tags.map((t) => t.name).join(', ') : '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={p.published ? 'default' : 'secondary'}>
                      {p.published ? 'Published' : 'Draft'}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[320px] text-xs text-muted-foreground">
                    {p.metaTitle || p.metaDescription ? (
                      <>
                        {p.metaTitle || 'No meta title'}
                        <br />
                        {p.metaDescription || 'No meta description'}
                      </>
                    ) : (
                      'Uses title/excerpt fallback'
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {fmtDate(p.publishedAt || p.updatedAt)}
                  </TableCell>
                  <TableCell className="space-x-1 text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/blogs/${p.id}`}>Edit</Link>
                    </Button>
                    <BlogDeleteButton id={p.id} title={p.title} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
