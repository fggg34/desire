'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  type CatalogFacetConfig,
  type CatalogFacetSectionId,
} from '@/lib/catalog-facet-config'

type AttributeOption = { slug: string; name: string }

function buildInitialVisibleOrder(opts: AttributeOption[], cfg: CatalogFacetConfig): string[] {
  const hidden = new Set(cfg.hiddenAttributeSlugs.map((s) => s.toLowerCase()))
  const preferred = cfg.attributeOrder.map((s) => s.toLowerCase())
  const visible = opts.filter((o) => !hidden.has(o.slug.toLowerCase()))
  const seen = new Set<string>()
  const out: string[] = []
  for (const p of preferred) {
    const m = visible.find((o) => o.slug.toLowerCase() === p)
    if (m && !seen.has(m.slug.toLowerCase())) {
      seen.add(m.slug.toLowerCase())
      out.push(m.slug)
    }
  }
  for (const o of visible) {
    if (!seen.has(o.slug.toLowerCase())) out.push(o.slug)
  }
  return out
}

const SECTION_LABEL: Record<CatalogFacetSectionId, string> = {
  price: 'Price range',
  attributes: 'Product attributes (filters from product data)',
  brands: 'Brands',
  categories: 'Categories',
  availability: 'Availability (in stock / on sale)',
}

export function CatalogFacetForm({
  initialConfig,
  attributeOptions,
}: {
  initialConfig: CatalogFacetConfig
  attributeOptions: AttributeOption[]
}) {
  const slugCanon = useMemo(
    () => new Map(attributeOptions.map((o) => [o.slug.toLowerCase(), o.slug])),
    [attributeOptions]
  )

  const [sectionOrder, setSectionOrder] = useState<CatalogFacetSectionId[]>(() => [
    ...initialConfig.sectionOrder,
  ])
  const [hiddenSlugs, setHiddenSlugs] = useState<Set<string>>(() => {
    return new Set(initialConfig.hiddenAttributeSlugs.map((s) => s.toLowerCase()))
  })
  const [visibleOrder, setVisibleOrder] = useState<string[]>(() =>
    buildInitialVisibleOrder(attributeOptions, initialConfig)
  )
  const [hiddenSectionIds, setHiddenSectionIds] = useState<Set<CatalogFacetSectionId>>(
    () => new Set(initialConfig.hiddenSectionIds)
  )
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const moveSection = (id: CatalogFacetSectionId, dir: -1 | 1) => {
    setSectionOrder((rows) => {
      const i = rows.indexOf(id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= rows.length) return rows
      const next = [...rows]
      const t = next[i]!
      next[i] = next[j]!
      next[j] = t
      return next
    })
  }

  const applyToggle = (slug: string) => {
    const k = slug.toLowerCase()
    setHiddenSlugs((prevHidden) => {
      const nextHidden = new Set(prevHidden)
      const wasHidden = nextHidden.has(k)
      if (wasHidden) nextHidden.delete(k)
      else nextHidden.add(k)

      setVisibleOrder((prevOrder) => {
        if (wasHidden) {
          if (prevOrder.some((s) => s.toLowerCase() === k)) return prevOrder
          return [...prevOrder, slugCanon.get(k) ?? slug]
        }
        return prevOrder.filter((s) => s.toLowerCase() !== k)
      })

      return nextHidden
    })
  }

  const moveAttribute = (slug: string, dir: -1 | 1) => {
    setVisibleOrder((rows) => {
      const i = rows.findIndex((s) => s.toLowerCase() === slug.toLowerCase())
      const j = i + dir
      if (i < 0 || j < 0 || j >= rows.length) return rows
      const next = [...rows]
      const t = next[i]!
      next[i] = next[j]!
      next[j] = t
      return next
    })
  }

  const toggleSectionInFilters = (id: CatalogFacetSectionId) => {
    setHiddenSectionIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const visibleAttributeRows = useMemo(() => {
    return visibleOrder
      .map((s) => attributeOptions.find((o) => o.slug.toLowerCase() === s.toLowerCase()))
      .filter((o): o is AttributeOption => Boolean(o))
  }, [visibleOrder, attributeOptions])

  const hiddenAttributeRows = useMemo(() => {
    return [...attributeOptions]
      .filter((o) => hiddenSlugs.has(o.slug.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  }, [attributeOptions, hiddenSlugs])

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    try {
      const attributeOrder = visibleOrder.map((s) => slugCanon.get(s.toLowerCase()) ?? s)
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogFacetConfig: {
            sectionOrder,
            hiddenAttributeSlugs: [...hiddenSlugs],
            attributeOrder,
            hiddenSectionIds: [...hiddenSectionIds],
          },
        }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => null)
        setError((j && j.error) || 'Could not save')
        return
      }
      setMessage('Catalog filters saved.')
    } catch {
      setError('Could not save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-serif text-xl">Shop & archive filters</CardTitle>
        <CardDescription>
          Control the order of filter sections on /shop, category archives, and brand archives. Hide
          whole sections or individual attribute filters you do not want customers to see.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div>
          <h3 className="text-sm font-semibold">Filter section order</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Blocks appear in this order in the sidebar and mobile filter drawer. Uncheck to hide a
            whole section (same idea as product attributes below).
          </p>
          <ul className="mt-3 space-y-2">
            {sectionOrder.map((id) => {
              const enabled = !hiddenSectionIds.has(id)
              return (
                <li
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => toggleSectionInFilters(id)}
                      className="rounded border-input"
                    />
                    <span className="font-medium">{SECTION_LABEL[id]}</span>
                  </label>
                  <span className="flex gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      aria-label="Move up"
                      onClick={() => moveSection(id, -1)}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      aria-label="Move down"
                      onClick={() => moveSection(id, 1)}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Product attribute filters</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Based on keys in your published product data. Uncheck to hide a filter; use arrows to
            order visible attributes.
          </p>
          {attributeOptions.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No attributes found yet — add product attributes in the catalogue first.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {visibleAttributeRows.map((opt) => (
                <li
                  key={opt.slug}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked
                      onChange={() => applyToggle(opt.slug)}
                      className="rounded border-input"
                    />
                    <span className="truncate">
                      <span className="font-medium">{opt.name}</span>
                      <span className="ml-2 font-mono text-xs text-muted-foreground">
                        {opt.slug}
                      </span>
                    </span>
                  </label>
                  <span className="flex gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      aria-label="Move attribute up"
                      onClick={() => moveAttribute(opt.slug, -1)}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      aria-label="Move attribute down"
                      onClick={() => moveAttribute(opt.slug, 1)}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </span>
                </li>
              ))}
              {hiddenAttributeRows.map((opt) => (
                <li
                  key={opt.slug}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={false}
                      onChange={() => applyToggle(opt.slug)}
                      className="rounded border-input"
                    />
                    <span className="truncate">
                      <span className="font-medium">{opt.name}</span>
                      <span className="ml-2 font-mono text-xs text-muted-foreground">
                        {opt.slug}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
        {message && <p className="text-sm text-emerald-700">{message}</p>}

        <Button type="button" onClick={() => void save()} disabled={saving}>
          {saving ? 'Saving…' : 'Save catalog filters'}
        </Button>
      </CardContent>
    </Card>
  )
}
