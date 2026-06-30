'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronDown, Heart, Loader2 } from 'lucide-react'
import { CartIcon } from '@/components/cart-icon'
import type { Product } from '@/lib/data'
import { formatPrice } from '@/lib/admin/types'
import { firstOrderDisplayUnitPrice } from '@/lib/first-order-display'
import { useFirstOrderPromo } from '@/lib/use-first-order-eligible'
import { productEligibleForFirstOrderTen } from '@/lib/first-order-exclusions'
import { FirstOrderUnitPrice } from '@/components/first-order-price'
import { useCart } from '@/lib/cart-context'
import { useWishlist } from '@/lib/wishlist-store'
import { cn } from '@/lib/utils'
import { productBrandSlug } from '@/lib/brand-slug'
import { useT } from '@/lib/i18n/use-t'
import { variantVolumeDisplayLabel } from '@/lib/variant-display-label'
import { useCandleGiftSetConfig } from '@/lib/use-candle-gift-set-config'
import { getCandleGiftSetToastAfterAdd } from '@/lib/candle-gift-set-atc'
import { CandleGiftSetToast } from '@/components/candle-gift-set-notice'

type ProductCardProps = {
  product: Product
  /**
   * Caps image area height: `calc(100cqi * 1.25 - Npx)` (needs an `@container` ancestor, e.g. homepage
   * tabbed carousel slide). N is typically 50 to shorten the tile vs the archive 4/5 block.
   */
  imageMaxHeightSubPx?: number
  /** Optional max-height classes on the product image link (e.g. homepage Unique Scents carousel). */
  imageMaxHeightClass?: string
  /** Product image `object-fit` in the card (default: contain). */
  imageObjectFit?: 'cover' | 'contain'
}

function parseCardSubtitle(raw?: string): string[] {
  if (!raw) return []
  return raw
    .split(/[,;·•\n|]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3)
}

/** True if text looks like a millilitre volume (e.g. `100 ml`, `50ml`, `2ml Sample`). */
function textHasVolumeMl(s: string): boolean {
  return /\d[\s.-]*ml\b/i.test(s) || /\bml\b/i.test(s)
}

/** Volume (ml) on the card: only when attrs or variant labels indicate milliliters. */
function productHasMlSizing(product: Product): boolean {
  const attrs = product.productAttrs
  if (attrs && Object.keys(attrs).length > 0) {
    for (const [key, vals] of Object.entries(attrs)) {
      if (textHasVolumeMl(key)) return true
      for (const v of vals) {
        if (textHasVolumeMl(v)) return true
      }
    }
    return false
  }
  return product.variants.some((v) => textHasVolumeMl(v.label))
}

function VariantDropdown({
  variants,
  selectedIdx,
  onSelect,
  onClose,
  triggerRef,
  firstOrderPriceEligible,
}: {
  variants: Product['variants']
  selectedIdx: number
  onSelect: (i: number) => void
  onClose: () => void
  triggerRef: React.RefObject<HTMLButtonElement | null>
  firstOrderPriceEligible: boolean
}) {
  const menuRef = useRef<HTMLDivElement>(null)
  /** `null` until measured so we never paint `top:0` at the viewport before the real rect. */
  const [placed, setPlaced] = useState<{ top: number; left: number; width: number } | null>(null)
  /** Opacity-only fade after position is committed (avoids tw `animate-in` transform slide). */
  const [entered, setEntered] = useState(false)

  useLayoutEffect(() => {
    function update() {
      const trigger = triggerRef.current
      if (!trigger) return
      const card = trigger.closest('.product-card-tile') as HTMLElement | null
      const t = trigger.getBoundingClientRect()
      const c = card?.getBoundingClientRect()
      // Match full card width so first-order + sale prices + size label fit (trigger alone is too narrow)
      const rawWidth = Math.max(c?.width ?? t.width, t.width, 240)
      let left = c?.left ?? t.left
      const top = t.bottom + 6

      const vw = window.innerWidth
      const mobile = vw < 768
      const gutter = 14

      if (mobile) {
        const maxWidth = Math.max(160, vw - 2 * gutter)
        const width = Math.min(rawWidth, maxWidth)
        const maxLeft = vw - gutter - width
        const clampedLeft = Math.min(Math.max(left, gutter), maxLeft)
        setPlaced({ top, left: clampedLeft, width })
      } else {
        setPlaced({ top, left: left, width: rawWidth })
      }
    }
    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [triggerRef])

  useEffect(() => {
    if (!placed) return
    const id = window.requestAnimationFrame(() => setEntered(true))
    return () => window.cancelAnimationFrame(id)
  }, [placed])

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        triggerRef.current && !triggerRef.current.contains(e.target as Node)
      ) {
        onClose()
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [onClose, triggerRef])

  if (!placed) return null

  return createPortal(
    <div
      ref={menuRef}
      className={cn(
        'fixed z-[9999] min-w-[240px] border border-foreground/20 bg-background shadow-lg',
        'transition-opacity duration-200 ease-out',
        entered ? 'opacity-100' : 'opacity-0'
      )}
      style={{ top: placed.top, left: placed.left, width: placed.width || undefined }}
    >
      {variants.map((v, i) => (
        <button
          key={v.id}
          type="button"
          disabled={!v.inStock}
          onClick={() => {
            onSelect(i)
            onClose()
          }}
          className={cn(
            'flex w-full min-w-0 flex-row items-center justify-between gap-3 px-4 py-2.5 text-left text-[13px] transition-colors',
            i === selectedIdx ? 'font-medium' : 'hover:bg-muted/50',
            !v.inStock && 'opacity-35 cursor-not-allowed line-through'
          )}
        >
          <div className="flex shrink-0 flex-col items-start gap-0.5 tabular-nums">
            <span className={firstOrderPriceEligible ? 'font-medium text-green-900' : ''}>
              {formatPrice(
                firstOrderPriceEligible ? firstOrderDisplayUnitPrice(v.price) : v.price
              )}
            </span>
            {firstOrderPriceEligible && (
              <span className="whitespace-nowrap text-[10px] text-muted-foreground line-through">
                {formatPrice(v.price)}
              </span>
            )}
          </div>
          <span
            className="min-w-0 max-w-[min(60%,13rem)] shrink truncate text-right text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:max-w-[50%] sm:text-[12px]"
            title={v.label}
          >
            {variantVolumeDisplayLabel(v.label)}
          </span>
        </button>
      ))}
    </div>,
    document.body
  )
}

