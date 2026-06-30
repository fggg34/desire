'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { HeroSlide as DbHeroSlide } from '@prisma/client'

type FormSlide = {
  key: string
  image: string
  videoUrl: string
  mobileImage: string
  mobileVideoUrl: string
  alt: string
  title: string
  subtitle: string
  href: string
}

function rowsToForm(rows: DbHeroSlide[]): FormSlide[] {
  return rows.map((r) => ({
    key: r.id,
    image: r.image,
    videoUrl: r.videoUrl?.trim() ?? '',
    mobileImage: r.mobileImage?.trim() ?? '',
    mobileVideoUrl: r.mobileVideoUrl?.trim() ?? '',
    alt: r.alt,
    title: r.title,
    subtitle: r.subtitle,
    href: r.href,
  }))
}

function newSlide(): FormSlide {
  return {
    key: `new-${crypto.randomUUID()}`,
    image: '',
    videoUrl: '',
    mobileImage: '',
    mobileVideoUrl: '',
    alt: '',
    title: '',
    subtitle: '',
    href: '/',
  }
}

export function HeroSlidesForm({ initialRows }: { initialRows: DbHeroSlide[] }) {
  const [slides, setSlides] = useState<FormSlide[]>(() =>
    initialRows.length ? rowsToForm(initialRows) : []
  )
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const uploadMedia = useCallback(
    async (
      file: File,
      key: string,
      target: 'desktopImage' | 'desktopVideo' | 'mobileImage' | 'mobileVideo',
    ) => {
      setError(null)
      const isVideo =
        file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name)
      const wantVideo = target === 'desktopVideo' || target === 'mobileVideo'
      if (isVideo !== wantVideo) {
        setError(
          wantVideo
            ? 'Please choose a video file (MP4, WebM, MOV) for this slot.'
            : 'Please choose an image file for this slot.',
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
      const url = data.url
      setSlides((prev) =>
        prev.map((s) => {
          if (s.key !== key) return s
          if (target === 'desktopImage') return { ...s, image: url }
          if (target === 'desktopVideo') return { ...s, videoUrl: url }
          if (target === 'mobileImage') return { ...s, mobileImage: url }
          return { ...s, mobileVideoUrl: url }
        }),
      )
    },
    [],
  )

  const update = (key: string, patch: Partial<FormSlide>) => {
    setSlides((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)))
  }

  const move = (index: number, dir: -1 | 1) => {
    const next = index + dir
    if (next < 0 || next >= slides.length) return
    setSlides((prev) => {
      const copy = [...prev]
      const t = copy[index]!
      copy[index] = copy[next]!
      copy[next] = t
      return copy
    })
  }

  const remove = (key: string) => {
    setSlides((prev) => prev.filter((s) => s.key !== key))
  }

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const payload = {
      slides: slides.map((s) => ({
        image: s.image,
        videoUrl: s.videoUrl,
        mobileImage: s.mobileImage,
        mobileVideoUrl: s.mobileVideoUrl,
        alt: s.alt,
        title: s.title,
        subtitle: s.subtitle,
        href: s.href,
      })),
    }
    const res = await fetch('/api/admin/hero-slides', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      setError(j.error ?? 'Save failed')
      return
    }
    const data = (await res.json()) as { slides?: DbHeroSlide[] }
    if (data.slides) {
      setSlides(data.slides.length ? rowsToForm(data.slides) : [])
    }
    setMessage('Saved. Homepage hero updated.')
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {slides.length === 0 && (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No slides yet. The storefront uses built-in default hero images until you add at least one
              slide here.
            </CardContent>
          </Card>
        )}
        {slides.map((slide, index) => (
          <Card key={slide.key}>
            <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <div>
                  <CardTitle className="text-base">Slide {index + 1}</CardTitle>
                  <CardDescription>
                    Desktop media + optional mobile variant (screens below the md breakpoint), copy,
                    and link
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
                  disabled={index === slides.length - 1}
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
                  onClick={() => remove(slide.key)}
                  aria-label="Remove slide"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
                <div className="space-y-2">
                  <Label>Preview</Label>
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border bg-muted">
                    {slide.videoUrl.trim() ? (
                      <video
                        className="absolute inset-0 h-full w-full object-cover"
                        src={slide.videoUrl.trim()}
                        muted
                        playsInline
                        preload="metadata"
                        poster={slide.image.trim() || undefined}
                      />
                    ) : slide.image ? (
                      <Image
                        src={slide.image}
                        alt={slide.alt || slide.title || 'Hero'}
                        fill
                        className="object-cover"
                        sizes="140px"
                        unoptimized={
                          slide.image.startsWith('http') || slide.image.startsWith('/uploads')
                        }
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-[10px] text-muted-foreground text-center px-2">
                        Add image and/or video URL
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor={`vid-${slide.key}`}>Video URL (optional)</Label>
                    <Input
                      id={`vid-${slide.key}`}
                      value={slide.videoUrl}
                      onChange={(e) => update(slide.key, { videoUrl: e.target.value })}
                      placeholder="https://…/banner.mp4 (direct file; plays instead of image)"
                    />
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      When set, the storefront plays this video as the slide background (muted, looping).
                      Use a direct .mp4 or .webm URL. The image below is used as a poster/fallback while
                      the video loads.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`img-${slide.key}`}>Image URL</Label>
                    <Input
                      id={`img-${slide.key}`}
                      value={slide.image}
                      onChange={(e) => update(slide.key, { image: e.target.value })}
                      placeholder="/uploads/... or https://..."
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Required if no video URL. With video, optional poster thumbnail.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Label className="sr-only">Upload image or video file</Label>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="gap-1.5"
                      onClick={() =>
                        document.getElementById(`file-${slide.key}`)?.click()
                      }
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload image or video
                    </Button>
                    <input
                      id={`file-${slide.key}`}
                      type="file"
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) {
                          const isVideo =
                            f.type.startsWith('video/') ||
                            /\.(mp4|webm|mov|m4v)$/i.test(f.name)
                          void uploadMedia(f, slide.key, isVideo ? 'desktopVideo' : 'desktopImage')
                        }
                        e.target.value = ''
                      }}
                    />
                    <span className="text-[11px] text-muted-foreground">
                      Desktop: poster / static image, or background video URL.
                    </span>
                  </div>

                  <div className="space-y-3 rounded-lg border-2 border-primary/20 bg-primary/5 p-4">
                    <div>
                      <p className="text-sm font-semibold text-foreground">Mobile image and video</p>
                      <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                        Shown on screens <strong>below the md breakpoint</strong> (~768px). Optional.
                        If <strong>mobile video</strong> is set, it plays on phones. If only{' '}
                        <strong>mobile image</strong> is set, that image is used (even when desktop is
                        video). Leave both empty to reuse desktop media on mobile.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`mimg-${slide.key}`}>Mobile image URL</Label>
                      <Input
                        id={`mimg-${slide.key}`}
                        value={slide.mobileImage}
                        onChange={(e) => update(slide.key, { mobileImage: e.target.value })}
                        placeholder="/uploads/hero-mobile.jpg …"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`mvid-${slide.key}`}>Mobile video URL (optional)</Label>
                      <Input
                        id={`mvid-${slide.key}`}
                        value={slide.mobileVideoUrl}
                        onChange={(e) => update(slide.key, { mobileVideoUrl: e.target.value })}
                        placeholder="https://…/banner-mobile.mp4"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="gap-1.5"
                        onClick={() =>
                          document.getElementById(`file-mobile-${slide.key}`)?.click()
                        }
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Upload mobile image or video
                      </Button>
                      <input
                        id={`file-mobile-${slide.key}`}
                        type="file"
                        accept="image/*,video/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) {
                            const isVideo =
                              f.type.startsWith('video/') ||
                              /\.(mp4|webm|mov|m4v)$/i.test(f.name)
                            void uploadMedia(
                              f,
                              slide.key,
                              isVideo ? 'mobileVideo' : 'mobileImage',
                            )
                          }
                          e.target.value = ''
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`alt-${slide.key}`}>Description (accessibility)</Label>
                    <Input
                      id={`alt-${slide.key}`}
                      value={slide.alt}
                      onChange={(e) => update(slide.key, { alt: e.target.value })}
                      placeholder="Describe the banner"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor={`title-${slide.key}`}>
                  Title <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
                <Input
                  id={`title-${slide.key}`}
                  value={slide.title}
                  onChange={(e) => update(slide.key, { title: e.target.value })}
                  placeholder="A Glowing Aura"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`sub-${slide.key}`}>
                  Subtitle <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
                <Textarea
                  id={`sub-${slide.key}`}
                  value={slide.subtitle}
                  onChange={(e) => update(slide.key, { subtitle: e.target.value })}
                  placeholder="Discover Athénaïs"
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`href-${slide.key}`}>Link</Label>
                <Input
                  id={`href-${slide.key}`}
                  value={slide.href}
                  onChange={(e) => update(slide.key, { href: e.target.value })}
                  placeholder="/shop"
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" className="gap-2" onClick={() => setSlides((p) => [...p, newSlide()])}>
          <Plus className="h-4 w-4" />
          Add slide
        </Button>
        <Button type="button" onClick={() => void save()} disabled={saving}>
          {saving ? 'Saving…' : 'Save hero slides'}
        </Button>
        {message && <span className="text-sm text-green-600">{message}</span>}
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>
    </div>
  )
}
