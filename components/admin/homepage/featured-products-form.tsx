'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import {
  FEATURED_PRODUCTS_DEFAULTS,
  HOMEPAGE_SECTION_KEYS,
  type FeaturedProductsConfig,
  type FeaturedProductsSource,
  type FeaturedProductsTab,
} from '@/lib/homepage-sections'

/**
 * Admin form for the "Featured products" tabbed carousel at the top of the
 * homepage. Each tab is independently configurable:
 *
 *   label          — the tab's text
 *   viewAllLabel   — CTA text for the link (e.g. "View all", "Shop the edit")
 *   viewAllHref    — where that link goes
 *   source      — either a brand (auto-filled) or a hand-picked product list
 *
 * The product picker loads the admin /api/admin/products list once and keeps
 * it in memory; filtering + selection is all client-side from there.
 */

type BrandLite = { slug: string; name: string }

type AdminProductLite = {
  id: string
  name: string
  slug: string
  brand: string
  image: string
  status: 'draft' | 'published'
}

type TabRow = {
  _id: string
  label: string
  viewAllLabel: string
  viewAllHref: string
  sourceType: 'brand' | 'manual'
  brandSlug: string
  brandLimit: number
  productIds: string[]
}

let rowCounter = 0
function uid(prefix: string) {
  rowCounter += 1
  return `${prefix}_${Date.now().toString(36)}_${rowCounter}`
}

function toRow(tab: FeaturedProductsTab): TabRow {
  const src = tab.source
  if (src.type === 'manual') {
    return {
      _id: uid('t'),
      label: tab.label,
      viewAllLabel: tab.viewAllLabel,
      viewAllHref: tab.viewAllHref,
      sourceType: 'manual',
      brandSlug: '',
      brandLimit: 8,
      productIds: [...src.productIds],
    }
  }
  return {
    _id: uid('t'),
    label: tab.label,
    viewAllLabel: tab.viewAllLabel,
    viewAllHref: tab.viewAllHref,
    sourceType: 'brand',
    brandSlug: src.brandSlug,
    brandLimit: src.limit,
    productIds: [],
  }
}

function rowToTab(row: TabRow): FeaturedProductsTab {
  const source: FeaturedProductsSource =
    row.sourceType === 'manual'
      ? { type: 'manual', productIds: row.productIds }
      : {
          type: 'brand',
          brandSlug: row.brandSlug.trim(),
          limit: row.brandLimit,
        }
  return {
    label: row.label.trim(),
    viewAllLabel: row.viewAllLabel.trim() || 'View all',
    viewAllHref: row.viewAllHref.trim() || '/shop',
    source,
  }
}

function emptyRow(): TabRow {
  return {
    _id: uid('t'),
    label: '',
    viewAllLabel: 'View all',
    viewAllHref: '/shop',
    sourceType: 'brand',
    brandSlug: '',
    brandLimit: 8,
    productIds: [],
  }
}

