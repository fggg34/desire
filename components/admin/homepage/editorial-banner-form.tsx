'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { EditorialBannerConfig, HomepageSectionKey } from '@/lib/homepage-sections'

type Props = {
  sectionKey: HomepageSectionKey
  sectionTitle: string
  sectionDescription: string
  initialEnabled: boolean
  initialConfig: EditorialBannerConfig
}

export function EditorialBannerForm({
  sectionKey,
  sectionTitle,
  sectionDescription,
  initialEnabled,
  initialConfig,
}: Props) {
  const [enabled, setEnabled] = useState(initialEnabled)
  const [cfg, setCfg] = useState<EditorialBannerConfig>(initialConfig)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const update = <K extends keyof EditorialBannerConfig>(key: K, value: EditorialBannerConfig[K]) =>
    setCfg((prev) => ({ ...prev, [key]: value }))

  const uploadImage = useCallback(async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
    if (!res.ok) return
    const data = (await res.json()) as { url?: string }
    if (data.url) update('image', data.url)
  }, [])

  const uploadMobileImage = useCallback(async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
    if (!res.ok) return
    const data = (await res.json()) as { url?: string }
    if (data.url) update('mobileImage', data.url)
  }, [])

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const res = await fetch(`/api/admin/homepage-sections/${sectionKey}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled, data: cfg }),
    })
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      setError(j.error ?? 'Save failed')
      return
    }
    const data = (await res.json()) as {
      enabled: boolean
      data: EditorialBannerConfig
    }
    setEnabled(data.enabled)
    setCfg(data.data)
    setMessage('Saved. Homepage updated.')
  }

  const fileInputId = `file-${sectionKey}`
  const mobileFileInputId = `file-mobile-${sectionKey}`
  const mobilePreviewSrc = cfg.mobileImage || cfg.image

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
        <div>
          <CardTitle className="text-base">{sectionTitle}</CardTitle>
          <CardDescription>{sectionDescription}</CardDescription>
        </div>
        <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4 w-4 rounded border"
          />
          <span className="font-medium">{enabled ? 'Visible' : 'Hidden'}</span>
        </label>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <div className="space-y-2">
            <Label>Preview</Label>
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border bg-muted">
              {cfg.image ? (
                <Image
                  src={cfg.image}
                  alt={cfg.imageAlt || cfg.title || 'Banner'}
                  fill
                  className="object-cover"
                  sizes="160px"
                  unoptimized={cfg.image.startsWith('http') || cfg.image.startsWith('/uploads')}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center px-2 text-center text-[10px] text-muted-foreground">
                  No image
                </div>
              )}
            </div>
          </div>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor={`img-${sectionKey}`}>Image URL</Label>
              <Input
                id={`img-${sectionKey}`}
                value={cfg.image}
                onChange={(e) => update('image', e.target.value)}
                placeholder="/uploads/... or https://..."
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="gap-1.5"
                onClick={() => document.getElementById(fileInputId)?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload
              </Button>
              <input
                id={fileInputId}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void uploadImage(f)
                  e.target.value = ''
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`alt-${sectionKey}`}>Image alt (accessibility)</Label>
              <Input
                id={`alt-${sectionKey}`}
                value={cfg.imageAlt}
                onChange={(e) => update('imageAlt', e.target.value)}
                placeholder={cfg.title || 'Banner image description'}
              />
            </div>
          </div>
        </div>

        <div className="border-t pt-5">
          <p className="mb-3 text-sm font-medium">Mobile banner (below md)</p>
          <p className="mb-4 text-xs text-muted-foreground">
            Optional. If empty, the desktop image is used on small screens.
          </p>
          <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
            <div className="space-y-2">
              <Label>Mobile preview</Label>
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border bg-muted">
                {mobilePreviewSrc ? (
                  <Image
                    src={mobilePreviewSrc}
                    alt={
                      cfg.mobileImageAlt ||
                      cfg.imageAlt ||
                      cfg.title ||
                      'Mobile banner'
                    }
                    fill
                    className="object-cover"
                    sizes="160px"
                    unoptimized={
                      mobilePreviewSrc.startsWith('http') ||
                      mobilePreviewSrc.startsWith('/uploads')
                    }
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center px-2 text-center text-[10px] text-muted-foreground">
                    No image
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor={`img-mobile-${sectionKey}`}>Mobile image URL</Label>
                <Input
                  id={`img-mobile-${sectionKey}`}
                  value={cfg.mobileImage}
                  onChange={(e) => update('mobileImage', e.target.value)}
                  placeholder="Leave empty to reuse desktop image"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => document.getElementById(mobileFileInputId)?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload mobile
                </Button>
                <input
                  id={mobileFileInputId}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void uploadMobileImage(f)
                    e.target.value = ''
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`alt-mobile-${sectionKey}`}>Mobile image alt</Label>
                <Input
                  id={`alt-mobile-${sectionKey}`}
                  value={cfg.mobileImageAlt}
                  onChange={(e) => update('mobileImageAlt', e.target.value)}
                  placeholder="Defaults to desktop alt if empty"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`title-${sectionKey}`}>Title</Label>
            <Input
              id={`title-${sectionKey}`}
              value={cfg.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="Fragrances For Her"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`cta-label-${sectionKey}`}>Button text</Label>
            <Input
              id={`cta-label-${sectionKey}`}
              value={cfg.ctaLabel}
              onChange={(e) => update('ctaLabel', e.target.value)}
              placeholder="Shop Now"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`desc-${sectionKey}`}>Subtitle / description</Label>
          <Textarea
            id={`desc-${sectionKey}`}
            value={cfg.description}
            onChange={(e) => update('description', e.target.value)}
            rows={3}
            placeholder="Short paragraph shown under the title."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`cta-href-${sectionKey}`}>Button link</Label>
          <Input
            id={`cta-href-${sectionKey}`}
            value={cfg.ctaHref}
            onChange={(e) => update('ctaHref', e.target.value)}
            placeholder="/category/women"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save section'}
          </Button>
          {message && <span className="text-sm text-green-600">{message}</span>}
          {error && <span className="text-sm text-destructive">{error}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
