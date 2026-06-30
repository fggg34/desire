'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import type { Product } from '@/lib/data'
import { getCatalogFacets, type CatalogFacets } from '@/lib/catalog'
import {
  DEFAULT_CATALOG_FACET_CONFIG,
  type CatalogFacetConfig,
} from '@/lib/catalog-facet-config'
import { ProductCard } from '@/components/product-card'
import { CatalogFilters, type CatalogScopeType } from '@/components/catalog-filters'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  CatalogArchiveIntro,
  type CatalogArchiveIntroProps,
} from '@/components/catalog-archive-intro'
import { cn } from '@/lib/utils'
import { productBrandSlug } from '@/lib/brand-slug'
import { useT } from '@/lib/i18n/use-t'

type CatalogScope = {
  type: CatalogScopeType
  /** If the scope pins a brand or category, this is its slug. */
  slug?: string
  title?: string
}

type CatalogViewProps = {
  products: Product[]
  facets: CatalogFacets
  scope: CatalogScope
  /** Title + description block above filters and product grid */
  archiveIntro?: CatalogArchiveIntroProps | null
  facetConfig?: CatalogFacetConfig
}

type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'newest'

const PAGE_SIZE = 24

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

function readMulti(params: URLSearchParams, key: string): string[] {
  const raw = params.getAll(key)
  if (raw.length > 1) return raw.filter(Boolean)
  if (raw.length === 1) {
    return raw[0]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }
  return []
}

function getMinPrice(p: Product) {
  let min = Number.POSITIVE_INFINITY
  for (const v of p.variants) if (v.price < min) min = v.price
  return Number.isFinite(min) ? min : 0
}