export function FeaturedProductsForm({
  initialConfig,
  initialEnabled,
  brands,
}: {
  initialConfig: FeaturedProductsConfig
  initialEnabled: boolean
  brands: BrandLite[]
}) {
  const [enabled, setEnabled] = useState(initialEnabled)
  const [tabs, setTabs] = useState<TabRow[]>(() =>
    initialConfig.tabs.length > 0
      ? initialConfig.tabs.map(toRow)
      : FEATURED_PRODUCTS_DEFAULTS.tabs.map(toRow)
  )
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Load the master product list once for the manual picker.
  const [allProducts, setAllProducts] = useState<AdminProductLite[] | null>(null)
  const [productsError, setProductsError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/admin/products', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((rows: AdminProductLite[]) => {
        if (cancelled) return
        setAllProducts(
          rows.map((r) => ({
            id: r.id,
            name: r.name,
            slug: r.slug,
            brand: r.brand,
            image: r.image,
            status: r.status,
          }))
        )
      })
      .catch(() => {
        if (!cancelled) setProductsError('Could not load products.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const productIndex = useMemo(() => {
    if (!allProducts) return null
    return new Map(allProducts.map((p) => [p.id, p]))
  }, [allProducts])

  const updateTab = (id: string, patch: Partial<TabRow>) => {
    setTabs((prev) => prev.map((t) => (t._id === id ? { ...t, ...patch } : t)))
  }

  const addTab = () => setTabs((prev) => [...prev, emptyRow()])

  const removeTab = (id: string) => {
    setTabs((prev) => prev.filter((t) => t._id !== id))
  }

  const moveTab = (id: string, dir: -1 | 1) => {
    setTabs((prev) => {
      const idx = prev.findIndex((t) => t._id === id)
      const target = idx + dir
      if (idx < 0 || target < 0 || target >= prev.length) return prev
      const copy = prev.slice()
      ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
      return copy
    })
  }

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const payload = {
      enabled,
      data: {
        tabs: tabs
          .map(rowToTab)
          .filter((t) => t.label.length > 0),
      },
    }
    const res = await fetch(
      `/api/admin/homepage-sections/${HOMEPAGE_SECTION_KEYS.featuredProducts}`,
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
      data: FeaturedProductsConfig
    }
    setEnabled(data.enabled)
    setTabs(data.data.tabs.length > 0 ? data.data.tabs.map(toRow) : [emptyRow()])
    setMessage('Saved. Homepage updated.')
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
        <div>
          <CardTitle className="text-base">Featured products (tabs)</CardTitle>
          <CardDescription>
            Top-of-page product carousel. Add tabs and either auto-fill each one from a brand
            or hand-pick the products yourself.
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
        {tabs.length === 0 && (
          <div className="rounded-md border border-dashed py-8 text-center text-sm text-muted-foreground">
            No tabs yet. Add one below.
          </div>
        )}

        {tabs.map((row, idx) => (
          <Card key={row._id} className="border-dashed">
            <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
              <div className="flex min-w-0 items-center gap-2">
                <GripVertical
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <div className="min-w-0">
                  <CardTitle className="text-sm">
                    Tab {idx + 1}
                    {row.label ? ` — ${row.label}` : ''}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {row.sourceType === 'manual'
                      ? `${row.productIds.length} hand-picked product${
                          row.productIds.length === 1 ? '' : 's'
                        }`
                      : row.brandSlug
                      ? `Auto-filled from brand: ${row.brandSlug}`
                      : 'No brand selected'}
                  </CardDescription>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={idx === 0}
                  onClick={() => moveTab(row._id, -1)}
                  aria-label="Move up"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={idx === tabs.length - 1}
                  onClick={() => moveTab(row._id, 1)}
                  aria-label="Move down"
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 text-destructive"
                  onClick={() => removeTab(row._id)}
                  aria-label="Remove tab"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor={`fp-label-${row._id}`}>Tab title</Label>
                  <Input
                    id={`fp-label-${row._id}`}
                    value={row.label}
                    onChange={(e) => updateTab(row._id, { label: e.target.value })}
                    placeholder="The Favorites"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`fp-cta-${row._id}`}>Button / link text</Label>
                  <Input
                    id={`fp-cta-${row._id}`}
                    value={row.viewAllLabel}
                    onChange={(e) =>
                      updateTab(row._id, { viewAllLabel: e.target.value })
                    }
                    placeholder="View all"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`fp-href-${row._id}`}>Link URL</Label>
                  <Input
                    id={`fp-href-${row._id}`}
                    value={row.viewAllHref}
                    onChange={(e) =>
                      updateTab(row._id, { viewAllHref: e.target.value })
                    }
                    placeholder="/shop?sort=newest"
                  />
                </div>
              </div>

              {/* Source selector */}
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Product source
                </Label>
                <div className="flex flex-wrap gap-2">
                  <SourceToggle
                    active={row.sourceType === 'brand'}
                    onClick={() => updateTab(row._id, { sourceType: 'brand' })}
                    label="Auto-fill from brand"
                    description="Newest products from the selected brand"
                  />
                  <SourceToggle
                    active={row.sourceType === 'manual'}
                    onClick={() => updateTab(row._id, { sourceType: 'manual' })}
                    label="Hand-pick products"
                    description="Choose specific products, in order"
                  />
                </div>
              </div>

              {row.sourceType === 'brand' ? (
                <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
                  <div className="space-y-1.5">
                    <Label htmlFor={`fp-brand-${row._id}`}>Brand</Label>
                    <select
                      id={`fp-brand-${row._id}`}
                      value={row.brandSlug}
                      onChange={(e) =>
                        updateTab(row._id, { brandSlug: e.target.value })
                      }
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="">— Select brand —</option>
                      {brands.map((b) => (
                        <option key={b.slug} value={b.slug}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`fp-limit-${row._id}`}>Max products</Label>
                    <Input
                      id={`fp-limit-${row._id}`}
                      type="number"
                      min={2}
                      max={24}
                      value={row.brandLimit}
                      onChange={(e) =>
                        updateTab(row._id, {
                          brandLimit: Math.min(
                            24,
                            Math.max(2, Number(e.target.value) || 8)
                          ),
                        })
                      }
                    />
                  </div>
                </div>
              ) : (
                <ManualProductPicker
                  productIds={row.productIds}
                  onChange={(ids) => updateTab(row._id, { productIds: ids })}
                  allProducts={allProducts}
                  productIndex={productIndex}
                  loadError={productsError}
                />
              )}
            </CardContent>
          </Card>
        ))}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            className="gap-2"
            onClick={addTab}
          >
            <Plus className="h-4 w-4" />
            Add tab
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

function SourceToggle({
  active,
  onClick,
  label,
  description,
}: {
  active: boolean
  onClick: () => void
  label: string
  description: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-1 min-w-[200px] flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left transition-colors',
        active
          ? 'border-foreground bg-foreground/5'
          : 'border-input hover:border-foreground/40'
      )}
    >
      <span className="text-sm font-medium">{label}</span>
      <span className="text-xs text-muted-foreground">{description}</span>
    </button>
  )
}

