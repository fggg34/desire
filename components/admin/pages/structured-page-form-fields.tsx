'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  EMPTY_ABOUT_SPLIT_SECTION,
  mergeAboutStructured,
  mergeContactStructured,
  mergeStoresStructured,
  type AboutSplitSection,
  type AboutStructured,
  type BlogJournalStructured,
  type ContactStructured,
  type FaqSocialLink,
  type FaqStructured,
  type FaqTopicGroup,
  type PaymentStructured,
  type ShippingStructured,
  type StoreLocationEntry,
  type StoresStructured,
  type StructuredPageSlug,
} from '@/lib/cms-structured-pages'
import { slugify } from '@/lib/slug'
import { Plus, Trash2, Upload } from 'lucide-react'

type Props = {
  slug: StructuredPageSlug
  value: Record<string, unknown>
  onChange: (next: Record<string, unknown>) => void
}

function Field({
  label,
  id,
  value,
  onChange,
  rows = 3,
}: {
  label: string
  id: string
  value: string
  onChange: (v: string) => void
  rows?: number
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {rows <= 1 ? (
        <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={rows} className="min-h-[80px]" />
      )}
    </div>
  )
}

function StoresHeroSectionFields({
  value,
  patch,
}: {
  value: StoresStructured
  patch: (p: Partial<StoresStructured>) => void
}) {
  const [uploading, setUploading] = useState(false)

  async function uploadHero(file?: File) {
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!res.ok) {
        alert(data.error || 'Upload failed')
        return
      }
      if (data.url) patch({ heroImageUrl: data.url })
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      <Field
        label="Hero image URL"
        id="st-hero"
        value={value.heroImageUrl}
        onChange={(v) => patch({ heroImageUrl: v })}
        rows={2}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="gap-1.5"
          disabled={uploading}
          onClick={() => document.getElementById('stores-hero-file')?.click()}
        >
          <Upload className="h-3.5 w-3.5" />
          {uploading ? 'Uploading…' : 'Upload image'}
        </Button>
        <input
          id="stores-hero-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            void uploadHero(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Upload sets the URL automatically (stored under <code className="rounded bg-muted px-1">/uploads/</code>
        ). You can still paste a path or <code className="rounded bg-muted px-1">https://…</code> manually. Leave empty
        for a neutral placeholder on the storefront.
      </p>
      <Field
        label="Left column heading"
        id="st-h"
        value={value.introHeading}
        onChange={(v) => patch({ introHeading: v })}
        rows={1}
      />
      <Field
        label="Right column body"
        id="st-body"
        value={value.introBody}
        onChange={(v) => patch({ introBody: v })}
        rows={8}
      />
    </>
  )
}

const EMPTY_STORE_LOCATION: StoreLocationEntry = {
  imageUrl: '',
  latitude: null,
  longitude: null,
  nameAndAddress: '',
  openingHours: '',
  phone: '',
  mapUrl: '',
  mapLinkLabel: 'See Map',
}

const MAX_ABOUT_SPLITS_ADMIN = 12

