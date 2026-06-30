'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { Check, ChevronDown } from 'lucide-react'
import type { CatalogFacets } from '@/lib/catalog'
import {
  DEFAULT_CATALOG_FACET_CONFIG,
  orderCatalogFacetAttributes,
  type CatalogFacetConfig,
} from '@/lib/catalog-facet-config'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/use-t'

export type CatalogScopeType = 'all' | 'brand' | 'category'

type CatalogFiltersProps = {
  facets: CatalogFacets
  scopeType: CatalogScopeType
  /** Render as inline (sidebar) or inside a mobile drawer body. */
  variant?: 'sidebar' | 'drawer'
  onAfterChange?: () => void
  /** Hide in-stock / on-sale (e.g. shop & category archive pages). */
  hideAvailability?: boolean
  /** From Admin → Settings: section order, attribute order, hidden attributes. */
  facetConfig?: CatalogFacetConfig
}

const ATTR_PREFIX = 'attr.'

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

function writeMulti(params: URLSearchParams, key: string, values: string[]) {
  params.delete(key)
  if (values.length) params.set(key, values.join(','))
}

export function CatalogFilters({
  facets,
  scopeType,
  variant = 'sidebar',
  onAfterChange,
  hideAvailability = false,
  facetConfig = DEFAULT_CATALOG_FACET_CONFIG,
}: CatalogFiltersProps) {
  const t = useT()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const canPriceFilter = facets.priceRange.max > facets.priceRange.min
  const orderedAttributes = useMemo(
    () => orderCatalogFacetAttributes(facets.attributes, facetConfig),
    [facets.attributes, facetConfig]
  )

  const [openSection, setOpenSection] = useState<string | null>(() =>
    canPriceFilter ? 'price' : orderedAttributes[0] ? `attr:${orderedAttributes[0].slug}` : null
  )

  const toggleSection = (key: string) =>
    setOpenSection((current) => (current === key ? null : key))

  const updateParams = useCallback(
    (mutator: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(searchParams.toString())
      mutator(next)
      router.replace(`${pathname}${next.toString() ? `?${next.toString()}` : ''}`, {
        scroll: false,
      })
      onAfterChange?.()
    },
    [router, pathname, searchParams, onAfterChange]
  )

  const currentBrands = useMemo(() => readMulti(searchParams, 'brand'), [searchParams])
  const currentCats = useMemo(() => readMulti(searchParams, 'category'), [searchParams])

  const toggleMultiParam = (key: string, value: string) => {
    updateParams((next) => {
      const current = readMulti(next, key)
      const exists = current.includes(value)
      const updated = exists ? current.filter((v) => v !== value) : [...current, value]
      writeMulti(next, key, updated)
    })
  }

  const currentAttr = (slug: string) => readMulti(searchParams, `${ATTR_PREFIX}${slug}`)

  const toggleAttr = (attrSlug: string, termSlug: string) => {
    toggleMultiParam(`${ATTR_PREFIX}${attrSlug}`, termSlug)
  }

  // Price range (client-side only state, committed on release)
  const priceMin = facets.priceRange.min
  const priceMax = facets.priceRange.max
  const urlPrice = searchParams.get('price') ?? ''
  const [lo, hi] = urlPrice.split('-').map((n) => (n ? Number(n) : NaN))
  const [priceLocal, setPriceLocal] = useState<[number, number]>([
    Number.isFinite(lo) ? lo : priceMin,
    Number.isFinite(hi) ? hi : priceMax,
  ])
  useEffect(() => {
    const [ulo, uhi] = urlPrice.split('-').map((n) => (n ? Number(n) : NaN))
    setPriceLocal([
      Number.isFinite(ulo) ? ulo : priceMin,
      Number.isFinite(uhi) ? uhi : priceMax,
    ])
  }, [urlPrice, priceMin, priceMax])

  const commitPrice = ([a, b]: [number, number]) => {
    const clean = [Math.max(priceMin, Math.min(a, b)), Math.min(priceMax, Math.max(a, b))] as [
      number,
      number,
    ]
    updateParams((next) => {
      if (clean[0] === priceMin && clean[1] === priceMax) next.delete('price')
      else next.set('price', `${clean[0]}-${clean[1]}`)
    })
  }

  const inStock = searchParams.get('in-stock') === '1'
  const onSale = searchParams.get('on-sale') === '1'

  const hiddenSections = useMemo(
    () => new Set(facetConfig.hiddenSectionIds),
    [facetConfig.hiddenSectionIds]
  )

  const toggleFlag = (key: 'in-stock' | 'on-sale') => {
    updateParams((next) => {
      if (next.get(key) === '1') next.delete(key)
      else next.set(key, '1')
    })
  }

  const clearAll = () => {
    updateParams((next) => {
      const keep = ['q'] // keep search query
      const preserved: Array<[string, string]> = []
      next.forEach((v, k) => {
        if (keep.includes(k)) preserved.push([k, v])
      })
      const keys = Array.from(next.keys())
      keys.forEach((k) => next.delete(k))
      for (const [k, v] of preserved) next.set(k, v)
    })
  }

  const headingCls = 'text-[10px] uppercase tracking-[0.28em] font-semibold text-foreground'

  return (
    <div
      className={cn(
        'flex flex-col divide-y divide-foreground/10',
        variant === 'sidebar' && 'text-[13px]'
      )}
    >
      <div className="flex items-center justify-between gap-3 pb-4">
        <p className={headingCls}>{t('sf.catalog.refine')}</p>
        <button
          type="button"
          onClick={clearAll}
          className={cn(
            'shrink-0 rounded border-2 border-[#4a0001] bg-[#4a0001] px-3 py-2 text-center text-[10px] font-semibold uppercase leading-none tracking-[0.2em] text-[#edebde] shadow-sm transition-colors',
            'hover:bg-[#490004] hover:border-[#490004] focus:outline-none focus:ring-2 focus:ring-[#4a0001]/30 focus:ring-offset-2'
          )}
        >
          {t('sf.catalog.clear_all')}
        </button>
      </div>

      {facetConfig.sectionOrder.filter((sectionId) => !hiddenSections.has(sectionId)).flatMap((sectionId) => {
        if (sectionId === 'price') {
          if (!canPriceFilter) return []
          return [
            <FilterSection
              key="price"
              label={t('sf.catalog.price')}
              open={openSection === 'price'}
              onToggle={() => toggleSection('price')}
            >
              <div className="pt-1">
                <div className="mb-3 flex items-center justify-between text-[11px] tracking-[0.18em] uppercase text-muted-foreground">
                  <span>{priceLocal[0]} Lek</span>
                  <span>{priceLocal[1]} Lek</span>
                </div>
                <DualRange
                  min={priceMin}
                  max={priceMax}
                  value={priceLocal}
                  onChange={setPriceLocal}
                  onCommit={commitPrice}
                  minAria={t('sf.catalog.min_price_aria')}
                  maxAria={t('sf.catalog.max_price_aria')}
                />
              </div>
            </FilterSection>,
          ]
        }

        if (sectionId === 'attributes') {
          return orderedAttributes.map((attr) => {
            const sectionKey = `attr:${attr.slug}`
            const selected = currentAttr(attr.slug)
            return (
              <FilterSection
                key={sectionKey}
                label={attr.name}
                open={openSection === sectionKey}
                onToggle={() => toggleSection(sectionKey)}
              >
                <ul className="space-y-2">
                  {attr.terms.map((term) => (
                    <li key={term.slug}>
                      <Checkbox
                        label={term.name}
                        count={term.count}
                        checked={selected.includes(term.slug)}
                        onChange={() => toggleAttr(attr.slug, term.slug)}
                      />
                    </li>
                  ))}
                </ul>
              </FilterSection>
            )
          })
        }

        if (sectionId === 'brands') {
          if (scopeType === 'brand' || facets.brands.length === 0) return []
          return [
            <FilterSection
              key="brand"
              label={t('sf.catalog.brand')}
              open={openSection === 'brand'}
              onToggle={() => toggleSection('brand')}
            >
              <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {facets.brands.map((b) => (
                  <li key={b.slug}>
                    <Checkbox
                      label={b.name}
                      count={b.count}
                      checked={currentBrands.includes(b.slug)}
                      onChange={() => toggleMultiParam('brand', b.slug)}
                    />
                  </li>
                ))}
              </ul>
            </FilterSection>,
          ]
        }

        if (sectionId === 'categories') {
          if (scopeType === 'category' || facets.categories.length === 0) return []
          return [
            <FilterSection
              key="category"
              label={t('sf.catalog.category')}
              open={openSection === 'category'}
              onToggle={() => toggleSection('category')}
            >
              <ul className="space-y-2">
                {facets.categories.map((c) => (
                  <li key={c.slug}>
                    <Checkbox
                      label={c.name}
                      count={c.count}
                      checked={currentCats.includes(c.slug)}
                      onChange={() => toggleMultiParam('category', c.slug)}
                    />
                  </li>
                ))}
              </ul>
            </FilterSection>,
          ]
        }

        if (sectionId === 'availability') {
          if (hideAvailability) return []
          return [
            <FilterSection
              key="flags"
              label={t('sf.catalog.availability')}
              open={openSection === 'flags'}
              onToggle={() => toggleSection('flags')}
            >
              <ul className="space-y-2">
                <li>
                  <Checkbox
                    label={t('sf.catalog.in_stock_only')}
                    checked={inStock}
                    onChange={() => toggleFlag('in-stock')}
                  />
                </li>
                <li>
                  <Checkbox
                    label={t('sf.catalog.filter_on_sale')}
                    checked={onSale}
                    onChange={() => toggleFlag('on-sale')}
                  />
                </li>
              </ul>
            </FilterSection>,
          ]
        }

        return []
      })}
    </div>
  )
}

