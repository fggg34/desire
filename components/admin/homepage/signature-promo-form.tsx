'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  HOMEPAGE_SECTION_KEYS,
  type SignaturePromoConfig,
  type SignaturePromoItem,
} from '@/lib/homepage-sections'

type FormItem = SignaturePromoItem & { key: string }

type Props = {
  initialEnabled: boolean
  initialConfig: SignaturePromoConfig
}

function toFormItems(items: SignaturePromoItem[]): FormItem[] {
  return items.map((it, i) => ({ ...it, key: `item-${i}-${crypto.randomUUID()}` }))
}

function newItem(): FormItem {
  return {
    key: `new-${crypto.randomUUID()}`,
    image: '',
    imageAlt: '',
    mobileImage: '',
    mobileImageAlt: '',
    title: '',
    ctaLabel: 'Shop now',
    ctaHref: '/shop',
  }
}

export function SignaturePromoForm({ initialEnabled, initialConfig }: Props) {
  const [enabled, setEnabled] = useState(initialEnabled)
  const [items, setItems] = useState<FormItem[]>(() => toFormItems(initialConfig.items))
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const update = (key: string, patch: Partial<FormItem>) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)))
  }

  const move = (index: number, dir: -1 | 1) => {
    const next = index + dir
    if (next < 0 || next >= items.length) return
    setItems((prev) => {
      const copy = [...prev]
      const tmp = copy[index]!
      copy[index] = copy[next]!
      copy[next] = tmp
      return copy
    })
  }

  const remove = (key: string) => {
    setItems((prev) => prev.filter((it) => it.key !== key))
  }

  const uploadImage = useCallback(async (file: File, key: string) => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
    if (!res.ok) return
    const data = (await res.json()) as { url?: string }
    if (data.url) update(key, { image: data.url })
  }, [])

  const uploadMobileImage = useCallback(async (file: File, key: string) => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
    if (!res.ok) return
    const data = (await res.json()) as { url?: string }
    if (data.url) update(key, { mobileImage: data.url })
  }, [])

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const payload = {
      enabled,
      data: {
        items: items.map(({ key: _k, ...rest }) => rest),
      },
    }
    const res = await fetch(
      `/api/admin/homepage-sections/${HOMEPAGE_SECTION_KEYS.signaturePromotions}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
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
      data: SignaturePromoConfig
    }
    setEnabled(data.enabled)
    setItems(toFormItems(data.data.items))
    setMessage('Saved. Homepage updated.')
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
        <div>
          <CardTitle className="text-base">Signature promotions</CardTitle>
          <CardDescription>
            Repeatable promo columns displayed side-by-side between the fragrance banners.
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
      <CardContent className="space-y-4">
        {items.length === 0 && (
          <div className="rounded-md border border-dashed py-8 text-center text-sm text-muted-foreground">
            No promotions yet. Add one below.
          </div>
        )}

        {items.map((item, index) => (
          <Card key={item.key} className="border-dashed">
            <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <div>
                  <CardTitle className="text-sm">Promo {index + 1}</CardTitle>
                  <CardDescription className="text-xs">
                    Desktop and optional mobile images, title, button text and link
                  </CardDescription>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                  aria-label="Move up"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label="Move down"
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 text-destructive"
                  onClick={() => remove(item.key)}
                  aria-label="Remove promo"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
                <div className="space-y-2">
                  <Label>Preview</Label>
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md border bg-muted">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.imageAlt || item.title || 'Promo'}
                        fill
                        className="object-cover"
                        sizes="140px"
                        unoptimized={
                          item.image.startsWith('http') || item.image.startsWith('/uploads')
                        }
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-[10px] text-muted-foreground text-center px-2">
                        No image
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor={`sp-img-${item.key}`}>Image URL</Label>
                    <Input
                      id={`sp-img-${item.key}`}
                      value={item.image}
                      onChange={(e) => update(item.key, { image: e.target.value })}
                      placeholder="/uploads/... or https://..."
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => document.getElementById(`sp-file-${item.key}`)?.click()}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload
                    </Button>
                    <input
                      id={`sp-file-${item.key}`}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) void uploadImage(f, item.key)
                        e.target.value = ''
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`sp-alt-${item.key}`}>Image alt (accessibility)</Label>
                    <Input
                      id={`sp-alt-${item.key}`}
                      value={item.imageAlt}
                      onChange={(e) => update(item.key, { imageAlt: e.target.value })}
                      placeholder={item.title || 'Promo image description'}
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-md border border-dashed p-4">
                <p className="mb-3 text-xs font-medium">Mobile (below md)</p>
                <p className="mb-3 text-[11px] text-muted-foreground">
                  Optional. If empty, the desktop image is used on small screens.
                </p>
                <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
                  <div className="space-y-2">
                    <Label className="text-xs">Mobile preview</Label>
                    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md border bg-muted">
                      {(item.mobileImage || item.image) ? (
                        <Image
                          src={item.mobileImage || item.image}
                          alt={
                            item.mobileImageAlt ||
                            item.imageAlt ||
                            item.title ||
                            'Promo'
                          }
                          fill
                          className="object-cover"
                          sizes="120px"
                          unoptimized={
                            (item.mobileImage || item.image).startsWith('http') ||
                            (item.mobileImage || item.image).startsWith('/uploads')
                          }
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-[10px] text-muted-foreground text-center px-2">
                          No image
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor={`sp-mimg-${item.key}`}>Mobile image URL</Label>
                      <Input
                        id={`sp-mimg-${item.key}`}
                        value={item.mobileImage}
                        onChange={(e) => update(item.key, { mobileImage: e.target.value })}
                        placeholder="Leave empty to reuse desktop"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="gap-1.5"
                        onClick={() =>
                          document.getElementById(`sp-mfile-${item.key}`)?.click()
                        }
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Upload mobile
                      </Button>
                      <input
                        id={`sp-mfile-${item.key}`}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) void uploadMobileImage(f, item.key)
                          e.target.value = ''
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`sp-malt-${item.key}`}>Mobile image alt</Label>
                      <Input
                        id={`sp-malt-${item.key}`}
                        value={item.mobileImageAlt}
                        onChange={(e) =>
                          update(item.key, { mobileImageAlt: e.target.value })
                        }
                        placeholder="Defaults to desktop alt if empty"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor={`sp-title-${item.key}`}>Title</Label>
                  <Input
                    id={`sp-title-${item.key}`}
                    value={item.title}
                    onChange={(e) => update(item.key, { title: e.target.value })}
                    placeholder="Les signatures"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`sp-cta-${item.key}`}>Button text</Label>
                  <Input
                    id={`sp-cta-${item.key}`}
                    value={item.ctaLabel}
                    onChange={(e) => update(item.key, { ctaLabel: e.target.value })}
                    placeholder="Shop the collection"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`sp-href-${item.key}`}>Button link</Label>
                <Input
                  id={`sp-href-${item.key}`}
                  value={item.ctaHref}
                  onChange={(e) => update(item.key, { ctaHref: e.target.value })}
                  placeholder="/shop"
                />
              </div>
            </CardContent>
          </Card>
        ))}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            className="gap-2"
            onClick={() => setItems((p) => [...p, newItem()])}
          >
            <Plus className="h-4 w-4" />
            Add promo
          </Button>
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
