'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, Search, ChevronRight } from 'lucide-react'
import { useT } from '@/lib/i18n/use-t'
import { cn } from '@/lib/utils'

export type SearchProductHit = {
  id: string
  slug: string
  name: string
  brand: string
  categoryName: string
  image: string
  price: string
  compareAtPrice: string | null
  onSale: boolean
}

type SearchApiResponse = {
  suggestions: string[]
  pages: { title: string; href: string }[]
  products: SearchProductHit[]
}

type HeaderSearchProps = {
  variant: 'desktop' | 'mobile'
  onNavigate?: () => void
  autoFocus?: boolean
}

/** Minimum characters before typeahead runs and the results panel opens */
const SEARCH_MIN_CHARS = 3

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'gi'))
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={i}
            className="rounded-sm bg-foreground px-0.5 py-px font-medium text-[0.95em] text-background"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

export function HeaderSearch({ variant, onNavigate, autoFocus }: HeaderSearchProps) {
  const t = useT()
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)
  const [value, setValue] = useState('')
  const [debounced, setDebounced] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [pages, setPages] = useState<{ title: string; href: string }[]>([])
  const [products, setProducts] = useState<SearchProductHit[]>([])
  const [expanded, setExpanded] = useState(false)
  const [panelTop, setPanelTop] = useState(0)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), 320)
    return () => clearTimeout(timer)
  }, [value])

  useEffect(() => {
    const q = debounced.trim()
    if (q.length < SEARCH_MIN_CHARS) {
      setSuggestions([])
      setPages([])
      setProducts([])
      setLoading(false)
      return
    }

    let cancelled = false
    const ac = new AbortController()
    setLoading(true)
    setSuggestions([])
    setPages([])
    setProducts([])

    fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ac.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Search failed')
        return res.json()
      })
      .then((data: SearchApiResponse) => {
        if (cancelled) return
        setSuggestions(data.suggestions ?? [])
        setPages(data.pages ?? [])
        setProducts(data.products ?? [])
      })
      .catch(() => {
        if (!cancelled) {
          setSuggestions([])
          setPages([])
          setProducts([])
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
      ac.abort()
    }
  }, [debounced])

  const updatePanelPosition = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    setPanelTop(r.bottom + (variant === 'desktop' ? 10 : 8))
  }, [variant])

  useLayoutEffect(() => {
    if (!expanded || !mounted) return
    updatePanelPosition()
    window.addEventListener('scroll', updatePanelPosition, true)
    window.addEventListener('resize', updatePanelPosition)
    return () => {
      window.removeEventListener('scroll', updatePanelPosition, true)
      window.removeEventListener('resize', updatePanelPosition)
    }
  }, [expanded, mounted, updatePanelPosition, value, loading, products.length])

  useEffect(() => {
    function handlePointerDown(e: PointerEvent) {
      const target = e.target as Node
      if (containerRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      setExpanded(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setExpanded(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const qTrim = value.trim()
  const showPanel = expanded && qTrim.length >= SEARCH_MIN_CHARS
  const queryForUrl = encodeURIComponent(qTrim)

  const goShop = useCallback(
    (query?: string) => {
      const q = (query ?? qTrim).trim()
      if (!q) return
      router.push(`/shop?q=${encodeURIComponent(q)}`)
      setValue('')
      setExpanded(false)
      onNavigate?.()
    },
    [qTrim, router, onNavigate]
  )

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    goShop()
  }

  const fieldShell =
    variant === 'desktop'
      ? 'group relative flex h-11 w-full items-center gap-3 border-b border-foreground/25 bg-transparent pl-1 pr-1 transition-colors duration-200 focus-within:border-foreground'
      : 'group relative flex min-h-11 w-full items-center gap-2 border-b border-foreground/25 bg-transparent py-2 pl-0 pr-1 transition-colors duration-200 focus-within:border-foreground sm:gap-3 sm:py-0'

  const inputClass =
    'min-w-0 flex-1 border-0 bg-transparent py-0 font-serif text-[15px] font-normal not-italic leading-normal tracking-[0.01em] text-foreground placeholder:font-serif placeholder:font-normal placeholder:not-italic placeholder:text-foreground/45 placeholder:tracking-[0.01em] focus:outline-none focus:ring-0'

  const hasAnyResults =
    suggestions.length > 0 || pages.length > 0 || products.length > 0

  const megaPanel =
    showPanel && mounted ? (
      <div
        ref={panelRef}
        id="header-search-results"
        data-header-search-panel
        role="dialog"
        aria-label={t('sf.nav.search')}
        className={cn(
          'fixed inset-x-0 z-[200] max-h-[calc(100dvh-4rem)] overflow-y-auto overflow-x-hidden border-t border-foreground/10 bg-background shadow-[0_28px_64px_-24px_rgba(15,12,10,0.28)]'
        )}
        style={{ top: panelTop }}
      >
        <div className="mx-auto max-w-[1600px] px-6 py-10 md:px-10 lg:px-14 lg:py-12">
          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-muted-foreground">
              <Loader2 size={20} className="animate-spin opacity-70" aria-hidden />
              <span className="text-[10px] font-medium uppercase tracking-[0.28em]">
                {t('sf.common.loading')}
              </span>
            </div>
          ) : !hasAnyResults ? (
            <div className="py-16 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                {t('sf.header_search.no_results')}
              </p>
              <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
                {t('sf.header_search.no_results_for')} &ldquo;{qTrim}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => goShop()}
                className="mt-8 inline-flex items-center gap-2 border border-foreground/25 px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-foreground transition-colors hover:border-[#490004] hover:bg-[#490004] hover:text-background"
              >
                {t('sf.header_search.cta_search_for')} &ldquo;{qTrim}&rdquo;
                <ChevronRight size={14} strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-16 xl:gap-20">
              <div className="order-2 hidden min-h-0 flex-col gap-10 lg:flex lg:order-1 lg:max-w-md">
                {suggestions.length > 0 && (
                  <section
                    className="hidden lg:block"
                    aria-labelledby="header-search-suggestions-heading"
                  >
                    <h3
                      id="header-search-suggestions-heading"
                      className="border-b border-foreground/15 pb-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-foreground"
                    >
                      {t('sf.header_search.suggestions')}
                    </h3>
                    <ul className="mt-5 space-y-3">
                      {suggestions.map((s) => (
                        <li key={s}>
                          <button
                            type="button"
                            className="w-full text-left text-[13px] leading-snug text-foreground transition-colors hover:text-[#490004]"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => goShop(s)}
                          >
                            <HighlightMatch text={s} query={qTrim} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {pages.length > 0 && (
                  <section aria-labelledby="header-search-pages-heading">
                    <h3
                      id="header-search-pages-heading"
                      className="border-b border-foreground/15 pb-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-foreground"
                    >
                      {t('sf.header_search.pages_section')}
                    </h3>
                    <ul className="mt-5 space-y-3">
                      {pages.map((p) => (
                        <li key={p.href}>
                          <Link
                            href={p.href}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setExpanded(false)
                              setValue('')
                              onNavigate?.()
                            }}
                            className="block text-[13px] text-foreground transition-colors hover:text-[#490004]"
                          >
                            {p.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <div className="mt-auto pt-2">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => goShop()}
                    className="flex w-full items-center justify-center gap-2 border border-foreground/25 px-4 py-3.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-foreground transition-colors hover:border-[#490004] hover:bg-[#490004] hover:text-background"
                  >
                    <span>
                      {t('sf.header_search.cta_search_for')} &ldquo;{qTrim}&rdquo;
                    </span>
                    <ChevronRight size={14} strokeWidth={1.5} aria-hidden />
                  </button>
                </div>
              </div>

              <section
                className="order-1 min-w-0 border-foreground/10 border-t-0 pt-0 lg:order-2 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0 xl:pl-16"
                aria-labelledby="header-search-products-heading"
              >
                <h3
                  id="header-search-products-heading"
                  className="border-b border-foreground/15 pb-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-foreground"
                >
                  {t('sf.header_search.products_section')}
                </h3>

                <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6 md:gap-y-0">
                  {products.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/products/${p.slug}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setExpanded(false)
                          setValue('')
                          onNavigate?.()
                        }}
                        className="group block"
                      >
                        <div className="relative aspect-square overflow-hidden bg-beige/40">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.image}
                            alt=""
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                        <p className="mt-4 text-[13px] font-medium leading-snug text-foreground line-clamp-2 group-hover:text-[#490004]">
                          {p.name}
                        </p>
                        <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                          {p.categoryName || p.brand}
                        </p>
                        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          {p.onSale && p.compareAtPrice ? (
                            <>
                              <span className="text-[13px] font-medium tabular-nums text-[#490004]">
                                {p.price}
                              </span>
                              <span className="text-[12px] tabular-nums text-muted-foreground line-through">
                                {p.compareAtPrice}
                              </span>
                            </>
                          ) : (
                            <span className="text-[13px] tabular-nums text-foreground">
                              {p.price}
                            </span>
                          )}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 pt-0 lg:mt-10 lg:border-t lg:border-foreground/10 lg:pt-8">
                  <Link
                    href={`/shop?q=${queryForUrl}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setExpanded(false)
                      setValue('')
                      onNavigate?.()
                    }}
                    className="group inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-foreground transition-colors hover:text-[#490004]"
                  >
                    <span className="border-b border-foreground/50 pb-0.5 transition-colors group-hover:border-[#490004]">
                      {t('sf.header_search.view_all_results')}
                    </span>
                    <ChevronRight
                      size={13}
                      className="transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    ) : null

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={onSubmit} className="relative">
        <div className={fieldShell}>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -bottom-px h-px origin-left scale-x-0 bg-foreground transition-transform duration-500 ease-out group-focus-within:scale-x-100"
          />

          <Search
            size={18}
            strokeWidth={1.5}
            className="pointer-events-none shrink-0 text-foreground/70 transition-colors group-focus-within:text-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setExpanded(true)}
            placeholder={t('sf.header_search.placeholder')}
            autoComplete="off"
            autoCorrect="off"
            autoFocus={autoFocus}
            className={inputClass}
            aria-autocomplete="list"
            aria-expanded={showPanel}
            aria-controls="header-search-results"
          />
          {loading && qTrim.length >= SEARCH_MIN_CHARS ? (
            <Loader2
              size={16}
              className="shrink-0 animate-spin text-foreground/60"
              aria-label={t('sf.common.loading')}
            />
          ) : (
            <button
              type="submit"
              aria-label={t('sf.nav.search')}
              disabled={qTrim.length === 0}
              className="group/btn flex shrink-0 items-center gap-1.5 py-1 pl-3 pr-1 font-serif text-[13px] font-normal not-italic text-foreground/70 transition-colors hover:text-foreground disabled:cursor-default disabled:text-foreground/40 disabled:hover:text-foreground/40"
            >
              <span className="relative after:absolute after:-bottom-0.5 after:left-0 after:right-0 after:h-px after:origin-left after:scale-x-0 after:bg-foreground after:transition-transform after:duration-300 group-hover/btn:group-enabled/btn:after:scale-x-100">
                {t('sf.nav.search')}
              </span>
              <ChevronRight
                size={13}
                strokeWidth={1.5}
                className="translate-x-0 transition-transform group-hover/btn:group-enabled/btn:translate-x-0.5"
                aria-hidden
              />
            </button>
          )}
        </div>
      </form>

      {mounted && megaPanel ? createPortal(megaPanel, document.body) : null}
    </div>
  )
}