function FilterSection({
  label,
  open,
  onToggle,
  children,
}: {
  label: string
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <section className="py-5">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 text-[11px] uppercase tracking-[0.24em] font-semibold text-foreground"
      >
        <span>{label}</span>
        <ChevronDown
          size={14}
          strokeWidth={1.5}
          className={cn('transition-transform duration-200', open && 'rotate-180')}
        />
      </button>
      {open && <div className="mt-4">{children}</div>}
    </section>
  )
}

function Checkbox({
  label,
  count,
  checked,
  onChange,
}: {
  label: string
  count?: number
  checked: boolean
  onChange: () => void
}) {
  return (
    <label className="flex cursor-pointer select-none items-center justify-between gap-3 text-[13px] text-foreground">
      <span className="flex items-center gap-2.5">
        <span
          className={cn(
            'flex h-4 w-4 items-center justify-center border transition-colors',
            checked ? 'border-foreground bg-foreground text-background' : 'border-foreground/40 bg-transparent'
          )}
        >
          {checked && <Check size={11} strokeWidth={3} />}
        </span>
        <input
          type="checkbox"
          className="sr-only"
          checked={checked}
          onChange={onChange}
        />
        <span className="capitalize">{label}</span>
      </span>
      {typeof count === 'number' && (
        <span className="text-[11px] text-muted-foreground">{count}</span>
      )}
    </label>
  )
}

