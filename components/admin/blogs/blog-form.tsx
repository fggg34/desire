'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ProductDescriptionEditor } from '@/components/admin/products/product-description-editor'
import { slugify } from '@/lib/slug'

export type BlogFormInitial = {
  id: string
  title: string
  slug: string
  excerpt: string | null
  content: string
  coverImage: string | null
  published: boolean
  metaTitle: string | null
  metaDescription: string | null
  metaImage: string | null
  categoryId?: string | null
  /** Comma-separated display names for tags */
  tagNames?: string
}

export function BlogForm({ post }: { post?: BlogFormInitial }) {
  const router = useRouter()
  const isEditing = Boolean(post)
  const [title, setTitle] = useState(post?.title ?? '')
  const [slug, setSlug] = useState(post?.slug ?? '')
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '')
  const [content, setContent] = useState(post?.content ?? '<p></p>')
  const [coverImage, setCoverImage] = useState(post?.coverImage ?? '')
  const [published, setPublished] = useState(post?.published ?? true)
  const [metaTitle, setMetaTitle] = useState(post?.metaTitle ?? '')
  const [metaDescription, setMetaDescription] = useState(post?.metaDescription ?? '')
  const [metaImage, setMetaImage] = useState(post?.metaImage ?? '')
  const [categoryId, setCategoryId] = useState(post?.categoryId ?? '')
  const [tagNames, setTagNames] = useState(post?.tagNames ?? '')
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string }[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/admin/blog-taxonomy')
      .then((r) => r.json())
      .then((d: { categories?: { id: string; name: string; slug: string }[] }) => {
        if (!cancelled && Array.isArray(d.categories)) setCategories(d.categories)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const suggestedSlug = useMemo(() => slugify(title || 'blog-post'), [title])

  async function uploadImage(onDone: (url: string) => void, file?: File) {
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
    if (!res.ok) return
    const data = (await res.json()) as { url?: string }
    if (data.url) onDone(data.url)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const payload = {
      title: title.trim(),
      slug: slugify(slug.trim() || title.trim()),
      excerpt: excerpt.trim(),
      content,
      coverImage: coverImage.trim(),
      published,
      metaTitle: metaTitle.trim(),
      metaDescription: metaDescription.trim(),
      metaImage: metaImage.trim(),
      categoryId: categoryId.trim() ? categoryId.trim() : null,
      tags: tagNames
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    }
    if (!payload.title) return alert('Title is required')
    if (!payload.slug) return alert('Slug is required')

    setSaving(true)
    const url = isEditing ? `/api/admin/blogs/${post!.id}` : '/api/admin/blogs'
    const method = isEditing ? 'PATCH' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    setSaving(false)
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string }
      alert(err.error || 'Could not save blog post')
      return
    }
    router.push('/admin/blogs')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button type="button" variant="ghost" className="gap-2" asChild>
          <Link href="/admin/blogs">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" asChild>
            <Link href="/admin/blogs">Cancel</Link>
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEditing ? 'Save post' : 'Create post'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Post details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="blog-title">Title</Label>
                <Input id="blog-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="blog-slug">Slug</Label>
                <Input id="blog-slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder={suggestedSlug} />
                <p className="text-xs text-muted-foreground">Public URL: /blog/{slugify(slug || suggestedSlug)}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="blog-excerpt">Excerpt</Label>
                <Textarea id="blog-excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={3} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="blog-category">Category</Label>
                  <div className="flex gap-2">
                    <select
                      id="blog-category"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="flex h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="">No category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="shrink-0"
                      onClick={async () => {
                        const name = typeof window !== 'undefined' ? window.prompt('New category name') : null
                        if (!name?.trim()) return
                        const res = await fetch('/api/admin/blog-taxonomy', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ kind: 'category', name: name.trim() }),
                        })
                        if (!res.ok) {
                          const err = (await res.json().catch(() => ({}))) as { error?: string }
                          alert(err.error || 'Could not create category')
                          return
                        }
                        const row = (await res.json()) as { id: string; name: string; slug: string }
                        setCategories((prev) =>
                          [...prev.filter((x) => x.id !== row.id), row].sort((a, b) =>
                            a.name.localeCompare(b.name)
                          )
                        )
                        setCategoryId(row.id)
                      }}
                    >
                      Add
                    </Button>
                  </div>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="blog-tags">Tags</Label>
                  <Input
                    id="blog-tags"
                    value={tagNames}
                    onChange={(e) => setTagNames(e.target.value)}
                    placeholder="perfume, guides, tips"
                  />
                  <p className="text-xs text-muted-foreground">
                    Comma-separated. New tags are created automatically when you save.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Content</Label>
                <ProductDescriptionEditor id="blog-content" value={content} onChange={setContent} />
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Publishing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="h-4 w-4 rounded border" />
                <span>{published ? 'Published' : 'Draft'}</span>
              </label>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Media</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="blog-cover">Cover image</Label>
                <Input id="blog-cover" value={coverImage} onChange={(e) => setCoverImage(e.target.value)} placeholder="/uploads/... or https://..." />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => document.getElementById('blog-cover-file')?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload
                </Button>
                <input
                  id="blog-cover-file"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void uploadImage(setCoverImage, e.target.files?.[0])}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">SEO</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="blog-meta-title">Meta title</Label>
                <Input id="blog-meta-title" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="blog-meta-description">Meta description</Label>
                <Textarea id="blog-meta-description" value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} rows={4} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="blog-meta-image">Meta image</Label>
                <Input id="blog-meta-image" value={metaImage} onChange={(e) => setMetaImage(e.target.value)} placeholder={coverImage || '/uploads/...'} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  )
}
