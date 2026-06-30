'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { HomepageSeoConfig } from '@/lib/homepage-sections'

type Props = {
  initialEnabled: boolean
  initialConfig: HomepageSeoConfig
}

export function HomepageSeoForm({ initialEnabled, initialConfig }: Props) {
  const [enabled, setEnabled] = useState(initialEnabled)
  const [cfg, setCfg] = useState<HomepageSeoConfig>(initialConfig)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const update = <K extends keyof HomepageSeoConfig>(key: K, value: HomepageSeoConfig[K]) =>
    setCfg((prev) => ({ ...prev, [key]: value }))

  const uploadImage = useCallback(async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
    if (!res.ok) return
    const data = (await res.json()) as { url?: string }
    if (data.url) update('image', data.url)
  }, [])

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const res = await fetch('/api/admin/homepage-sections/homepage-seo', {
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
      data: HomepageSeoConfig
    }
    setEnabled(data.enabled)
    setCfg(data.data)
    setMessage('Saved. Homepage SEO updated.')
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
        <div>
          <CardTitle className="text-base">Homepage SEO</CardTitle>
          <CardDescription>
            Set the metadata used for the homepage title, description and social preview image.
          </CardDescription>
        </div>
        <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4 w-4 rounded border"
          />
          <span className="font-medium">{enabled ? 'Enabled' : 'Fallback defaults'}</span>
        </label>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="homepage-seo-title">Meta title</Label>
          <Input
            id="homepage-seo-title"
            value={cfg.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="Homepage SEO title"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="homepage-seo-description">Meta description</Label>
          <Textarea
            id="homepage-seo-description"
            value={cfg.description}
            onChange={(e) => update('description', e.target.value)}
            rows={3}
            placeholder="Short homepage SEO description"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <div className="space-y-2">
            <Label>Image preview</Label>
            <div className="relative aspect-[1.91/1] w-full overflow-hidden rounded-md border bg-muted">
              {cfg.image ? (
                <Image
                  src={cfg.image}
                  alt="Homepage SEO image"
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
              <Label htmlFor="homepage-seo-image">Image URL</Label>
              <Input
                id="homepage-seo-image"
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
                onClick={() => document.getElementById('homepage-seo-file')?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload
              </Button>
              <input
                id="homepage-seo-file"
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
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save SEO'}
          </Button>
          {message && <span className="text-sm text-green-600">{message}</span>}
          {error && <span className="text-sm text-destructive">{error}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