/**
 * Storefront product tile — same layout as the homepage featured-products tabs
 * (archive grids, related products, carousels, etc.).
 */
export function ProductCard({
  product,
  imageMaxHeightSubPx,
  imageMaxHeightClass,
  imageObjectFit = 'contain',
}: ProductCardProps) {
  const t = useT()
  const { addItem } = useCart()
  const wishlist = useWishlist()
  const { eligible: firstOrderEligible, exclusions } = useFirstOrderPromo()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const firstOrderPriceEligible = productEligibleForFirstOrderTen(
    product,
    firstOrderEligible,
    exclusions
  )
  const [open, setOpen] = useState(false)
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [ctaPhase, setCtaPhase] = useState<'idle' | 'loading' | 'success'>('idle')
  const [giftSetToast, setGiftSetToast] = useState<string | null>(null)
  const { config: candleGiftSetConfig } = useCandleGiftSetConfig()
  const ctaTimersRef = useRef<{
    load?: ReturnType<typeof setTimeout>
    reset?: ReturnType<typeof setTimeout>
  }>({})

  const clearCtaTimers = () => {
    const { load, reset } = ctaTimersRef.current
    if (load) clearTimeout(load)
    if (reset) clearTimeout(reset)
    ctaTimersRef.current = {}
  }

  const btnRef = useRef<HTMLButtonElement>(null)

  const variants = product.variants
  /** Listing cards: only surface purchasable options when any exist; otherwise show full list (all OOS). */
  const hasAnyInStock = variants.some((v) => v.inStock)
  const loopVariants = hasAnyInStock ? variants.filter((v) => v.inStock) : variants

  useEffect(() => {
    setSelectedIdx(0)
    setCtaPhase('idle')
    clearCtaTimers()
    return () => clearCtaTimers()
  }, [product.id])

  useEffect(() => {
    setCtaPhase('idle')
    clearCtaTimers()
  }, [selectedIdx])

  const selected = loopVariants[selectedIdx] ?? loopVariants[0]

  const CARD_ATC_LOAD_MS = 520
  const CARD_ATC_SUCCESS_MS = 2400

  const handleCardAddToCart = () => {
    if (!selected?.inStock || ctaPhase !== 'idle') return
    clearCtaTimers()
    setCtaPhase('loading')
    ctaTimersRef.current.load = setTimeout(() => {
      addItem(product, selected)
      const toastMsg = getCandleGiftSetToastAfterAdd(product.id, candleGiftSetConfig, t)
      if (toastMsg) setGiftSetToast(toastMsg)
      setCtaPhase('success')
      ctaTimersRef.current.reset = setTimeout(() => setCtaPhase('idle'), CARD_ATC_SUCCESS_MS)
    }, CARD_ATC_LOAD_MS)
  }
  const cardSubtitleItems = product.showIngredients
    ? parseCardSubtitle(product.ingredients)
    : parseCardSubtitle(product.topNotes)
  const hasDiscount =
    typeof selected?.compareAtPrice === 'number' && selected.compareAtPrice > selected.price
  const discountPct = hasDiscount
    ? Math.round(((selected.compareAtPrice! - selected.price) / selected.compareAtPrice!) * 100)
    : product.discountPercentage && product.discountPercentage > 0
      ? Math.round(product.discountPercentage)
      : 0
  const isWished = mounted ? wishlist.has(product.id) : false
  const outOfStock = variants.every((v) => !v.inStock)
  const brandName = product.brand?.trim() ?? ''
  const brandSlug = productBrandSlug(product)
  const showVariantCapacityRow = productHasMlSizing(product)

  return (
    <div className="product-card-tile group relative flex flex-col">
      {/* Media: product + overlay brand link (sibling, not nested <a/>) */}
      <div className="relative mb-4 w-full min-w-0">
        <Link
          href={`/products/${product.slug}`}
          className={cn(
            'relative z-0 block w-full aspect-[4/5] overflow-hidden bg-beige/40',
            imageMaxHeightClass
          )}
          aria-label={`${product.brand} ${product.name}`}
          style={
            imageMaxHeightSubPx != null
              ? { maxHeight: `calc(100cqi * 1.25 - ${imageMaxHeightSubPx}px)` }
              : undefined
          }
        >

        <Image
          src={product.images[0]}
          alt={`${product.brand} ${product.name}`}
          fill
          className={cn(
            'object-center transition-[transform,filter] duration-700 ease-out group-hover:brightness-[1.04]',
            imageObjectFit === 'contain'
              ? 'object-contain group-hover:scale-100'
              : 'object-cover group-hover:scale-[1.025]'
          )}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[1] opacity-0 transition-opacity duration-700 ease-out group-hover:opacity-100"
          style={{
            background:
              'radial-gradient(60% 60% at 50% 45%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.18) 45%, rgba(255,255,255,0) 75%)',
            mixBlendMode: 'screen',
          }}
        />

        <div className="pointer-events-none absolute bottom-3 left-3 z-[2] flex flex-col items-start gap-1.5">
          {product.isNew && (
            <span className="bg-background px-2 py-[3px] text-[9px] font-semibold tracking-[0.24em] uppercase text-foreground">
              {t('sf.product.badge_new')}
            </span>
          )}
          {discountPct > 0 && (
            <span className="bg-foreground px-2 py-[3px] text-[9px] font-semibold tracking-[0.24em] uppercase text-background">
              −{discountPct}%
            </span>
          )}
          {firstOrderPriceEligible && (
            <span className="bg-green-800 px-2 py-[3px] text-[9px] font-semibold tracking-[0.2em] uppercase text-background">
              {t('sf.header.first_order_badge')}
            </span>
          )}
          {outOfStock && (
            <span className="bg-background/90 px-2 py-[3px] text-[9px] font-semibold tracking-[0.24em] uppercase text-foreground/70">
              {t('sf.common.sold_out')}
            </span>
          )}
        </div>
        </Link>

        {brandSlug ? (
          <Link
            href={`/brand/${brandSlug}`}
            onClick={(e) => e.stopPropagation()}
            className="absolute left-3.5 top-3.5 z-[4] max-w-[min(12rem,calc(100%-1.5rem))] text-left text-[9px] font-medium leading-snug tracking-[0.22em] uppercase text-muted-foreground/80 underline-offset-2 transition-colors hover:text-foreground hover:underline"
          >
            {brandName}
          </Link>
        ) : null}
      </div>

      <button
        type="button"
        aria-label={isWished ? t('sf.wishlist.remove_aria') : t('sf.wishlist.add_aria')}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          wishlist.toggle(product)
        }}
        className={cn(
          'absolute right-2 top-2 z-[3] inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm backdrop-blur-sm transition-all duration-300',
          'md:right-3 md:top-3 md:h-8 md:w-8 md:bg-background/85 md:shadow-none',
          // Touch: always visible; desktop: reveal on card hover / focus
          'translate-y-0 opacity-100',
          'md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus-visible:translate-y-0 md:focus-visible:opacity-100',
          isWished && 'md:translate-y-0 md:opacity-100'
        )}
      >
        <Heart
          strokeWidth={1.5}
          className={cn(
            'h-3 w-3 shrink-0 transition-colors md:h-[15px] md:w-[15px]',
            isWished ? 'fill-foreground' : 'fill-transparent'
          )}
        />
      </button>

      <div className="flex flex-col text-center">
        <Link href={`/products/${product.slug}`} className="block min-w-0">
          <h3 className="truncate font-serif text-[15px] font-medium leading-tight tracking-[0.06em] text-foreground md:text-[17px]">
            {product.name}
          </h3>
        </Link>

        {cardSubtitleItems.length > 0 && (
          <p className="mt-2 line-clamp-1 min-w-0 text-[9px] uppercase leading-relaxed tracking-[0.22em] text-muted-foreground">
            {cardSubtitleItems.join('\u2003')}
          </p>
        )}

        <div className="mt-3 flex w-full min-w-0 items-center justify-between gap-3">
          <span className="min-w-0 shrink text-left">
            <FirstOrderUnitPrice
              unitPrice={selected.price}
              compareAtPrice={selected.compareAtPrice}
              eligible={firstOrderPriceEligible}
              variant="card"
              showBadge={false}
            />
          </span>

          {showVariantCapacityRow ? (
            loopVariants.length > 1 ? (
              <div className="variant-row relative min-w-0 flex-1">
                <button
                  ref={btnRef}
                  type="button"
                  onClick={() => setOpen((p) => !p)}
                  aria-expanded={open}
                  aria-haspopup="listbox"
                  aria-label={`${product.name} — ${selected.label}`}
                  title={selected.label}
                  className="ml-auto flex max-w-full items-center gap-1 text-[12px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground md:text-[13px]"
                >
                  <span className="truncate" title={selected.label}>
                    {variantVolumeDisplayLabel(selected.label)}
                  </span>
                  <ChevronDown
                    size={13}
                    className={cn(
                      'shrink-0 transition-transform duration-200',
                      open && 'rotate-180'
                    )}
                  />
                </button>
                {open && (
                  <VariantDropdown
                    variants={loopVariants}
                    selectedIdx={selectedIdx}
                    onSelect={setSelectedIdx}
                    onClose={() => setOpen(false)}
                    triggerRef={btnRef}
                    firstOrderPriceEligible={firstOrderPriceEligible}
                  />
                )}
              </div>
            ) : selected?.label ? (
              <span className="ml-auto block min-w-0 max-w-full truncate text-[12px] uppercase tracking-[0.14em] text-muted-foreground md:text-[13px]">
                {selected.label}
              </span>
            ) : null
          ) : null}
        </div>

        <button
          type="button"
          disabled={!selected?.inStock || ctaPhase !== 'idle'}
          aria-busy={ctaPhase === 'loading'}
          onClick={handleCardAddToCart}
          tabIndex={selected?.inStock ? 0 : -1}
          className={cn(
            'group/cta relative mt-4 flex w-full items-center justify-center gap-2 py-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-foreground ring-1 ring-inset ring-foreground md:text-[11px]',
            'transition-colors duration-200 ease-out',
            selected?.inStock &&
              ctaPhase === 'idle' &&
              'hover:bg-[#490004] hover:text-background hover:ring-[#490004]',
            selected?.inStock &&
              ctaPhase === 'success' &&
              'bg-[#490004] text-white ring-[#490004] hover:bg-[#490004] hover:text-white [&_span]:text-white',
            selected?.inStock &&
              ctaPhase === 'loading' &&
              'opacity-95',
            'disabled:cursor-not-allowed disabled:text-foreground/40 disabled:ring-foreground/30 disabled:hover:bg-transparent disabled:hover:text-foreground/40'
          )}
        >
          {ctaPhase === 'loading' ? (
            <>
              <Loader2
                className="h-[14px] w-[14px] shrink-0 animate-spin md:h-[18px] md:w-[18px]"
                aria-hidden
              />
              <span className="sr-only">{t('sf.common.loading')}</span>
            </>
          ) : ctaPhase === 'success' ? (
            <span className="text-white">{t('sf.common.added_to_cart')}</span>
          ) : selected?.inStock ? (
            <span className="relative inline-flex items-center justify-center gap-2 md:gap-0">
              <span>{t('sf.common.add_to_cart')}</span>
              <CartIcon
                className="h-[14px] w-[14px] shrink-0 translate-x-0 opacity-100 transition-all duration-200 md:absolute md:left-full md:top-1/2 md:ml-2 md:h-[18px] md:w-[18px] md:-translate-y-1/2 md:translate-x-[-2px] md:opacity-0 md:group-hover/cta:translate-x-0 md:group-hover/cta:opacity-100"
                aria-hidden
              />
            </span>
          ) : (
            <span>{t('sf.common.sold_out')}</span>
          )}
        </button>
      </div>
      <CandleGiftSetToast message={giftSetToast} onDismiss={() => setGiftSetToast(null)} />
    </div>
  )
}