function AboutStructuredFormFields({
  value,
  onChange,
}: {
  value: Record<string, unknown>
  onChange: (next: Record<string, unknown>) => void
}) {
  const s = mergeAboutStructured(value)
  const patch = (p: Partial<AboutStructured>) => onChange({ ...s, ...p })
  const splits = s.splits
  const [heroUploading, setHeroUploading] = useState(false)
  const [splitUploading, setSplitUploading] = useState<number | null>(null)

  async function uploadHeroFile(file?: File) {
    if (!file) return
    setHeroUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!res.ok) {
        alert(data.error || 'Upload failed')
        return
      }
      if (data.url) patch({ heroImageSrc: data.url })
    } finally {
      setHeroUploading(false)
    }
  }

  async function uploadSplitFile(i: number, file?: File) {
    if (!file) return
    setSplitUploading(i)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!res.ok) {
        alert(data.error || 'Upload failed')
        return
      }
      if (data.url) patchSplit(i, { imageSrc: data.url })
    } finally {
      setSplitUploading(null)
    }
  }

  function patchSplit(i: number, p: Partial<AboutSplitSection>) {
    const next = splits.map((row, j) => (j === i ? { ...row!, ...p } : row))
    patch({ splits: next })
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Hero</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field
            label="Hero section aria-label"
            id="ab-aria"
            value={s.heroAriaLabel}
            onChange={(v) => patch({ heroAriaLabel: v })}
            rows={1}
          />
          <Field
            label="Hero image URL"
            id="ab-hero-src"
            value={s.heroImageSrc}
            onChange={(v) => patch({ heroImageSrc: v })}
            rows={2}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-1.5"
              disabled={heroUploading}
              onClick={() => document.getElementById('about-hero-file')?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              {heroUploading ? 'Uploading…' : 'Upload image'}
            </Button>
            <input
              id="about-hero-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                void uploadHeroFile(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </div>
          <Field
            label="Hero image alt (accessibility)"
            id="ab-hero-alt"
            value={s.heroImageAlt}
            onChange={(v) => patch({ heroImageAlt: v })}
            rows={1}
          />
          <Field label="Eyebrow" id="ab-eb" value={s.heroEyebrow} onChange={(v) => patch({ heroEyebrow: v })} rows={1} />
          <Field label="Title (H1)" id="ab-h1" value={s.heroTitle} onChange={(v) => patch({ heroTitle: v })} rows={1} />
          <Field label="Lead" id="ab-lead" value={s.heroLead} onChange={(v) => patch({ heroLead: v })} rows={4} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Story bands</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1"
            disabled={splits.length >= MAX_ABOUT_SPLITS_ADMIN}
            onClick={() =>
              patch({
                splits: [...splits, { ...EMPTY_ABOUT_SPLIT_SECTION, headingId: `about-band-${Date.now()}` }],
              })
            }
          >
            <Plus className="h-4 w-4" />
            Add band
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-xs text-muted-foreground">
            Bands <strong>1–2</strong> appear above the category slider; bands <strong>3+</strong> appear below. On
            mobile, the image is shown before the text for every band.
          </p>
          {splits.map((row, i) => (
            <div key={`${row.headingId}-${i}`} className="space-y-4 rounded-md border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Band {i + 1}
                  {i < 2 ? ' (above slider)' : ' (below slider)'}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  disabled={splits.length <= 1}
                  onClick={() => patch({ splits: splits.filter((_, j) => j !== i) })}
                >
                  <Trash2 className="mr-1 h-3.5 w-3.5" />
                  Remove
                </Button>
              </div>
              <Field
                label="Heading id (aria-labelledby)"
                id={`ab-sp-id-${i}`}
                value={row.headingId}
                onChange={(v) => patchSplit(i, { headingId: v })}
                rows={1}
              />
              <Field
                label="Heading (H2)"
                id={`ab-sp-h-${i}`}
                value={row.heading}
                onChange={(v) => patchSplit(i, { heading: v })}
                rows={1}
              />
              <Field label="Body" id={`ab-sp-b-${i}`} value={row.body} onChange={(v) => patchSplit(i, { body: v })} rows={5} />
              <Field
                label="Image URL"
                id={`ab-sp-img-${i}`}
                value={row.imageSrc}
                onChange={(v) => patchSplit(i, { imageSrc: v })}
                rows={2}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="gap-1.5"
                  disabled={splitUploading === i}
                  onClick={() => {
                    setSplitUploading(i)
                    document.getElementById(`about-split-file-${i}`)?.click()
                  }}
                >
                  <Upload className="h-3.5 w-3.5" />
                  {splitUploading === i ? 'Uploading…' : 'Upload image'}
                </Button>
                <input
                  id={`about-split-file-${i}`}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    void uploadSplitFile(i, e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </div>
              <Field
                label="Image alt"
                id={`ab-sp-alt-${i}`}
                value={row.imageAlt}
                onChange={(v) => patchSplit(i, { imageAlt: v })}
                rows={1}
              />
              <Field label="CTA label (optional)" id={`ab-sp-ct-${i}`} value={row.ctaLabel} onChange={(v) => patchSplit(i, { ctaLabel: v })} rows={1} />
              <Field label="CTA URL" id={`ab-sp-ch-${i}`} value={row.ctaHref} onChange={(v) => patchSplit(i, { ctaHref: v })} rows={1} />
              <div className="space-y-2">
                <Label htmlFor={`ab-sp-col-${i}`}>Desktop image column</Label>
                <select
                  id={`ab-sp-col-${i}`}
                  value={row.imageColumn}
                  onChange={(e) =>
                    patchSplit(i, { imageColumn: e.target.value === 'second' ? 'second' : 'first' })
                  }
                  className="flex h-10 w-full max-w-xs rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="first">Image left</option>
                  <option value="second">Image right</option>
                </select>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

function StoresLocationsRepeater({
  locations,
  onLocationsChange,
}: {
  locations: StoreLocationEntry[]
  onLocationsChange: (next: StoreLocationEntry[]) => void
}) {
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null)

  function coordFieldValue(n: number | null): string {
    if (n == null || !Number.isFinite(n)) return ''
    return String(n)
  }

  function parseCoordField(raw: string): number | null {
    const t = raw.trim().replace(/,/g, '.')
    if (!t) return null
    const n = Number(t)
    return Number.isFinite(n) ? n : null
  }

  function updateRow(i: number, partial: Partial<StoreLocationEntry>) {
    const next = [...locations]
    next[i] = { ...next[i]!, ...partial }
    onLocationsChange(next)
  }

  async function uploadRowImage(i: number, file?: File) {
    if (!file) return
    setUploadingIndex(i)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!res.ok) {
        alert(data.error || 'Upload failed')
        return
      }
      if (data.url) updateRow(i, { imageUrl: data.url })
    } finally {
      setUploadingIndex(null)
    }
  }

  return (
    <div className="space-y-6">
      <p className="text-xs text-muted-foreground">
        Row 1: text left, image or map right. Row 2: image or map left, text right — alternating for each
        additional row. If both <strong>latitude</strong> and <strong>longitude</strong> are set (decimal
        degrees), the storefront shows an embedded Google Map instead of the square image (same size).
        Add <code className="rounded bg-muted px-1">NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY</code> to{' '}
        <code className="rounded bg-muted px-1">.env</code> for the official Maps Embed API (recommended in
        production).
      </p>
      {locations.map((loc, i) => (
        <div key={i} className="rounded-md border p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">Location {i + 1}</p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => onLocationsChange(locations.filter((_, j) => j !== i))}
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" />
              Remove
            </Button>
          </div>
          <Field
            label="Store image URL"
            id={`st-loc-img-${i}`}
            value={loc.imageUrl}
            onChange={(v) => updateRow(i, { imageUrl: v })}
            rows={2}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`st-loc-lat-${i}`}>Map latitude (optional)</Label>
              <Input
                id={`st-loc-lat-${i}`}
                inputMode="decimal"
                placeholder="e.g. 41.3267"
                value={coordFieldValue(loc.latitude)}
                onChange={(e) => updateRow(i, { latitude: parseCoordField(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`st-loc-lng-${i}`}>Map longitude (optional)</Label>
              <Input
                id={`st-loc-lng-${i}`}
                inputMode="decimal"
                placeholder="e.g. 19.8204"
                value={coordFieldValue(loc.longitude)}
                onChange={(e) => updateRow(i, { longitude: parseCoordField(e.target.value) })}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-1.5"
              disabled={uploadingIndex === i}
              onClick={() => document.getElementById(`stores-loc-file-${i}`)?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              {uploadingIndex === i ? 'Uploading…' : 'Upload image'}
            </Button>
            <input
              id={`stores-loc-file-${i}`}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                void uploadRowImage(i, e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </div>
          <Field
            label="Store name & address"
            id={`st-loc-addr-${i}`}
            value={loc.nameAndAddress}
            onChange={(v) => updateRow(i, { nameAndAddress: v })}
            rows={4}
          />
          <Field
            label="Opening hours"
            id={`st-loc-hrs-${i}`}
            value={loc.openingHours}
            onChange={(v) => updateRow(i, { openingHours: v })}
            rows={5}
          />
          <Field label="Phone" id={`st-loc-ph-${i}`} value={loc.phone} onChange={(v) => updateRow(i, { phone: v })} rows={1} />
          <Field label="Map URL" id={`st-loc-map-${i}`} value={loc.mapUrl} onChange={(v) => updateRow(i, { mapUrl: v })} rows={2} />
          <Field
            label="Map link label"
            id={`st-loc-map-lbl-${i}`}
            value={loc.mapLinkLabel}
            onChange={(v) => updateRow(i, { mapLinkLabel: v })}
            rows={1}
          />
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => onLocationsChange([...locations, { ...EMPTY_STORE_LOCATION }])}>
        <Plus className="h-3.5 w-3.5" />
        Add location
      </Button>
    </div>
  )
}

export function StructuredPageFormFields({ slug, value, onChange }: Props) {
  if (slug === 'shipping') {
    const s = value as unknown as ShippingStructured
    const patch = (p: Partial<ShippingStructured>) => onChange({ ...s, ...p })
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hero</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Eyebrow" id="sh-eyebrow" value={s.heroEyebrow} onChange={(v) => patch({ heroEyebrow: v })} rows={1} />
            <Field label="Title (H1)" id="sh-title" value={s.heroTitle} onChange={(v) => patch({ heroTitle: v })} rows={1} />
            <Field label="Lead paragraph" id="sh-lead" value={s.heroLead} onChange={(v) => patch({ heroLead: v })} rows={4} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Speed & packaging</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Speed — section title" id="sh-st" value={s.speedTitle} onChange={(v) => patch({ speedTitle: v })} rows={1} />
            <Field label="Speed — body" id="sh-sb" value={s.speedBody} onChange={(v) => patch({ speedBody: v })} rows={5} />
            <Field label="Packaging — section title" id="sh-sft" value={s.safetyTitle} onChange={(v) => patch({ safetyTitle: v })} rows={1} />
            <Field label="Packaging — body" id="sh-sfb" value={s.safetyBody} onChange={(v) => patch({ safetyBody: v })} rows={5} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pricing & returns</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Pricing box title" id="sh-pt" value={s.pricingTitle} onChange={(v) => patch({ pricingTitle: v })} rows={1} />
            <Field label="Pricing line 1" id="sh-p1" value={s.pricingLine1} onChange={(v) => patch({ pricingLine1: v })} rows={2} />
            <Field label="Pricing line 2" id="sh-p2" value={s.pricingLine2} onChange={(v) => patch({ pricingLine2: v })} rows={2} />
            <Field label="Returns — title" id="sh-rt" value={s.returnsTitle} onChange={(v) => patch({ returnsTitle: v })} rows={1} />
            <Field label="Returns — body" id="sh-rb" value={s.returnsBody} onChange={(v) => patch({ returnsBody: v })} rows={4} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Return steps</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Steps section title" id="sh-sst" value={s.stepsSectionTitle} onChange={(v) => patch({ stepsSectionTitle: v })} rows={1} />
            <Field label="Step 1 title" id="sh-x1t" value={s.step1Title} onChange={(v) => patch({ step1Title: v })} rows={1} />
            <Field label="Step 1 body" id="sh-x1b" value={s.step1Body} onChange={(v) => patch({ step1Body: v })} rows={3} />
            <Field label="Step 2 title" id="sh-x2t" value={s.step2Title} onChange={(v) => patch({ step2Title: v })} rows={1} />
            <Field label="Step 2 body" id="sh-x2b" value={s.step2Body} onChange={(v) => patch({ step2Body: v })} rows={3} />
            <Field label="Step 3 title" id="sh-x3t" value={s.step3Title} onChange={(v) => patch({ step3Title: v })} rows={1} />
            <Field label="Step 3 body" id="sh-x3b" value={s.step3Body} onChange={(v) => patch({ step3Body: v })} rows={3} />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (slug === 'payment') {
    const s = value as unknown as PaymentStructured
    const patch = (p: Partial<PaymentStructured>) => onChange({ ...s, ...p })
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hero</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Eyebrow" id="pay-e" value={s.heroEyebrow} onChange={(v) => patch({ heroEyebrow: v })} rows={1} />
            <Field label="Title (H1)" id="pay-t" value={s.heroTitle} onChange={(v) => patch({ heroTitle: v })} rows={1} />
            <Field label="Lead" id="pay-l" value={s.heroLead} onChange={(v) => patch({ heroLead: v })} rows={4} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sections</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Cash on delivery — title" id="pay-codt" value={s.codTitle} onChange={(v) => patch({ codTitle: v })} rows={1} />
            <Field label="Cash on delivery — body" id="pay-codb" value={s.codBody} onChange={(v) => patch({ codBody: v })} rows={5} />
            <Field label="Future payments — title" id="pay-ft" value={s.futureTitle} onChange={(v) => patch({ futureTitle: v })} rows={1} />
            <Field label="Future payments — body" id="pay-fb" value={s.futureBody} onChange={(v) => patch({ futureBody: v })} rows={5} />
            <Field label="Security — lead (bold part)" id="pay-sl" value={s.securityLead} onChange={(v) => patch({ securityLead: v })} rows={1} />
            <Field label="Security — rest" id="pay-sb" value={s.securityBody} onChange={(v) => patch({ securityBody: v })} rows={4} />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (slug === 'contact') {
    const s = mergeContactStructured(value)
    const patch = (p: Partial<ContactStructured>) => onChange({ ...s, ...p })
    const quickLinks = s.quickLinks ?? []
    const openingHoursLines = s.openingHoursLines ?? []
    const socialLinks = (s.socialLinks ?? []) as FaqSocialLink[]

    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sidebar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="Page heading (large title)"
              id="ct-sidebar-title"
              value={s.sidebarTitle}
              onChange={(v) => patch({ sidebarTitle: v })}
              rows={1}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Quick links</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => patch({ quickLinks: [...quickLinks, { href: '', label: '' }] })}
            >
              <Plus className="h-4 w-4" />
              Add link
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="Section heading"
              id="ct-ql-h"
              value={s.quickLinksHeading}
              onChange={(v) => patch({ quickLinksHeading: v })}
              rows={1}
            />
            {quickLinks.map((link, i) => (
              <div key={i} className="grid gap-3 rounded-md border p-3 sm:grid-cols-2">
                <Field
                  label="Label"
                  id={`ct-ql-l-${i}`}
                  value={link.label}
                  onChange={(v) => {
                    const next = [...quickLinks]
                    next[i] = { ...next[i]!, label: v }
                    patch({ quickLinks: next })
                  }}
                  rows={1}
                />
                <div className="flex gap-2 sm:col-span-2">
                  <div className="flex-1">
                    <Field
                      label="URL path or full URL"
                      id={`ct-ql-h-${i}`}
                      value={link.href}
                      onChange={(v) => {
                        const next = [...quickLinks]
                        next[i] = { ...next[i]!, href: v }
                        patch({ quickLinks: next })
                      }}
                      rows={1}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="mt-8 shrink-0 text-destructive"
                    onClick={() => patch({ quickLinks: quickLinks.filter((_, j) => j !== i) })}
                    aria-label="Remove quick link"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Opening hours</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => patch({ openingHoursLines: [...openingHoursLines, ''] })}
            >
              <Plus className="h-4 w-4" />
              Add line
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="Section title"
              id="ct-oh-t"
              value={s.openingHoursTitle}
              onChange={(v) => patch({ openingHoursTitle: v })}
              rows={1}
            />
            {openingHoursLines.map((line, i) => (
              <div key={i} className="flex gap-2">
                <div className="flex-1">
                  <Field
                    label={`Line ${i + 1}`}
                    id={`ct-oh-${i}`}
                    value={line}
                    onChange={(v) => {
                      const next = [...openingHoursLines]
                      next[i] = v
                      patch({ openingHoursLines: next })
                    }}
                    rows={1}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="mt-8 shrink-0 text-destructive"
                  disabled={openingHoursLines.length <= 1}
                  onClick={() => patch({ openingHoursLines: openingHoursLines.filter((_, j) => j !== i) })}
                  aria-label="Remove line"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Get in touch</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="Section title"
              id="ct-git-t"
              value={s.getInTouchTitle}
              onChange={(v) => patch({ getInTouchTitle: v })}
              rows={1}
            />
            <Field label="Phone" id="ct-phone" value={s.phone} onChange={(v) => patch({ phone: v })} rows={1} />
            <Field label="Email" id="ct-email" value={s.email} onChange={(v) => patch({ email: v })} rows={1} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Follow us</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => patch({ socialLinks: [...socialLinks, { label: '', href: '' }] })}
            >
              <Plus className="h-4 w-4" />
              Add link
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="Section title"
              id="ct-fu-t"
              value={s.followUsTitle}
              onChange={(v) => patch({ followUsTitle: v })}
              rows={1}
            />
            {socialLinks.map((link, i) => (
              <div key={i} className="grid gap-3 rounded-md border p-3 sm:grid-cols-2">
                <Field
                  label="Label (e.g. Instagram)"
                  id={`ct-soc-l-${i}`}
                  value={link.label}
                  onChange={(v) => {
                    const next = [...socialLinks]
                    next[i] = { ...next[i]!, label: v }
                    patch({ socialLinks: next })
                  }}
                  rows={1}
                />
                <div className="flex gap-2 sm:col-span-2">
                  <div className="flex-1">
                    <Field
                      label="URL"
                      id={`ct-soc-h-${i}`}
                      value={link.href}
                      onChange={(v) => {
                        const next = [...socialLinks]
                        next[i] = { ...next[i]!, href: v }
                        patch({ socialLinks: next })
                      }}
                      rows={1}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="mt-8 shrink-0 text-destructive"
                    onClick={() => patch({ socialLinks: socialLinks.filter((_, j) => j !== i) })}
                    aria-label="Remove social link"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Message form (intro only)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Eyebrow" id="ct-fe" value={s.formEyebrow} onChange={(v) => patch({ formEyebrow: v })} rows={1} />
            <Field label="Heading" id="ct-ft" value={s.formTitle} onChange={(v) => patch({ formTitle: v })} rows={2} />
            <Field label="Supporting text" id="ct-fl" value={s.formLead} onChange={(v) => patch({ formLead: v })} rows={5} />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (slug === 'faq') {
    const s = value as unknown as FaqStructured
    const patch = (p: Partial<FaqStructured>) => onChange({ ...s, ...p })
    const groups = (s.groups ?? []) as FaqTopicGroup[]
    const openingHoursLines = s.openingHoursLines ?? []
    const socialLinks = (s.socialLinks ?? []) as FaqSocialLink[]

    const setGroups = (next: FaqTopicGroup[]) => patch({ groups: next })

    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">FAQ layout</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="Sidebar title (large heading)"
              id="fq-sidebar-title"
              value={s.sidebarTitle}
              onChange={(v) => patch({ sidebarTitle: v })}
              rows={1}
            />
            <Field
              label="Topics label (above topic buttons)"
              id="fq-topics-h"
              value={s.topicsHeading}
              onChange={(v) => patch({ topicsHeading: v })}
              rows={1}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Topics & questions</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() =>
                setGroups([
                  ...groups,
                  {
                    id: slugify(`topic-${Date.now()}`),
                    label: 'Temë e re',
                    items: [{ q: '', a: '' }],
                  },
                ])
              }
            >
              <Plus className="h-4 w-4" />
              Add topic
            </Button>
          </CardHeader>
          <CardContent className="space-y-8">
            {groups.map((group, gi) => (
              <div key={`${group.id}-${gi}`} className="rounded-md border p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Topic {gi + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive h-8 gap-1"
                    disabled={groups.length <= 1}
                    onClick={() => setGroups(groups.filter((_, j) => j !== gi))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove topic
                  </Button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Anchor id (URL fragment, unique)"
                    id={`fq-gid-${gi}`}
                    value={group.id}
                    onChange={(v) => {
                      const next = [...groups]
                      next[gi] = { ...next[gi]!, id: v }
                      setGroups(next)
                    }}
                    rows={1}
                  />
                  <Field
                    label="Topic title"
                    id={`fq-gl-${gi}`}
                    value={group.label}
                    onChange={(v) => {
                      const next = [...groups]
                      next[gi] = { ...next[gi]!, label: v }
                      setGroups(next)
                    }}
                    rows={1}
                  />
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Questions in this topic</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1"
                      onClick={() => {
                        const next = [...groups]
                        const items = [...(next[gi]!.items ?? [])]
                        items.push({ q: '', a: '' })
                        next[gi] = { ...next[gi]!, items }
                        setGroups(next)
                      }}
                    >
                      <Plus className="h-4 w-4" />
                      Add Q&amp;A
                    </Button>
                  </div>
                  {(group.items ?? []).map((item, qi) => (
                    <div key={qi} className="rounded border bg-muted/30 p-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-muted-foreground">Q&amp;A {qi + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive h-7 gap-1 text-xs"
                          disabled={(group.items ?? []).length <= 1}
                          onClick={() => {
                            const next = [...groups]
                            const items = (next[gi]!.items ?? []).filter((_, j) => j !== qi)
                            next[gi] = { ...next[gi]!, items }
                            setGroups(next)
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </Button>
                      </div>
                      <Field
                        label="Question"
                        id={`fq-q-${gi}-${qi}`}
                        value={item.q}
                        onChange={(v) => {
                          const next = [...groups]
                          const items = [...(next[gi]!.items ?? [])]
                          items[qi] = { ...items[qi]!, q: v }
                          next[gi] = { ...next[gi]!, items }
                          setGroups(next)
                        }}
                        rows={2}
                      />
                      <Field
                        label="Answer"
                        id={`fq-a-${gi}-${qi}`}
                        value={item.a}
                        onChange={(v) => {
                          const next = [...groups]
                          const items = [...(next[gi]!.items ?? [])]
                          items[qi] = { ...items[qi]!, a: v }
                          next[gi] = { ...next[gi]!, items }
                          setGroups(next)
                        }}
                        rows={4}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Opening hours</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => patch({ openingHoursLines: [...openingHoursLines, ''] })}
            >
              <Plus className="h-4 w-4" />
              Add line
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="Section title"
              id="fq-oh-t"
              value={s.openingHoursTitle}
              onChange={(v) => patch({ openingHoursTitle: v })}
              rows={1}
            />
            {openingHoursLines.map((line, i) => (
              <div key={i} className="flex gap-2">
                <div className="flex-1">
                  <Field
                    label={`Line ${i + 1}`}
                    id={`fq-oh-${i}`}
                    value={line}
                    onChange={(v) => {
                      const next = [...openingHoursLines]
                      next[i] = v
                      patch({ openingHoursLines: next })
                    }}
                    rows={1}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="mt-8 shrink-0 text-destructive"
                  disabled={openingHoursLines.length <= 1}
                  onClick={() => patch({ openingHoursLines: openingHoursLines.filter((_, j) => j !== i) })}
                  aria-label="Remove line"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Get in touch</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="Section title"
              id="fq-git-t"
              value={s.getInTouchTitle}
              onChange={(v) => patch({ getInTouchTitle: v })}
              rows={1}
            />
            <Field label="Phone" id="fq-phone" value={s.phone} onChange={(v) => patch({ phone: v })} rows={1} />
            <Field label="Email" id="fq-email" value={s.email} onChange={(v) => patch({ email: v })} rows={1} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Follow us</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => patch({ socialLinks: [...socialLinks, { label: '', href: '' }] })}
            >
              <Plus className="h-4 w-4" />
              Add link
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="Section title"
              id="fq-fu-t"
              value={s.followUsTitle}
              onChange={(v) => patch({ followUsTitle: v })}
              rows={1}
            />
            {socialLinks.map((link, i) => (
              <div key={i} className="grid gap-3 rounded-md border p-3 sm:grid-cols-2">
                <Field
                  label="Label (e.g. Instagram)"
                  id={`fq-soc-l-${i}`}
                  value={link.label}
                  onChange={(v) => {
                    const next = [...socialLinks]
                    next[i] = { ...next[i]!, label: v }
                    patch({ socialLinks: next })
                  }}
                  rows={1}
                />
                <div className="flex gap-2 sm:col-span-2">
                  <div className="flex-1">
                    <Field
                      label="URL"
                      id={`fq-soc-h-${i}`}
                      value={link.href}
                      onChange={(v) => {
                        const next = [...socialLinks]
                        next[i] = { ...next[i]!, href: v }
                        patch({ socialLinks: next })
                      }}
                      rows={1}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="mt-8 shrink-0 text-destructive"
                    onClick={() => patch({ socialLinks: socialLinks.filter((_, j) => j !== i) })}
                    aria-label="Remove social link"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Footer strip</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Title" id="fq-ft" value={s.footerTitle} onChange={(v) => patch({ footerTitle: v })} rows={1} />
            <Field label="Lead" id="fq-fl" value={s.footerLead} onChange={(v) => patch({ footerLead: v })} rows={3} />
            <Field
              label="Contact link label (links to /contact)"
              id="fq-fc"
              value={s.footerContactLabel ?? ''}
              onChange={(v) => patch({ footerContactLabel: v })}
              rows={1}
            />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (slug === 'stores') {
    const s = mergeStoresStructured(value)
    const patch = (p: Partial<StoresStructured>) => onChange({ ...s, ...p })
    const locations = s.locations
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Section 1 — Hero & intro</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <StoresHeroSectionFields value={s} patch={patch} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Section 2 — Boutique locations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <StoresLocationsRepeater locations={locations} onLocationsChange={(next) => patch({ locations: next })} />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (slug === 'about') {
    return <AboutStructuredFormFields value={value} onChange={onChange} />
  }

  /* blog */
  const b = value as unknown as BlogJournalStructured
  const patchB = (p: Partial<BlogJournalStructured>) => onChange({ ...b, ...p })

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Blog archive copy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="Archive title" id="bl-at" value={b.archiveTitle} onChange={(v) => patchB({ archiveTitle: v })} rows={1} />
          <Field label="Archive lead" id="bl-al" value={b.archiveLead} onChange={(v) => patchB({ archiveLead: v })} rows={2} />
        </CardContent>
      </Card>
    </div>
  )
}