/**
 * Hand-picked product list editor: a searchable chooser for adding products,
 * plus a reorderable list of the currently selected ones.
 */
function ManualProductPicker({
  productIds,
  onChange,
  allProducts,
  productIndex,
  loadError,
}: {
  productIds: string[]
  onChange: (ids: string[]) => void
  allProducts: AdminProductLite[] | null
  productIndex: Map<string, AdminProductLite> | null
  loadError: string | null
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  const selectedSet = useMemo(() => new Set(productIds), [productIds])

  const suggestions = useMemo(() => {
    if (!allProducts) return []
    const q = query.trim().toLowerCase()
    const pool = allProducts.filter((p) => !selectedSet.has(p.id))
    if (!q) return pool.slice(0, 20)
    return pool
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
      )
      .slice(0, 20)
  }, [allProducts, query, selectedSet])

  const add = (id: string) => {
    if (selectedSet.has(id)) return
    onChange([...productIds, id])
    setQuery('')
  }

  const remove = (id: string) => {
    onChange(productIds.filter((x) => x !== id))
  }

  const move = (id: string, dir: -1 | 1) => {
    const idx = productIds.indexOf(id)
    const target = idx + dir
    if (idx < 0 || target < 0 || target >= productIds.length) return
    const copy = productIds.slice()
    ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
    onChange(copy)
  }

  return (
    <div className="space-y-3">
      {/* Search box + suggestions */}
      <div className="relative">
        <div className="flex items-center gap-2 rounded-md border border-input bg-background px-2">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            placeholder={
              allProducts
                ? 'Search products by name, brand, or slug…'
                : 'Loading products…'
            }
            disabled={!allProducts}
            className="h-9 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:opacity-50"
          />
          {query && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setQuery('')}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Clear"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {loadError && (
          <p className="mt-1 text-xs text-destructive">{loadError}</p>
        )}

        {open && allProducts && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-md border border-input bg-background shadow-md">
            {suggestions.map((p) => (
              <button
                key={p.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault()
                  add(p.id)
                }}
                className="flex w-full items-center gap-3 border-b border-border/60 px-3 py-2 text-left text-sm transition-colors last:border-0 hover:bg-muted/50"
              >
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-muted">
                  {p.image && (
                    <Image
                      src={p.image}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="40px"
                      unoptimized
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {p.brand}
                    {p.status === 'draft' ? ' · Draft' : ''}
                  </p>
                </div>
                <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            ))}
          </div>
        )}
        {open && allProducts && query && suggestions.length === 0 && (
          <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded-md border border-input bg-background px-3 py-2 text-xs text-muted-foreground shadow-md">
            No products match “{query}”.
          </div>
        )}
      </div>

      {/* Selected list */}
      {productIds.length === 0 ? (
        <div className="rounded-md border border-dashed py-6 text-center text-xs text-muted-foreground">
          No products selected yet. Use the search above to add some.
        </div>
      ) : (
        <ul className="space-y-1.5">
          {productIds.map((id, idx) => {
            const p = productIndex?.get(id)
            return (
              <li
                key={id}
                className="flex items-center gap-2 rounded-md border bg-background p-2"
              >
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-muted">
                  {p?.image && (
                    <Image
                      src={p.image}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="40px"
                      unoptimized
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {p?.name ?? <span className="italic text-muted-foreground">
                      Unknown product ({id})
                    </span>}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {p?.brand ?? '—'}
                    {p?.status === 'draft' ? ' · Draft' : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    disabled={idx === 0}
                    onClick={() => move(id, -1)}
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    disabled={idx === productIds.length - 1}
                    onClick={() => move(id, 1)}
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-7 w-7 text-destructive"
                    onClick={() => remove(id)}
                    aria-label="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