function DualRange({
  min,
  max,
  value,
  onChange,
  onCommit,
  minAria,
  maxAria,
}: {
  min: number
  max: number
  value: [number, number]
  onChange: (v: [number, number]) => void
  onCommit: (v: [number, number]) => void
  minAria: string
  maxAria: string
}) {
  const [loVal, hiVal] = value
  const span = max - min || 1
  const loPct = ((loVal - min) / span) * 100
  const hiPct = ((hiVal - min) / span) * 100

  /** Horizontal inset so thumb centers sit inside the column (14px thumbs). */
  const thumbPx = 14
  const thumbHalf = thumbPx / 2

  const rangeBase = cn(
    'absolute left-0 right-0 top-1/2 w-full -translate-y-1/2',
    'm-0 cursor-default p-0',
    'h-[var(--dual-range-h)] bg-transparent',
    '[--thumb-size:14px] [--track-h:1px]',
    '[appearance:none] [-webkit-appearance:none]',
    // Dual slider: inputs ignore pointers; only thumbs receive them (stacked ranges otherwise block min).
    'pointer-events-none z-10',
    // WebKit — full track/thumb reset; otherwise Safari shows a solid bar and loses thumbs.
    '[&::-webkit-slider-runnable-track]:[-webkit-appearance:none]',
    '[&::-webkit-slider-runnable-track]:pointer-events-none',
    '[&::-webkit-slider-runnable-track]:h-[var(--track-h)]',
    '[&::-webkit-slider-runnable-track]:w-full',
    '[&::-webkit-slider-runnable-track]:rounded-none',
    '[&::-webkit-slider-runnable-track]:border-0',
    '[&::-webkit-slider-runnable-track]:bg-transparent',
    '[&::-webkit-slider-runnable-track]:shadow-none',
    '[&::-webkit-slider-thumb]:pointer-events-auto',
    '[&::-webkit-slider-thumb]:relative',
    '[&::-webkit-slider-thumb]:box-border',
    '[&::-webkit-slider-thumb]:h-[var(--thumb-size)] [&::-webkit-slider-thumb]:w-[var(--thumb-size)]',
    '[&::-webkit-slider-thumb]:[-webkit-appearance:none]',
    '[&::-webkit-slider-thumb]:appearance-none',
    // Center 14px thumb on 1px track: (14 - 1) / 2 = 6.5
    '[&::-webkit-slider-thumb]:mt-[-6.5px]',
    '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-foreground [&::-webkit-slider-thumb]:bg-background',
    '[&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:shadow-none',
    'active:[&::-webkit-slider-thumb]:cursor-grabbing',
    // Firefox
    '[&::-moz-range-track]:pointer-events-none',
    '[&::-moz-range-track]:h-[var(--track-h)] [&::-moz-range-track]:w-full',
    '[&::-moz-range-track]:rounded-none [&::-moz-range-track]:border-0 [&::-moz-range-track]:bg-transparent',
    '[&::-moz-range-progress]:pointer-events-none [&::-moz-range-progress]:bg-transparent',
    '[&::-moz-range-thumb]:pointer-events-auto',
    '[&::-moz-range-thumb]:box-border',
    '[&::-moz-range-thumb]:h-[var(--thumb-size)] [&::-moz-range-thumb]:w-[var(--thumb-size)]',
    '[&::-moz-range-thumb]:appearance-none',
    '[&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-foreground [&::-moz-range-thumb]:bg-background',
    '[&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:shadow-none',
    'active:[&::-moz-range-thumb]:cursor-grabbing',
  )

  return (
    <div
      className="min-w-0"
      style={{
        paddingLeft: thumbHalf,
        paddingRight: thumbHalf,
      }}
    >
      <div className="relative isolate min-h-[var(--dual-range-h)] w-full min-w-0 [--dual-range-h:28px]">
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-0 h-px -translate-y-1/2 bg-foreground/20" />
        <div
          className="pointer-events-none absolute top-1/2 z-0 h-px max-w-full -translate-y-1/2 bg-foreground"
          style={{ left: `${loPct}%`, width: `${Math.max(0, hiPct - loPct)}%` }}
        />
        <input
          aria-label={minAria}
          type="range"
          min={min}
          max={max}
          step={1}
          value={loVal}
          onChange={(e) => onChange([Math.min(Number(e.target.value), hiVal), hiVal])}
          onPointerUp={(e) => onCommit([Number(e.currentTarget.value), hiVal])}
          onKeyUp={(e) => onCommit([Number((e.target as HTMLInputElement).value), hiVal])}
          className={cn(rangeBase, 'z-[11]')}
        />
        <input
          aria-label={maxAria}
          type="range"
          min={min}
          max={max}
          step={1}
          value={hiVal}
          onChange={(e) => onChange([loVal, Math.max(Number(e.target.value), loVal)])}
          onPointerUp={(e) => onCommit([loVal, Number(e.currentTarget.value)])}
          onKeyUp={(e) => onCommit([loVal, Number((e.target as HTMLInputElement).value)])}
          className={cn(rangeBase, 'z-[12]')}
        />
      </div>
    </div>
  )
}
