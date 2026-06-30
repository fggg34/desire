'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import type { Product, ProductVariant } from '@/lib/data'
import type { DiscoveryTester } from '@/lib/discovery-testers'
import { formatPrice } from '@/lib/admin/types'
import { cn } from '@/lib/utils'
import { useCart } from '@/lib/cart-context'
import { useT } from '@/lib/i18n/use-t'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const MAX_TESTERS = 5
const FIXED_PRICE_LEK = 2000

type DiscoverySetProps = {
  product: Product
}

export function DiscoverySet({ product }: DiscoverySetProps) {
  const t = useT()
  const { addItem, isCartOpen } = useCart()
  const [testers, setTesters] = useState<DiscoveryTester[]>([])
  const [selectedTesters, setSelectedTesters] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [notesTester, setNotesTester] = useState<DiscoveryTester | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        setError(null)
        const res = await fetch('/api/testers', { cache: 'no-store' })
        if (!res.ok) throw new Error('fetch_failed')
        const json = (await res.json()) as { testers?: DiscoveryTester[] }
        if (!cancelled) setTesters(Array.isArray(json.testers) ? json.testers : [])
      } catch {
        if (!cancelled) setError(t('sf.discovery.load_error'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only fetch; `t` only for error string
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (testers.length === 0) return
    setSelectedTesters((prev) =>
      prev.filter((id) => {
        const tester = testers.find((x) => x.id === id)
        return tester != null && tester.stock > 0
      })
    )
  }, [testers])

  const selectedSet = useMemo(() => new Set(selectedTesters), [selectedTesters])
  const unknownBrand = t('sf.discovery.brand_unknown')
  const discoveryVariantFallback = t('sf.discovery.variant_label')

  const testersByBrand = useMemo(() => {
    const grouped = new Map<string, DiscoveryTester[]>()
    for (const tester of testers) {
      const key = tester.brandName?.trim() || unknownBrand
      const arr = grouped.get(key) ?? []
      arr.push(tester)
      grouped.set(key, arr)
    }
    return Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([brandName, items]) => ({ brandName, items }))
  }, [testers, unknownBrand])
  const selectedNames = useMemo(
    () =>
      testers
        .filter((x) => selectedSet.has(x.id))
        .map((x) => x.name),
    [selectedSet, testers]
  )
  const complete = selectedTesters.length === MAX_TESTERS
  const remaining = MAX_TESTERS - selectedTesters.length

  const selectedVariant = useMemo<ProductVariant>(() => {
    const base = product.variants[0]
    return {
      id: base?.id ?? `${product.id}-discovery-set`,
      label: base?.label || discoveryVariantFallback,
      price: FIXED_PRICE_LEK,
      compareAtPrice: undefined,
      inStock: true,
    }
  }, [product.id, product.variants, discoveryVariantFallback])

  function toggleTester(testerId: string) {
    const tester = testers.find((x) => x.id === testerId)
    if (tester && tester.stock <= 0) return
    setSelectedTesters((prev) => {
      if (prev.includes(testerId)) {
        return prev.filter((id) => id !== testerId)
      }
      if (prev.length >= MAX_TESTERS) {
        setToast(t('sf.discovery.swap_hint'))
        return prev
      }
      return [...prev, testerId]
    })
  }

  function handleAddToCart() {
    if (!complete) return
    addItem(product, selectedVariant, 1, undefined, {
      discoverySet: {
        testerIds: selectedTesters,
        testerNames: selectedNames,
      },
    })
    setToast(
      t('sf.discovery.toast_added').replace('{price}', formatPrice(FIXED_PRICE_LEK)),
    )
  }

  return (
    <section className="ds-wrap">
      <div className="ds-page-head">
        <div>
          <h1>{t('sf.discovery.title')}</h1>
          <p>{t('sf.discovery.intro')}</p>
        </div>
        <div className="ds-price-block">
          <div className="amount">{formatPrice(FIXED_PRICE_LEK)}</div>
          <div className="label">{t('sf.discovery.price_subtitle')}</div>
        </div>
      </div>

      <div className="ds-progress-row">
        <div className="ds-prog-label">
          <b>{selectedTesters.length}</b> / {MAX_TESTERS} {t('sf.discovery.progress_suffix')}
        </div>
        <div className="ds-prog-track">
          <div
            className="ds-prog-fill"
            style={{ width: `${(selectedTesters.length / MAX_TESTERS) * 100}%` }}
          />
        </div>
        <div className="ds-prog-dots">
          {Array.from({ length: MAX_TESTERS }).map((_, i) => (
            <div key={i} className={cn('dot', i < selectedTesters.length && 'on')} />
          ))}
        </div>
      </div>

      {loading ? (
        <div className="ds-empty">{t('sf.discovery.loading_testers')}</div>
      ) : error ? (
        <div className="ds-empty">{error}</div>
      ) : (
        <div className="ds-groups">
          {testersByBrand.map((group) => (
            <div key={group.brandName} className="ds-brand-group">
              <h3 className="ds-brand-title">{group.brandName}</h3>
              <div className="ds-grid">
                {group.items.map((tester) => {
                  const selected = selectedSet.has(tester.id)
                  const outOfStock = tester.stock <= 0
                  const selectionLocked = complete && !selected
                  const hasNotes = Boolean(
                    tester.topNotes?.trim() ||
                      tester.heartNotes?.trim() ||
                      tester.baseNotes?.trim()
                  )
                  return (
                    <div
                      key={tester.id}
                      onClick={() => !outOfStock && toggleTester(tester.id)}
                      className={cn(
                        'ds-card',
                        selected && 'selected',
                        selectionLocked && 'locked',
                        outOfStock && 'out-of-stock'
                      )}
                      role={outOfStock ? undefined : 'button'}
                      tabIndex={outOfStock ? -1 : 0}
                      aria-pressed={outOfStock ? undefined : selected}
                      aria-disabled={outOfStock || undefined}
                      onKeyDown={(e) => {
                        if (outOfStock) return
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          toggleTester(tester.id)
                        }
                      }}
                    >
                      <div className="ds-card-img">
                        {tester.image ? (
                          <img src={tester.image} alt={tester.name} className="tester-photo" />
                        ) : (
                          <div className="bottle-fallback">{tester.bottleNumber}</div>
                        )}
                        {outOfStock ? (
                          <span className="ds-card-badge ds-card-badge--oos">
                            {t('sf.common.sold_out')}
                          </span>
                        ) : selected ? (
                          <div className="check" aria-hidden>
                            <svg viewBox="0 0 24 24">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </div>
                        ) : !selectionLocked ? (
                          <span className="ds-card-add" aria-hidden>
                            <Plus className="h-4 w-4" strokeWidth={2} />
                          </span>
                        ) : null}
                      </div>
                      <div className="ds-card-body">
                        <div className="ds-card-family">{tester.brandName || unknownBrand}</div>
                        <div className="ds-card-name">{tester.name}</div>
                        {hasNotes && (
                          <button
                            type="button"
                            className="ds-notes-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              setNotesTester(tester)
                            }}
                          >
                            {t('sf.discovery.notes_cta')}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={cn('ds-cart-bar', selectedTesters.length > 0 && !isCartOpen && 'up')}>
        <div className="ds-cb-pills">
          {selectedNames.map((name) => (
            <div key={name} className="ds-cb-pill">
              {name}
            </div>
          ))}
        </div>
        <div className="ds-cb-status">
          {complete ? (
            <>
              {t('sf.discovery.bar_complete_lead')}{' '}
              <em>{t('sf.discovery.bar_complete_em')}</em>
            </>
          ) : (
            <>
              <em>{remaining}</em> {t('sf.discovery.bar_remaining_rest')}
            </>
          )}
        </div>
        <div className="ds-cb-sep" />
        <div className="ds-cb-price">
          {formatPrice(FIXED_PRICE_LEK)}
        </div>
        <button
          type="button"
          className="ds-cb-btn"
          disabled={!complete}
          onClick={handleAddToCart}
        >
          {t('sf.common.add_to_cart')}
        </button>
      </div>

      <div className={cn('ds-toast', toast && 'show')}>{toast}</div>

      <Dialog open={Boolean(notesTester)} onOpenChange={(open) => !open && setNotesTester(null)}>
        <DialogContent className="max-w-md border-border/70 bg-background">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl font-light tracking-[0.01em]">
              {notesTester?.name}
            </DialogTitle>
          </DialogHeader>
          {notesTester && (
            <div className="space-y-4 pt-1">
              <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
                {notesTester.brandName || unknownBrand}
              </p>
              <div className="space-y-3 text-sm leading-relaxed">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#c8a96e]">
                    {t('sf.discovery.notes_top')}
                  </p>
                  <p className="mt-1 text-foreground/80">{notesTester.topNotes || '-'}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#c8a96e]">
                    {t('sf.discovery.notes_heart')}
                  </p>
                  <p className="mt-1 text-foreground/80">{notesTester.heartNotes || '-'}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#c8a96e]">
                    {t('sf.discovery.notes_base')}
                  </p>
                  <p className="mt-1 text-foreground/80">{notesTester.baseNotes || '-'}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
