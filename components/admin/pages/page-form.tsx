'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { StructuredPageFormFields } from '@/components/admin/pages/structured-page-form-fields'
import {
  isStructuredPageSlug,
  mergeAboutStructured,
  mergeBlogJournalStructured,
  mergeContactStructured,
  mergeFaqStructured,
  mergePaymentStructured,
  mergeShippingStructured,
  mergeStoresStructured,
  type StructuredPageSlug,
} from '@/lib/cms-structured-pages'
import { slugify } from '@/lib/slug'

export type PageFormInitial = {
  id: string
  title: string
  slug: string
  metaTitle: string | null
  metaDescription: string | null
  content?: string | null
  structuredContent?: unknown | null
}

function mergeInitialStructured(slug: string, raw: unknown | null | undefined): Record<string, unknown> {
  if (slug === 'shipping') return mergeShippingStructured(raw) as unknown as Record<string, unknown>
  if (slug === 'payment') return mergePaymentStructured(raw) as unknown as Record<string, unknown>
  if (slug === 'faq') return mergeFaqStructured(raw) as unknown as Record<string, unknown>
  if (slug === 'stores') return mergeStoresStructured(raw) as unknown as Record<string, unknown>
  if (slug === 'blog') return mergeBlogJournalStructured(raw) as unknown as Record<string, unknown>
  if (slug === 'contact') return mergeContactStructured(raw) as unknown as Record<string, unknown>
  if (slug === 'about') return mergeAboutStructured(raw) as unknown as Record<string, unknown>
  return {}
}

export function CmsPageForm({ page }: { page?: PageFormInitial }) {
  const router = useRouter()
  const isEditing = Boolean(page)

  const [title, setTitle] = useState(page?.title ?? '')
  const [slug, setSlug] = useState(page?.slug ?? '')
  const [metaTitle, setMetaTitle] = useState(page?.metaTitle ?? '')
  const [metaDescription, setMetaDescription] = useState(page?.metaDescription ?? '')
  const [content, setContent] = useState(page?.content?.trim() ? page.content : '<p></p>')

  const structuredSlug = isStructuredPageSlug(slug) ? (slug as StructuredPageSlug) : null
  const [structured, setStructured] = useState<Record<string, unknown>>(() => {
    const initialSlug = page?.slug
    if (initialSlug && isStructuredPageSlug(initialSlug)) {
      return mergeInitialStructured(initialSlug, page?.structuredContent ?? undefined)
    }
    return {}
  })

  useEffect(() => {
    if (!structuredSlug) return
    setStructured(mergeInitialStructured(structuredSlug, page?.structuredContent ?? undefined))
  }, [structuredSlug, page?.id, page?.structuredContent])

  const suggestedSlug = useMemo(() => slugify(title || 'page'), [title])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const nextSlug = slugify((slug || suggestedSlug).trim() || title.trim())
    if (!title.trim()) {
      alert('Title is required')
      return
    }
    if (!nextSlug) {
      alert('Slug is required')
      return
    }

    const payload: Record<string, unknown> = {
      title: title.trim(),
      slug: nextSlug,
      metaTitle: metaTitle.trim(),
      metaDescription: metaDescription.trim(),
    }

    if (structuredSlug) {
      payload.content = '<p></p>'
      payload.structuredContent = structured
    } else {
      payload.content = content.trim() ? content.trim() : '<p></p>'
    }

    const url = isEditing ? `/api/admin/pages/${page!.id}` : '/api/admin/pages'
    const method = isEditing ? 'PATCH' : 'POST'

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string }
      alert(err.error || 'Could not save page')
      return
    }

    router.push('/admin/pages')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button type="button" variant="ghost" className="gap-2" asChild>
          <Link href="/admin/pages">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" asChild>
            <Link href="/admin/pages">Cancel</Link>
          </Button>
          <Button type="submit">{isEditing ? 'Save page' : 'Create page'}</Button>
        </div>
      </div>

      {structuredSlug ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          This page uses a fixed storefront template at{' '}
          <strong>/{structuredSlug === 'blog' ? 'blog' : structuredSlug}</strong>. Slug is locked; edit the fields
          below to change public copy.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Page details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="page-title">Title</Label>
                <Input
                  id="page-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Contact"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="page-slug">Slug</Label>
                <Input
                  id="page-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder={suggestedSlug}
                  required
                  disabled={Boolean(structuredSlug)}
                  readOnly={Boolean(structuredSlug)}
                  className={structuredSlug ? 'bg-muted' : undefined}
                />
                <p className="text-xs text-muted-foreground">
                  Public URL: /{slugify(slug || suggestedSlug)}
                </p>
              </div>
            </CardContent>
          </Card>

          {structuredSlug ? (
            <StructuredPageFormFields slug={structuredSlug} value={structured} onChange={setStructured} />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Body (HTML)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="page-content">Content</Label>
                  <Textarea
                    id="page-content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={18}
                    className="font-mono text-sm"
                    placeholder="<p>...</p>"
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">SEO</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="meta-title">Meta title</Label>
                <Input
                  id="meta-title"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Fallback is page title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="meta-description">Meta description</Label>
                <Textarea
                  id="meta-description"
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  rows={5}
                  placeholder="Short SEO summary"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  )
}