export function CatalogView({
  products,
  facets,
  scope,
  archiveIntro,
  facetConfig = DEFAULT_CATALOG_FACET_CONFIG,
}: CatalogViewProps) {
  const t = useT()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const q = (searchParams.get('q') ?? '').trim().toLowerCase()
  const brandFilters = readMulti(searchParams, 'brand')
  const categoryFilters = readMulti(searchParams, 'category')
  const priceRaw = searchParams.get('price') ?? ''
  const [priceLo, priceHi] = priceRaw.split('-').map((n) => (n ? Number(n) : NaN))
  /** Shop/category archive intros: availability filters are hidden; URL flags are ignored too. */
  const hideAvailabilityFilters = Boolean(archiveIntro)
  const inStockOnly = !hideAvailabilityFilters && searchParams.get('in-stock') === '1'
  const onSaleOnly = !hideAvailabilityFilters && searchParams.get('on-sale') === '1'
  const sortParam = (searchParams.get('sort') as SortKey) || 'featured'
  /** Category/shop archives + brand pages: search toolbar, no sort UI; always featured order. */
  const archiveStyleToolbar = Boolean(archiveIntro) || scope.type === 'brand'
  const sort: SortKey = archiveStyleToolbar ? 'featured' : sortParam

  // Build per-attribute filter sets from URL (`attr.{slug}`), independent of facet lists so
  // deep links and refinements still apply when live facets omit an attribute.
  const attrFilters = useMemo(() => {
    const out = new Map<string, Set<string>>()
    const keys = new Set<string>()
    searchParams.forEach((_, k) => {
      if (k.startsWith('attr.')) keys.add(k)
    })
    for (const key of keys) {
      const slug = key.slice('attr.'.length)
      if (!slug) continue
      const vals = readMulti(searchParams, key)
      if (vals.length) out.set(slug, new Set(vals))
    }
    return out
  }, [searchParams])

  const filtered = useMemo(() => {
    const attrIndex = new Map(facets.attributes.map((a) => [a.slug, a]))

    const result = products.filter((p) => {
      if (q) {
        const hay = [p.name, p.brand, p.shortDescription, ...(p.tags ?? [])]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }

      if (brandFilters.length && !brandFilters.includes(productBrandSlug(p))) return false

      if (categoryFilters.length && !categoryFilters.includes(p.category)) return false

      if (inStockOnly && !p.variants.some((v) => v.inStock)) return false
      if (onSaleOnly && !(p.discountPercentage && p.discountPercentage > 0)) return false

      if (Number.isFinite(priceLo) || Number.isFinite(priceHi)) {
        const lo = Number.isFinite(priceLo) ? priceLo : facets.priceRange.min
        const hi = Number.isFinite(priceHi) ? priceHi : facets.priceRange.max
        const matchPrice = p.variants.some((v) => v.price >= lo && v.price <= hi)
        if (!matchPrice) return false
      }

      if (attrFilters.size) {
        for (const [attrSlug, wanted] of attrFilters.entries()) {
          const attrDef = attrIndex.get(attrSlug)
          if (!attrDef) continue
          const productValues = p.productAttrs?.[attrDef.name] ?? []
          const productTermSlugs = productValues.map(slugify)
          const match = productTermSlugs.some((slug) => wanted.has(slug))
          if (!match) return false
        }
      }

      return true
    })

    switch (sort) {
      case 'price-asc':
        result.sort((a, b) => getMinPrice(a) - getMinPrice(b))
        break
      case 'price-desc':
        result.sort((a, b) => getMinPrice(b) - getMinPrice(a))
        break
      case 'newest':
        result.sort((a, b) => Number(b.isNew ?? false) - Number(a.isNew ?? false))
        break
      case 'featured':
      default:
        // Keep incoming order (DB updatedAt desc); prefer bestsellers/new up top within stable order.
        result.sort(
          (a, b) =>
            Number(b.isBestseller ?? false) - Number(a.isBestseller ?? false) ||
            Number(b.isNew ?? false) - Number(a.isNew ?? false)
        )
    }
    return result
  }, [
    products,
    facets.attributes,
    facets.priceRange.min,
    facets.priceRange.max,
    q,
    brandFilters,
    categoryFilters,
    priceLo,
    priceHi,
    inStockOnly,
    onSaleOnly,
    attrFilters,
    sort,
  ])

  /** Facet options reflect the current result set; if nothing matches, fall back to page scope so users can adjust. */
  const filterFacets = useMemo(() => {
    if (filtered.length === 0) return facets
    return getCatalogFacets(filtered)
  }, [filtered, facets])

  const visible = filtered.slice(0, visibleCount)

  const setSort = useCallback(
    (value: SortKey) => {
      const next = new URLSearchParams(searchParams.toString())
      if (value === 'featured') next.delete('sort')
      else next.set('sort', value)
      router.replace(`${pathname}${next.toString() ? `?${next.toString()}` : ''}`, {
        scroll: false,
      })
    },
    [router, pathname, searchParams]
  )

  const setSearchQuery = useCallback(
    (value: string) => {
      const next = new URLSearchParams(searchParams.toString())
      const trimmed = value.trim()
      if (trimmed) next.set('q', trimmed)
      else next.delete('q')
      router.replace(`${pathname}${next.toString() ? `?${next.toString()}` : ''}`, {
        scroll: false,
      })
    },
    [router, pathname, searchParams]
  )

  const removeChip = (mutator: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams.toString())
    mutator(next)
    router.replace(`${pathname}${next.toString() ? `?${next.toString()}` : ''}`, {
      scroll: false,
    })
  }

  // Build chips for active filters
  const chips: Array<{ key: string; label: string; onRemove: () => void }> = []

  for (const b of brandFilters) {
    const name = facets.brands.find((x) => x.slug === b)?.name ?? b
    chips.push({
      key: `brand-${b}`,
      label: name,
      onRemove: () =>
        removeChip((next) => {
          const cur = readMulti(next, 'brand').filter((x) => x !== b)
          next.delete('brand')
          if (cur.length) next.set('brand', cur.join(','))
        }),
    })
  }
  for (const c of categoryFilters) {
    const name = facets.categories.find((x) => x.slug === c)?.name ?? c
    chips.push({
      key: `cat-${c}`,
      label: name,
      onRemove: () =>
        removeChip((next) => {
          const cur = readMulti(next, 'category').filter((x) => x !== c)
          next.delete('category')
          if (cur.length) next.set('category', cur.join(','))
        }),
    })
  }
  for (const [attrSlug, set] of attrFilters.entries()) {
    const attrDef = facets.attributes.find((a) => a.slug === attrSlug)
    for (const t of set) {
      const name = attrDef?.terms.find((x) => x.slug === t)?.name ?? t
      chips.push({
        key: `${attrSlug}-${t}`,
        label: `${attrDef?.name ?? attrSlug}: ${name}`,
        onRemove: () =>
          removeChip((next) => {
            const cur = readMulti(next, `attr.${attrSlug}`).filter((x) => x !== t)
            next.delete(`attr.${attrSlug}`)
            if (cur.length) next.set(`attr.${attrSlug}`, cur.join(','))
          }),
      })
    }
  }
  if (priceRaw) {
    chips.push({
      key: 'price',
      label: `${t('sf.catalog.price')} ${priceRaw.replace('-', ' – ')} Lek`,
      onRemove: () => removeChip((next) => next.delete('price')),
    })
  }
  if (inStockOnly) {
    chips.push({
      key: 'in-stock',
      label: t('sf.catalog.in_stock'),
      onRemove: () => removeChip((next) => next.delete('in-stock')),
    })
  }
  if (onSaleOnly) {
    chips.push({
      key: 'on-sale',
      label: t('sf.catalog.on_sale'),
      onRemove: () => removeChip((next) => next.delete('on-sale')),
    })
  }

  return (
    <div className="w-full px-[15px] md:px-10 lg:px-14 py-10 md:py-14">
      {archiveIntro ? (
        <CatalogArchiveIntro {...archiveIntro} hideDescription={scope.type === 'category'} />
      ) : null}
      <div className="grid grid-cols-1 gap-10 md:grid-cols-[240px_1fr] md:gap-10 lg:gap-12">
        {/* Desktop sidebar */}
        <aside className="hidden md:block">
          <div className="sticky top-24">
            <CatalogFilters
              facets={filterFacets}
              scopeType={scope.type}
              hideAvailability={hideAvailabilityFilters}
              facetConfig={facetConfig}
            />
          </div>
        </aside>

        {/* Main column */}
        <section>
          {/* Toolbar */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
            <div className="flex w-full items-center justify-between gap-3 md:block md:w-auto md:shrink-0">
              <div className="flex min-w-0 flex-1 flex-col justify-center md:flex-none md:w-auto">
                {scope.title && !archiveIntro && scope.type !== 'brand' && (
                  <p className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
                    {scope.title}
                  </p>
                )}
                <p
                  className={cn(
                    'text-[13px] text-muted-foreground',
                    !archiveIntro && scope.title && scope.type !== 'brand' && 'mt-1'
                  )}
                >
                  {filtered.length}{' '}
                  {filtered.length === 1
                    ? t('sf.catalog.product_singular')
                    : t('sf.catalog.product_plural')}
                  {q && (
                    <>
                      {' '}
                      {t('sf.catalog.matching')}{' '}
                      <span className="italic text-foreground">“{q}”</span>
                    </>
                  )}
                </p>
              </div>

              <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                <SheetTrigger asChild>
                  <button
                    type="button"
                    className="md:hidden inline-flex shrink-0 items-center gap-2 border border-foreground/25 px-4 py-2.5 text-[11px] uppercase tracking-[0.22em] font-medium hover:bg-[#490004] hover:text-background hover:border-[#490004] transition-colors"
                  >
                    <SlidersHorizontal size={14} strokeWidth={1.5} />
                    {t('sf.catalog.filters')}
                  </button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[320px] sm:w-[360px] overflow-y-auto p-6">
                  <SheetHeader className="p-0 mb-4">
                    <SheetTitle className="font-serif text-lg tracking-[0.18em] uppercase">
                      {t('sf.catalog.filters')}
                    </SheetTitle>
                  </SheetHeader>
                  <CatalogFilters
                    facets={filterFacets}
                    scopeType={scope.type}
                    variant="drawer"
                    hideAvailability={hideAvailabilityFilters}
                    facetConfig={facetConfig}
                    onAfterChange={() => {}}
                  />
                </SheetContent>
              </Sheet>
            </div>

            <div
              className={cn(
                'flex w-full min-w-0 flex-col gap-3 md:flex-row md:items-center md:gap-3',
                archiveStyleToolbar ? 'md:max-w-xl md:flex-1 md:justify-end' : 'md:w-auto md:flex-row'
              )}
            >
              {archiveStyleToolbar ? (
                <CatalogLiveSearch
                  initialValue={searchParams.get('q') ?? ''}
                  placeholder={t('sf.nav.search')}
                  onChange={setSearchQuery}
                  className="mt-0 w-full min-w-0 md:mt-0 md:max-w-md md:flex-1"
                />
              ) : (
                <label className="relative inline-flex w-full shrink-0 items-center gap-2 text-[11px] uppercase tracking-[0.22em] md:w-auto">
                  <span className="hidden text-muted-foreground sm:inline">{t('sf.catalog.sort')}</span>
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as SortKey)}
                    className="w-full cursor-pointer appearance-none border border-foreground/25 bg-background px-4 py-2.5 pr-8 text-[11px] uppercase tracking-[0.22em] focus:outline-none focus:ring-1 focus:ring-foreground md:w-auto"
                  >
                    {(['featured', 'price-asc', 'price-desc', 'newest'] as const).map((k) => (
                      <option key={k} value={k}>
                        {k === 'featured'
                          ? t('sf.catalog.sort_featured')
                          : k === 'price-asc'
                            ? t('sf.catalog.sort_price_asc')
                            : k === 'price-desc'
                              ? t('sf.catalog.sort_price_desc')
                              : t('sf.catalog.sort_newest')}
                      </option>
                    ))}
                  </select>
                  <svg
                    viewBox="0 0 12 8"
                    className="pointer-events-none absolute right-2.5 h-2 w-3 text-foreground"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M1 1l5 5 5-5" />
                  </svg>
                </label>
              )}
            </div>
          </div>

          {/* Chips */}
          {chips.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-2 border border-foreground/25 px-3 py-1.5 text-[10px] uppercase tracking-[0.22em] text-foreground hover:bg-[#490004] hover:text-background hover:border-[#490004] transition-colors"
                >
                  <span>{chip.label}</span>
                  <X size={11} strokeWidth={2} />
                </button>
              ))}
            </div>
          )}

          {/* Grid */}
          <div className="mt-10">
            {visible.length === 0 ? (
              <div className="border border-dashed border-foreground/20 py-24 text-center">
                <p className="font-serif text-xl">{t('sf.catalog.empty_title')}</p>
                <p className="mt-3 text-[13px] text-muted-foreground">
                  {t('sf.catalog.empty_sub')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
                {visible.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>

          {visibleCount < filtered.length && (
            <div className="mt-12 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className={cn(
                  'border border-foreground px-8 py-3.5 text-[11px] uppercase tracking-[0.28em] font-semibold',
                  'hover:bg-[#490004] hover:text-background hover:border-[#490004] transition-colors'
                )}
              >
                {t('sf.catalog.load_more')}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

type CatalogLiveSearchProps = {
  initialValue: string
  placeholder: string
  onChange: (value: string) => void
  /** e.g. toolbar: `className="mt-0 flex-1 min-w-0"` */
  className?: string
}

function CatalogLiveSearch({ initialValue, placeholder, onChange, className }: CatalogLiveSearchProps) {
  const [value, setValue] = useState(initialValue)
  const lastEmittedRef = useRef(initialValue)
  const initialRef = useRef(initialValue)

  // Keep input in sync when the URL changes externally (back/forward, chip remove, etc.)
  useEffect(() => {
    if (initialValue !== initialRef.current) {
      initialRef.current = initialValue
      setValue(initialValue)
      lastEmittedRef.current = initialValue
    }
  }, [initialValue])

  // Debounce URL updates while typing
  useEffect(() => {
    if (value === lastEmittedRef.current) return
    const handle = window.setTimeout(() => {
      lastEmittedRef.current = value
      onChange(value)
    }, 200)
    return () => window.clearTimeout(handle)
  }, [value, onChange])

  const clear = () => {
    setValue('')
    lastEmittedRef.current = ''
    onChange('')
  }

  return (
    <div className={cn('mt-5 md:mt-6', className)}>
      <label className="sr-only" htmlFor="catalog-page-search">
        {placeholder}
      </label>
      <div className="group relative w-full">
        <Search
          size={16}
          strokeWidth={1.6}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#1b1612]/55 transition-colors group-focus-within:text-[#490004]"
        />
        <input
          id="catalog-page-search"
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          className="h-12 w-full rounded-full border border-[#1b1612]/15 bg-[#edebde]/40 pl-11 pr-11 text-[13px] tracking-wide text-[#1b1612] placeholder:text-[#1b1612]/50 transition-colors focus:border-[#490004] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#490004]/15"
        />
        {value ? (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full text-[#1b1612]/55 transition-colors hover:bg-[#490004] hover:text-white"
          >
            <X size={13} strokeWidth={2} />
          </button>
        ) : null}
      </div>
    </div>
  )
}
