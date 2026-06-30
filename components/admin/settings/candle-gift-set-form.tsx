'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { ArrowDown, ArrowUp, Plus, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { CandleGiftSetConfig } from '@/lib/candle-gift-set-config'
import {
  CANDLE_GIFT_SET_REQUIRED_QTY,
  DEFAULT_CANDLE_GIFT_SET_PRICE_LEK,
} from '@/lib/candle-gift-set-config'

type AdminProductLite = {
  id: string
  name: string
  brand: string
  slug: string
  image?: string
  status?: string
}

export function CandleGiftSetForm({ initialConfig }: { initialConfig: CandleGiftSetConfig }) {
  const [enabled, setEnabled] = useState(initialConfig.enabled)
  const [productIds, setProductIds] = useState<string[]>(initialConfig.productIds)
  const [requiredQuantity, setRequiredQuantity] = useState(String(initialConfig.requiredQuantity))
  const [bundlePriceLek, setBundlePriceLek] = useState(String(initialConfig.bundlePriceLek))
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [allProducts, setAllProducts] = useState<AdminProductLite[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void fetch('/api/admin/products')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('fetch_failed'))))
      .then((rows: AdminProductLite[]) => {
        if (!cancelled) setAllProducts(rows)
      })
      .catch(() => {
        if (!cancelled) setLoadError('Could not load products.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const productIndex = useMemo(() => {
    const map = new Map<string, AdminProductLite>()
    for (const p of allProducts ?? []) map.set(p.id, p)
    return map
  }, [allProducts])

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const qty = Number(requiredQuantity)
    const price = Number(bundlePriceLek)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candleGiftSet: {
            enabled,
            productIds,
            requiredQuantity: Number.isFinite(qty) ? qty : CANDLE_GIFT_SET_REQUIRED_QTY,
            bundlePriceLek: Number.isFinite(price) ? price : DEFAULT_CANDLE_GIFT_SET_PRICE_LEK,
          },
        }),
      })
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null
        setError(j?.error ?? 'Could not save')
        return
      }
      const data = (await res.json()) as { candleGiftSet?: CandleGiftSetConfig }
      if (data.candleGiftSet) {
        setEnabled(data.candleGiftSet.enabled)
        setProductIds(data.candleGiftSet.productIds)
        setRequiredQuantity(String(data.candleGiftSet.requiredQuantity))
        setBundlePriceLek(String(data.candleGiftSet.bundlePriceLek))
      }
      setMessage('Candle gift set settings saved.')
    } catch {
      setError('Could not save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle className="text-base">Candle gift set promo</CardTitle>
        <CardDescription>
          Choose which candle products count toward the gift set. When a customer has 1–2 eligible
          units in the cart (including quantity on the same product), the storefront shows a notice
          to add more for the bundle price. Edit customer-facing copy under Admin → Translations
          (keys <code className="text-xs">sf.candle_gift_set.*</code>).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between gap-4 rounded-md border p-4">
          <div>
            <Label htmlFor="cgs-enabled">Enable promo</Label>
            <p className="text-xs text-muted-foreground">
              Show gift-set notices on product pages, cart drawer, and cart page.
            </p>
          </div>
          <Switch id="cgs-enabled" checked={enabled} onCheckedChange={setEnabled} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="cgs-qty">Candles required per set</Label>
            <Input
              id="cgs-qty"
              type="number"
              min={1}
              max={12}
              value={requiredQuantity}
              onChange={(e) => setRequiredQuantity(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cgs-price">Bundle price (Lek)</Label>
            <Input
              id="cgs-price"
              type="number"
              min={0}
              value={bundlePriceLek}
              onChange={(e) => setBundlePriceLek(e.target.value)}
            />
          </div>
        </div>

        <ProductIdPicker
          productIds={productIds}
          onChange={setProductIds}
          allProducts={allProducts}
          productIndex={productIndex}
          loadError={loadError}
        />

        {error && <p className="text-sm text-destructive">{error}</p>}
        {message && <p className="text-sm text-green-700">{message}</p>}

        <Button type="button" onClick={() => void save()} disabled={saving}>
          {saving ? 'Saving…' : 'Save candle gift set'}
        </Button>
      </CardContent>
    </Card>
  )
}

function ProductIdPicker({
  productIds,
  onChange,
  allProducts,
  productIndex,
  loadError,
}: {
  productIds: string[]
  onChange: (ids: string[]) => void
  allProducts: AdminProductLite[] | null
  productIndex: Map<string, AdminProductLite>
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

  const remove = (id: string) => onChange(productIds.filter((x) => x !== id))

  const move = (id: string, dir: -1 | 1) => {
    const idx = productIds.indexOf(id)
    const target = idx + dir
    if (idx < 0 || target < 0 || target >= productIds.length) return
    const copy = productIds.slice()
    ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
    onChange(copy)
  }

  return (
    <div className="space-y-2">
      <Label>Eligible candle products</Label>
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
              allProducts ? 'Search products by name, brand, or slug…' : 'Loading products…'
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
        {loadError && <p className="mt-1 text-xs text-destructive">{loadError}</p>}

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
      </div>

      {productIds.length === 0 ? (
        <div className="rounded-md border border-dashed py-6 text-center text-xs text-muted-foreground">
          No products selected yet.
        </div>
      ) : (
        <ul className="space-y-1.5">
          {productIds.map((id, idx) => {
            const p = productIndex.get(id)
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
                    {p?.name ?? (
                      <span className="italic text-muted-foreground">Unknown ({id})</span>
                    )}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{p?.brand ?? '—'}</p>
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
                    className="h-7 w-7"
                    onClick={() => remove(id)}
                    aria-label="Remove"
                  >
                    <X className="h-3.5 w-3.5" />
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
