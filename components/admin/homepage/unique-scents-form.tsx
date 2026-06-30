'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { HomepageSectionKey, UniqueScentsConfig } from '@/lib/homepage-sections'

type BrandOption = { slug: string; name: string }

type Props = {
  sectionKey: HomepageSectionKey
  sectionTitle?: string
  sectionDescription?: string
  idPrefix?: string
  initialEnabled: boolean
  initialConfig: UniqueScentsConfig
  brands: BrandOption[]
}

export function UniqueScentsForm({
  sectionKey,
  sectionTitle = 'Unique Scents section',
  sectionDescription = 'Image or video banner, copy, and product slider that appears after the category showcase.',
  idPrefix = 'us',
  initialEnabled,
  initialConfig,
  brands,
}: Props) {
  const [enabled, setEnabled] = useState(initialEnabled)
  const [cfg, setCfg] = useState<UniqueScentsConfig>(initialConfig)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const update = <K extends keyof UniqueScentsConfig>(key: K, value: UniqueScentsConfig[K]) =>
    setCfg((prev) => ({ ...prev, [key]: value }))

  const updateSource = <K extends keyof UniqueScentsConfig['source']>(
    key: K,
    value: UniqueScentsConfig['source'][K]
  ) =>
    setCfg((prev) => ({
      ...prev,
      source: { ...prev.source, [key]: value },
    }))

  const uploadMedia = useCallback(
    async (file: File, target: 'image' | 'video') => {
      const isVideo =
        file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name)
      const wantVideo = target === 'video'
      if (isVideo !== wantVideo) {
        setError(
          wantVideo
            ? 'Please choose a video file (MP4, WebM, MOV).'
            : 'Please choose an image file.'
        )
        return
      }
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Upload failed')
        return
      }
      if (!data.url) return
      if (target === 'video') update('videoUrl', data.url)
      else update('image', data.url)
    },
    []
  )

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const res = await fetch(
      `/api/admin/homepage-sections/${sectionKey}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled, data: cfg }),
      }
    )
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      setError(j.error ?? 'Save failed')
      return
    }
    const data = (await res.json()) as {
      enabled: boolean
      data: UniqueScentsConfig
    }
    setEnabled(data.enabled)
    setCfg(data.data)
    setMessage('Saved. Homepage updated.')
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
        <div>
          <CardTitle className="text-base">{sectionTitle}</CardTitle>
          <CardDescription>
            {sectionDescription}
          </CardDescription>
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
              {cfg.mediaType === 'video' && cfg.videoUrl.trim() ? (
                <video
                  className="absolute inset-0 h-full w-full object-cover"
                  src={cfg.videoUrl.trim()}
                  muted
                  loop
                  playsInline
                  autoPlay
                  preload="metadata"
                  poster={cfg.image.trim() || undefined}
                />
              ) : cfg.image ? (
                <Image
                  src={cfg.image}
                  alt={cfg.imageAlt || cfg.title || 'Unique Scents'}
                  fill
                  className="object-cover"
                  sizes="160px"
                  unoptimized={cfg.image.startsWith('http') || cfg.image.startsWith('/uploads')}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center px-2 text-center text-[10px] text-muted-foreground">
                  No media
                </div>
              )}
            </div>
          </div>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor={`${idPrefix}-media-type`}>Banner media</Label>
              <select
                id={`${idPrefix}-media-type`}
                value={cfg.mediaType}
                onChange={(e) =>
                  update('mediaType', e.target.value === 'video' ? 'video' : 'image')
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </div>

            {cfg.mediaType === 'image' ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor={`${idPrefix}-image`}>Image URL</Label>
                  <Input
                    id={`${idPrefix}-image`}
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
                    onClick={() => document.getElementById(`${idPrefix}-image-file`)?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload image
                  </Button>
                  <input
                    id={`${idPrefix}-image-file`}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void uploadMedia(f, 'image')
                      e.target.value = ''
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${idPrefix}-alt`}>Image alt (accessibility)</Label>
                  <Input
                    id={`${idPrefix}-alt`}
                    value={cfg.imageAlt}
                    onChange={(e) => update('imageAlt', e.target.value)}
                    placeholder="Signature fragrance collection"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor={`${idPrefix}-video`}>Video URL</Label>
                  <Input
                    id={`${idPrefix}-video`}
                    value={cfg.videoUrl}
                    onChange={(e) => update('videoUrl', e.target.value)}
                    placeholder="/uploads/... or https://..."
                  />
                  <p className="text-xs text-muted-foreground">
                    Plays as a muted, looping background video on the storefront.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => document.getElementById(`${idPrefix}-video-file`)?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload video
                  </Button>
                  <input
                    id={`${idPrefix}-video-file`}
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void uploadMedia(f, 'video')
                      e.target.value = ''
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${idPrefix}-poster`}>Poster image URL (optional)</Label>
                  <Input
                    id={`${idPrefix}-poster`}
                    value={cfg.image}
                    onChange={(e) => update('image', e.target.value)}
                    placeholder="/uploads/... or https://..."
                  />
                  <p className="text-xs text-muted-foreground">
                    Shown while the video loads and for accessibility.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => document.getElementById(`${idPrefix}-poster-file`)?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload poster
                  </Button>
                  <input
                    id={`${idPrefix}-poster-file`}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void uploadMedia(f, 'image')
                      e.target.value = ''
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${idPrefix}-alt`}>Video alt (accessibility)</Label>
                  <Input
                    id={`${idPrefix}-alt`}
                    value={cfg.imageAlt}
                    onChange={(e) => update('imageAlt', e.target.value)}
                    placeholder="Signature fragrance collection"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-title`}>Title</Label>
            <Input
              id={`${idPrefix}-title`}
              value={cfg.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="Unique Scents"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-cta-label`}>CTA label</Label>
            <Input
              id={`${idPrefix}-cta-label`}
              value={cfg.ctaLabel}
              onChange={(e) => update('ctaLabel', e.target.value)}
              placeholder="Shop Now"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-desc`}>Description</Label>
          <Textarea
            id={`${idPrefix}-desc`}
            value={cfg.description}
            onChange={(e) => update('description', e.target.value)}
            rows={3}
            placeholder="Short paragraph shown under the title."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-cta-href`}>CTA link</Label>
          <Input
            id={`${idPrefix}-cta-href`}
            value={cfg.ctaHref}
            onChange={(e) => update('ctaHref', e.target.value)}
            placeholder="/brand/armani-beauty"
          />
        </div>

        <div className="rounded-md border p-4 space-y-3">
          <div>
            <p className="text-sm font-medium">Products</p>
            <p className="text-xs text-muted-foreground">
              Choose which products populate the slider on the right.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_120px]">
            <div className="space-y-1">
              <Label htmlFor={`${idPrefix}-source-type`} className="text-xs">
                Source
              </Label>
              <select
                id={`${idPrefix}-source-type`}
                value={cfg.source.type}
                onChange={(e) =>
                  updateSource(
                    'type',
                    e.target.value === 'featured' ? 'featured' : 'brand'
                  )
                }
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="brand">By brand</option>
                <option value="featured">Featured products (auto)</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${idPrefix}-source-brand`} className="text-xs">
                Brand
              </Label>
              <select
                id={`${idPrefix}-source-brand`}
                value={cfg.source.brandSlug ?? ''}
                disabled={cfg.source.type !== 'brand'}
                onChange={(e) => updateSource('brandSlug', e.target.value || undefined)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm disabled:opacity-50"
              >
                <option value="">— Select brand —</option>
                {brands.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${idPrefix}-source-limit`} className="text-xs">
                Limit
              </Label>
              <Input
                id={`${idPrefix}-source-limit`}
                type="number"
                min={2}
                max={24}
                value={cfg.source.limit}
                onChange={(e) =>
                  updateSource('limit', Math.max(2, Math.min(24, Number(e.target.value) || 2)))
                }
              />
            </div>
          </div>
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
