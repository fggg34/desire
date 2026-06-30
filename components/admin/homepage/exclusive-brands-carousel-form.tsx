'use client'

import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS,
  HOMEPAGE_SECTION_KEYS,
  type ExclusiveBrandsCarouselConfig,
} from '@/lib/homepage-sections'

type BrandOption = { id: string; name: string; slug: string }

type Props = {
  initialEnabled: boolean
  initialConfig: ExclusiveBrandsCarouselConfig
  brands: BrandOption[]
}

export function ExclusiveBrandsCarouselForm({ initialEnabled, initialConfig, brands }: Props) {
  const [enabled, setEnabled] = useState(initialEnabled)
  const [title, setTitle] = useState(initialConfig.title)
  const [viewAllHref, setViewAllHref] = useState(initialConfig.viewAllHref)
  const [viewAllLabel, setViewAllLabel] = useState(initialConfig.viewAllLabel)
  const [brandIds, setBrandIds] = useState<string[]>(initialConfig.brandIds)
  const [q, setQ] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const byId = useMemo(() => new Map(brands.map((b) => [b.id, b])), [brands])

  const filteredBrands = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return brands
    return brands.filter((b) => b.name.toLowerCase().includes(s) || b.slug.toLowerCase().includes(s))
  }, [brands, q])

  const selected = useMemo(
    () => brandIds.map((id) => byId.get(id)).filter((b): b is BrandOption => Boolean(b)),
    [brandIds, byId]
  )

  const toggle = (id: string) => {
    setBrandIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const move = (index: number, dir: -1 | 1) => {
    const next = index + dir
    if (next < 0 || next >= brandIds.length) return
    setBrandIds((prev) => {
      const copy = [...prev]
      const tmp = copy[index]!
      copy[index] = copy[next]!
      copy[next] = tmp
      return copy
    })
  }

  const removeAt = (index: number) => {
    setBrandIds((prev) => prev.filter((_, i) => i !== index))
  }

  const clearSelection = () => setBrandIds([])

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const data: ExclusiveBrandsCarouselConfig = {
      title: title.trim() || EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS.title,
      viewAllHref: viewAllHref.trim() || EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS.viewAllHref,
      viewAllLabel: viewAllLabel.trim() || EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS.viewAllLabel,
      brandIds,
    }
    const res = await fetch(
      `/api/admin/homepage-sections/${HOMEPAGE_SECTION_KEYS.exclusiveBrandsCarousel}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled, data }),
      }
    )
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      setError(j.error ?? 'Save failed')
      return
    }
    const body = (await res.json()) as { enabled: boolean; data: ExclusiveBrandsCarouselConfig }
    setEnabled(body.enabled)
    setTitle(body.data.title)
    setViewAllHref(body.data.viewAllHref)
    setViewAllLabel(body.data.viewAllLabel)
    setBrandIds(body.data.brandIds)
    setMessage('Saved. Homepage updated.')
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
        <div>
          <CardTitle className="text-base">Exclusive brands strip</CardTitle>
          <CardDescription>
            Burgundy carousel under “Shop by category”. Pick which brands appear and in what order.
            Leave none selected to show every brand that has at least one product (same as before).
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
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-1">
            <Label htmlFor="ebc-title">Heading</Label>
            <Input
              id="ebc-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS.title}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ebc-href">“View all” link</Label>
            <Input
              id="ebc-href"
              value={viewAllHref}
              onChange={(e) => setViewAllHref(e.target.value)}
              placeholder="/brands"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ebc-cta">“View all” label</Label>
            <Input
              id="ebc-cta"
              value={viewAllLabel}
              onChange={(e) => setViewAllLabel(e.target.value)}
              placeholder="Discover all brands"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label className="text-sm font-medium">Selected brands ({selected.length})</Label>
            <Button type="button" variant="outline" size="sm" onClick={clearSelection}>
              Clear selection (show all with products)
            </Button>
          </div>
          {selected.length === 0 ? (
            <p className="rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground">
              No brands selected — the storefront will list every brand that has stock.
            </p>
          ) : (
            <ul className="space-y-1.5 rounded-md border bg-muted/20 p-2">
              {selected.map((b, index) => (
                <li
                  key={b.id}
                  className="flex items-center gap-2 rounded-sm bg-background px-2 py-1.5 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate font-medium">{b.name}</span>
                  <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
                    /brand/{b.slug}
                  </span>
                  <div className="flex shrink-0 gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label="Move up"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label="Move down"
                      disabled={index === selected.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      aria-label="Remove"
                      onClick={() => removeAt(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="ebc-search">Add brands</Label>
          <Input
            id="ebc-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or slug…"
          />
          <div className="max-h-56 overflow-y-auto rounded-md border">
            {filteredBrands.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No brands match.</p>
            ) : (
              <ul className="divide-y">
                {filteredBrands.map((b) => {
                  const checked = brandIds.includes(b.id)
                  return (
                    <li key={b.id} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted/40">
                      <input
                        type="checkbox"
                        id={`ebc-brand-${b.id}`}
                        checked={checked}
                        onChange={() => toggle(b.id)}
                        className="h-4 w-4 shrink-0 rounded border"
                      />
                      <label htmlFor={`ebc-brand-${b.id}`} className="min-w-0 flex-1 cursor-pointer">
                        <span className="font-medium">{b.name}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{b.slug}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
          {message && <span className="text-sm text-emerald-700">{message}</span>}
          {error && <span className="text-sm text-destructive">{error}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
