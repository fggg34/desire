'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Minus,
  Plus,
  Heart,
  Truck,
  Gift,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from 'lucide-react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import type { Product } from '@/lib/data'
import { productBrandSlug } from '@/lib/brand-slug'
import { useCart } from '@/lib/cart-context'
import { useWishlist } from '@/lib/wishlist-store'
import { sanitizeProductHtml } from '@/lib/sanitize-html'
import { formatPrice } from '@/lib/admin/types'
import { firstOrderDisplayLineTotal, firstOrderDisplayUnitPrice } from '@/lib/first-order-display'
import { useFirstOrderPromo } from '@/lib/use-first-order-eligible'
import { productEligibleForFirstOrderTen } from '@/lib/first-order-exclusions'
import { FirstOrderUnitPrice } from '@/components/first-order-price'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/use-t'
import { useCandleGiftSetConfig } from '@/lib/use-candle-gift-set-config'
import { getCandleGiftSetToastAfterAdd } from '@/lib/candle-gift-set-atc'
import { CandleGiftSetToast } from '@/components/candle-gift-set-notice'
import { ProductReviews, StarRow } from '@/components/product-reviews'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { GiftCardVariantSelect } from '@/components/gift-card-variant-select'
import { CartIcon } from '@/components/cart-icon'
import { StorefrontPhoneInput } from '@/components/storefront-phone-input'
import { isStorefrontPhoneValid } from '@/lib/storefront-phone'
import { parseGiftCardPdp } from '@/lib/gift-card-pdp'
import { normalizePlainText, normalizeBreakingSpacesInHtml } from '@/lib/normalize-plain-text'
import { variantVolumeDisplayLabel } from '@/lib/variant-display-label'
import type { ProductReviewsPayload } from '@/lib/product-reviews-payload'

type ProductDetailProps = {
  product: Product
  initialReviews?: ProductReviewsPayload
}

/** Rich HTML from admin — paired with `.product-description` in globals.css */
const descriptionProseClass =
  'product-description min-w-0 w-full max-w-[min(100%,65ch)] text-[13px] leading-[1.75] text-foreground/85 md:text-[15px] [&_div]:min-w-0 [&_span]:text-inherit [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_li]:pl-0.5 [&_h1]:mb-2 [&_h1]:mt-4 [&_h1]:font-serif [&_h1]:text-base [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:font-serif [&_h2]:text-sm [&_h3]:font-serif [&_h3]:text-sm [&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic [&_img]:my-3 [&_img]:max-w-full [&_img]:h-auto [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-2'

function humanizeSlug(value: string) {
  return value
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function normalizePlainDescription(raw?: string) {
  return normalizePlainText(raw)
}

function normalizeRichDescriptionHtml(raw?: string) {
  const input = raw ?? ''
  if (!input) return ''
  return normalizeBreakingSpacesInHtml(input)
    .replace(/\u00AD/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
}

export function ProductDetail({ product, initialReviews }: ProductDetailProps) {
  const t = useT()
  const { addItem } = useCart()
  const wishlist = useWishlist()
  const { eligible: firstOrderEligible, exclusions: firstOrderExclusions } = useFirstOrderPromo()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const [atcPhase, setAtcPhase] = useState<'idle' | 'loading' | 'success'>('idle')
  const [giftSetToast, setGiftSetToast] = useState<string | null>(null)
  const { config: candleGiftSetConfig } = useCandleGiftSetConfig()
  const atcTimersRef = useRef<{
    load?: ReturnType<typeof setTimeout>
    reset?: ReturnType<typeof setTimeout>
  }>({})

  const clearAtcTimers = () => {
    const { load, reset } = atcTimersRef.current
    if (load) clearTimeout(load)
    if (reset) clearTimeout(reset)
    atcTimersRef.current = {}
  }

  const safeDescription = useMemo(() => {
    const normalized = normalizeRichDescriptionHtml(product.description)
    return sanitizeProductHtml(normalized)
  }, [product.description])
  const shortDescriptionText = useMemo(
    () => normalizePlainDescription(product.shortDescription),
    [product.shortDescription]
  )

  const [reviewSummary, setReviewSummary] = useState<{
    average: number | null
    count: number
  }>({
    average: initialReviews?.average ?? null,
    count: initialReviews?.count ?? 0,
  })

  const productAttrEntries = useMemo(() => {
    const raw = product.productAttrs ?? {}
    return Object.entries(raw)
      .map(([k, v]) => [k, Array.isArray(v) ? v.filter(Boolean) : []] as const)
      .filter(([, values]) => values.length > 0)
  }, [product.productAttrs])

  const olfactoryNotes = useMemo(() => {
    const split = (value?: string) =>
      (value ?? '')
        .split(/[,;/·•|]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    const top = split(product.topNotes)
    const heart = split(product.middleNotes)
    const base = split(product.baseNotes)
    return { top, heart, base }
  }, [product.topNotes, product.middleNotes, product.baseNotes])

  const hasOlfactoryNotes =
    !product.showIngredients &&
    (olfactoryNotes.top.length > 0 ||
      olfactoryNotes.heart.length > 0 ||
      olfactoryNotes.base.length > 0)

  const ingredientItems = useMemo(() => {
    if (!product.showIngredients) return []
    return (product.ingredients ?? '')
      .split(/[,;\n·•|]+/)
      .map((s) => s.trim())
      .filter(Boolean)
  }, [product.showIngredients, product.ingredients])

  const hasIngredients = product.showIngredients && ingredientItems.length > 0

  const [selectedVariant, setSelectedVariant] = useState(
    () => product.variants.find((v) => v.inStock) ?? product.variants[0]
  )
  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)

  const addToCartAnchorRef = useRef<HTMLDivElement>(null)
  const [stickyAddVisible, setStickyAddVisible] = useState(false)

  useEffect(() => {
    const el = addToCartAnchorRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Show when the main purchase block has scrolled above the viewport (user scrolled down past it).
        const past = !entry.isIntersecting && entry.boundingClientRect.top < 0
        setStickyAddVisible(past)
      },
      { root: null, threshold: 0 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [product.id])

  useEffect(() => {
    const next = product.variants.find((v) => v.inStock) ?? product.variants[0]
    setSelectedVariant(next)
    setQuantity(1)
    setActiveImage(0)
    setLightboxOpen(false)
    setLightboxIndex(0)
  }, [product.id, product.variants])

  useEffect(() => {
    setAtcPhase('idle')
    clearAtcTimers()
    return () => clearAtcTimers()
  }, [product.id, selectedVariant?.id, quantity])

  useEffect(() => {
    if (!lightboxOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft' && product.images.length > 1) {
        e.preventDefault()
        setLightboxIndex((i) => (i - 1 + product.images.length) % product.images.length)
      } else if (e.key === 'ArrowRight' && product.images.length > 1) {
        e.preventDefault()
        setLightboxIndex((i) => (i + 1) % product.images.length)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxOpen, product.images.length])

  useEffect(() => {
    if (lightboxOpen) setActiveImage(lightboxIndex)
  }, [lightboxOpen, lightboxIndex])

  function openLightbox(index: number) {
    setLightboxIndex(index)
    setActiveImage(index)
    setLightboxOpen(true)
  }

  function goLightbox(delta: number) {
    if (product.images.length <= 1) return
    setLightboxIndex(
      (i) => (i + delta + product.images.length) % product.images.length
    )
  }

  const canPurchase = selectedVariant?.inStock ?? false
  const isWished = mounted ? wishlist.has(product.id) : false

  // --- Gift card recipient form ---------------------------------------------
  const [giftRecipient, setGiftRecipient] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    message: '',
  })
  const [giftTouched, setGiftTouched] = useState<{
    firstName?: boolean
    lastName?: boolean
    phone?: boolean
    email?: boolean
  }>({})

  const trimmed = {
    firstName: giftRecipient.firstName.trim(),
    lastName: giftRecipient.lastName.trim(),
    phone: giftRecipient.phone.trim(),
    email: giftRecipient.email.trim(),
  }
  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed.email)
  const giftErrors = {
    firstName: trimmed.firstName.length === 0 ? t('sf.pdp.gift_error_required') : null,
    lastName: trimmed.lastName.length === 0 ? t('sf.pdp.gift_error_required') : null,
    phone:
      trimmed.phone.length === 0
        ? t('sf.pdp.gift_error_required')
        : !isStorefrontPhoneValid(trimmed.phone)
          ? t('sf.pdp.gift_error_phone_invalid')
          : null,
    email:
      trimmed.email.length > 0 && !emailLooksValid ? t('sf.pdp.gift_error_email_invalid') : null,
  }
  const giftFormValid =
    !giftErrors.firstName &&
    !giftErrors.lastName &&
    !giftErrors.phone &&
    !giftErrors.email

  const variantLabelForPrice = selectedVariant.label?.trim() ?? ''
  const variantVolumeLabel = variantVolumeDisplayLabel(variantLabelForPrice)
  const showVariantLabelOnPrice =
    variantLabelForPrice &&
    (product.variants.length > 1 ||
      (product.variants.length === 1 && !/^default$/i.test(variantLabelForPrice)))

  const brandSlug = productBrandSlug(product)
  const isGiftCard = product.isGiftCard === true
  const giftCardCopy = useMemo(
    () => (isGiftCard ? parseGiftCardPdp(product.giftCardPdp) : null),
    [isGiftCard, product.giftCardPdp]
  )
  const firstOrderPriceEligible = productEligibleForFirstOrderTen(
    product,
    firstOrderEligible,
    firstOrderExclusions
  )

  const ATC_LOADING_MS = 520
  const ATC_SUCCESS_MS = 2400

  const handleAddToCart = () => {
    if (!canPurchase || atcPhase !== 'idle') return
    if (isGiftCard) {
      setGiftTouched({ firstName: true, lastName: true, phone: true, email: true })
      if (!giftFormValid) return
      clearAtcTimers()
      setAtcPhase('loading')
      atcTimersRef.current.load = setTimeout(() => {
        addItem(product, selectedVariant, 1, {
          firstName: trimmed.firstName,
          lastName: trimmed.lastName,
          phone: trimmed.phone,
          email: trimmed.email ? trimmed.email : undefined,
          message: giftRecipient.message.trim() || undefined,
        })
        setGiftRecipient({ firstName: '', lastName: '', phone: '', email: '', message: '' })
        setGiftTouched({})
        setAtcPhase('success')
        atcTimersRef.current.reset = setTimeout(() => setAtcPhase('idle'), ATC_SUCCESS_MS)
      }, ATC_LOADING_MS)
      return
    }
    clearAtcTimers()
    setAtcPhase('loading')
    atcTimersRef.current.load = setTimeout(() => {
      addItem(product, selectedVariant, quantity)
      const toastMsg = getCandleGiftSetToastAfterAdd(product.id, candleGiftSetConfig, t)
      if (toastMsg) setGiftSetToast(toastMsg)
      setAtcPhase('success')
      atcTimersRef.current.reset = setTimeout(() => setAtcPhase('idle'), ATC_SUCCESS_MS)
    }, ATC_LOADING_MS)
  }

  const stickyLineTotal =
    firstOrderPriceEligible
      ? firstOrderDisplayLineTotal(selectedVariant.price, quantity)
      : selectedVariant.price * quantity

  return (
    <div className="min-h-screen bg-background">
      <div
        role="region"
        aria-label={isGiftCard ? t('sf.pdp.gift_sticky_aria') : t('sf.pdp.add_to_cart_price')}
        aria-hidden={!stickyAddVisible}
        className={cn(
          'fixed inset-x-0 bottom-0 z-[35] border-t border-foreground/10 bg-background/92 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] shadow-[0_-12px_40px_-20px_rgba(0,0,0,0.18)] backdrop-blur-md transition-[transform,opacity] duration-300 ease-out',
          stickyAddVisible
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-full opacity-0'
        )}
      >
        <div className="mx-auto max-w-[1440px]">
          {/* Mobile: product row + full-width CTA — matches compact storefront bar */}
          <div className="flex flex-col gap-3 px-4 py-3 md:hidden">
            <div className="flex min-h-11 items-center gap-3">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden bg-muted/40 ring-1 ring-black/10">
                <Image
                  src={product.images[0] ?? '/images/product-1.jpg'}
                  alt=""
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
              <p className="min-w-0 flex-1 font-serif text-[13px] font-normal uppercase tracking-[0.08em] leading-tight text-foreground truncate">
                {product.name}
              </p>
              {!isGiftCard && product.variants.length > 1 ? (
                <Select
                  value={selectedVariant.id}
                  onValueChange={(value) => {
                    const next = product.variants.find((v) => v.id === value && v.inStock)
                    if (next) setSelectedVariant(next)
                  }}
                >
                  <SelectTrigger
                    size="sm"
                    aria-label={t('sf.pdp.format_label')}
                    className="h-9 shrink-0 max-w-[42%] border border-foreground/20 bg-transparent px-2.5 text-[13px] font-normal uppercase tracking-[0.04em] shadow-none [&_svg]:opacity-70"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end" className="min-w-[8rem]">
                    {product.variants.map((v) => (
                      <SelectItem key={v.id} value={v.id} disabled={!v.inStock}>
                        <span className="uppercase tracking-[0.04em]">{variantVolumeDisplayLabel(v.label)}</span>
                        {!v.inStock ? (
                          <span className="ml-2 text-muted-foreground">({t('sf.common.sold_out')})</span>
                        ) : null}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              {!isGiftCard && product.variants.length <= 1 && showVariantLabelOnPrice ? (
                <span className="shrink-0 text-[12px] font-normal uppercase tracking-[0.06em] text-foreground">
                  {variantVolumeLabel}
                </span>
              ) : null}
              {isGiftCard && product.variants.length > 1 ? (
                <Select
                  value={selectedVariant.id}
                  onValueChange={(value) => {
                    const next = product.variants.find((v) => v.id === value && v.inStock)
                    if (next) setSelectedVariant(next)
                  }}
                >
                  <SelectTrigger
                    size="sm"
                    aria-label={t('sf.pdp.gift_choose_amount')}
                    className="h-9 shrink-0 max-w-[52%] border border-foreground/20 bg-transparent px-2.5 text-[13px] font-semibold shadow-none tabular-nums [&_svg]:opacity-70"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end" className="min-w-[11rem]">
                    {product.variants.map((v) => (
                      <SelectItem key={v.id} value={v.id} disabled={!v.inStock}>
                        {`${formatPrice(v.price)}`}
                        {!v.inStock ? ` — ${t('sf.common.sold_out')}` : null}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              {isGiftCard && product.variants.length <= 1 ? (
                <span className="shrink-0 text-[12px] font-normal uppercase tracking-[0.2em] text-muted-foreground">
                  {formatPrice(selectedVariant.price)}
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!canPurchase || atcPhase !== 'idle'}
              aria-busy={atcPhase === 'loading'}
              className={cn(
                'flex h-12 w-full items-center justify-between gap-4 px-4 text-white transition-colors',
                canPurchase && atcPhase === 'idle'
                  ? 'bg-black hover:bg-neutral-950 active:bg-black'
                  : canPurchase && atcPhase === 'success'
                    ? 'bg-[#490004]'
                    : canPurchase && atcPhase === 'loading'
                      ? 'bg-neutral-800'
                      : 'cursor-not-allowed bg-neutral-400 text-neutral-900'
              )}
            >
              {atcPhase === 'loading' ? (
                <span className="flex flex-1 items-center justify-center gap-2 uppercase tracking-[0.18em]">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                  <span className="text-[11px] font-semibold">{t('sf.common.loading')}</span>
                </span>
              ) : atcPhase === 'success' ? (
                <span className="w-full truncate text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                  {t('sf.common.added_to_cart')}
                </span>
              ) : isGiftCard ? (
                <>
                  <span className="flex min-w-0 items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em]">
                    <Gift className="h-4 w-4 shrink-0" strokeWidth={1.4} aria-hidden />
                    <span className="truncate">{canPurchase ? t('sf.pdp.gift_prefix') : t('sf.pdp.unavailable')}</span>
                  </span>
                  <span className="shrink-0 text-[14px] font-medium tabular-nums">
                    {canPurchase ? formatPrice(selectedVariant.price) : '—'}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.26em]">
                    {canPurchase ? t('sf.common.add_to_cart') : t('sf.common.sold_out')}
                  </span>
                  <span className="text-[14px] font-medium tabular-nums">
                    {canPurchase ? formatPrice(stickyLineTotal) : ''}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* md+: single dense row */}
          <div className="hidden items-center gap-3 px-4 py-2.5 sm:gap-4 md:flex md:gap-5 md:px-10 md:py-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden bg-muted/40 ring-1 ring-foreground/10 sm:h-12 sm:w-12 md:h-14 md:w-14">
            <Image
              src={product.images[0] ?? '/images/product-1.jpg'}
              alt=""
              fill
              sizes="56px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-[13px] leading-tight text-foreground sm:text-[14px] md:text-[15px]">
              {product.name}
            </p>
            {!isGiftCard && showVariantLabelOnPrice ? (
              <p className="mt-0.5 truncate text-[9px] uppercase tracking-[0.22em] text-muted-foreground sm:text-[10px]">
                {variantVolumeLabel}
              </p>
            ) : isGiftCard ? (
              <p className="mt-0.5 text-[9px] uppercase tracking-[0.22em] text-muted-foreground sm:text-[10px]">
                {t('sf.pdp.digital_gift_card')}
              </p>
            ) : null}
          </div>
          {!isGiftCard && (
            <div className="inline-flex shrink-0 items-stretch border border-foreground/25">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label={t('sf.pdp.decrease_qty')}
                disabled={!canPurchase}
                className="flex h-10 w-9 items-center justify-center transition-colors hover:bg-foreground/5 disabled:opacity-40 md:h-11 md:w-10"
              >
                <Minus size={14} />
              </button>
              <span
                className="flex w-8 items-center justify-center text-center text-[12px] font-medium tabular-nums md:w-9"
                aria-live="polite"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label={t('sf.pdp.increase_qty')}
                disabled={!canPurchase}
                className="flex h-10 w-9 items-center justify-center transition-colors hover:bg-foreground/5 disabled:opacity-40 md:h-11 md:w-10"
              >
                <Plus size={14} />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!canPurchase || atcPhase !== 'idle'}
            aria-busy={atcPhase === 'loading'}
            className={cn(
              'flex h-10 shrink-0 items-center justify-center gap-2 border px-3 text-[10px] font-semibold uppercase tracking-[0.22em] transition-colors duration-200 sm:px-4 md:h-11 md:min-w-[200px] md:text-[11px] md:tracking-[0.26em]',
              canPurchase && atcPhase === 'idle'
                ? 'border-foreground bg-foreground text-background hover:bg-transparent hover:text-foreground'
                : canPurchase && atcPhase === 'success'
                  ? 'border-[#490004] bg-[#490004] text-white'
                  : canPurchase && atcPhase === 'loading'
                    ? 'border-foreground bg-foreground/90 text-background'
                    : 'cursor-not-allowed border-foreground/25 text-muted-foreground'
            )}
          >
            {atcPhase === 'loading' ? (
              <>
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                <span className="sr-only">{t('sf.common.loading')}</span>
              </>
            ) : atcPhase === 'success' ? (
              <span className="max-w-[min(100vw-8rem,220px)] truncate text-center text-white sm:max-w-none">
                {t('sf.common.added_to_cart')}
              </span>
            ) : isGiftCard ? (
              <>
                <Gift className="shrink-0" size={16} strokeWidth={1.4} aria-hidden />
                <span className="max-w-[min(100vw-8rem,220px)] truncate sm:max-w-none">
                  {canPurchase ? (
                    <>
                      <span className="md:hidden">{t('sf.pdp.gift_prefix')}</span>
                      <span className="hidden md:inline">
                        {`${t('sf.pdp.gift_prefix')} — ${formatPrice(selectedVariant.price)}`}
                      </span>
                    </>
                  ) : (
                    t('sf.pdp.unavailable')
                  )}
                </span>
              </>
            ) : (
              <>
                <CartIcon className="h-4 w-4 shrink-0" />
                <span className="max-w-[min(100vw-8rem,220px)] truncate sm:max-w-none">
                  {canPurchase ? (
                    <>
                      <span className="md:hidden">{t('sf.pdp.add_to_cart_price')}</span>
                      <span className="hidden md:inline">
                        {`${t('sf.pdp.add_price_prefix')} — ${formatPrice(stickyLineTotal)}`}
                      </span>
                    </>
                  ) : (
                    t('sf.common.sold_out')
                  )}
                </span>
              </>
            )}
          </button>
        </div>
        </div>
      </div>

      <div
        className={cn(
          'mx-auto max-w-[1440px] px-[15px] pt-8 pb-2 md:px-10 md:pt-10 md:pb-10 lg:px-14',
          // Sticky bar needs extra space, but pb-24 on mobile felt like unchanged “page” padding — use less on max-md.
          stickyAddVisible && 'max-md:!pb-[8rem] md:!pb-28'
        )}
      >
        {!isGiftCard && (
          <nav
            aria-label={t('sf.pdp.breadcrumb_aria')}
            className="mb-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground md:text-[11px]"
          >
            <Link href="/" className="hover:text-foreground transition-colors">
              {t('sf.breadcrumb.home')}
            </Link>
            <span aria-hidden>/</span>
            <Link href="/shop" className="hover:text-foreground transition-colors">
              {t('sf.nav.shop')}
            </Link>
            {product.category ? (
              <>
                <span aria-hidden>/</span>
                <Link
                  href={`/category/${product.category}`}
                  className="hover:text-foreground transition-colors"
                >
                  {humanizeSlug(product.category)}
                </Link>
              </>
            ) : null}
            <span aria-hidden>/</span>
            <span className="text-foreground">{product.name}</span>
          </nav>
        )}
        <div className="flex min-w-0 flex-col gap-10 md:gap-14 lg:gap-20">
          <div className="flex min-w-0 flex-col gap-10 md:flex-row md:items-start md:gap-14 lg:gap-20">
          {/* Gallery — sticky on md+; flex row + items-start avoids grid row-stretch sticky jank */}
          <div className="min-w-0 md:w-1/2 md:shrink-0 md:sticky md:z-10 md:top-40 lg:top-44">
            {isGiftCard ? (
              <div className="relative min-h-[clamp(300px,52vh,540px)] w-full min-w-0 overflow-hidden bg-[#f3ede2] md:min-h-[clamp(380px,62vh,720px)]">
                {/* Warm cream wash */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse 70% 45% at 18% 12%, rgba(255,252,243,0.95), transparent 60%), radial-gradient(ellipse 55% 40% at 88% 82%, rgba(176,149,108,0.22), transparent 55%)',
                  }}
                />

                {/* Outer plate with hairline gold frame, centered */}
                <div className="relative flex h-full items-center justify-center p-6 md:p-10">
                  <div className="relative aspect-[7/10] w-full max-w-[420px] overflow-hidden bg-gradient-to-br from-[#faf4e6] via-[#f4e9cf] to-[#d8c59a] shadow-[0_30px_60px_-30px_rgba(120,96,54,0.45)]">
                    {/* Inner gold hairline */}
                    <div className="pointer-events-none absolute inset-3 border border-[#b89a5e]/55 md:inset-4" />
                    <div className="pointer-events-none absolute inset-[14px] border border-[#b89a5e]/25 md:inset-[18px]" />

                    {/* Soft shimmer sweep */}
                    <div
                      className="pointer-events-none absolute inset-0 mix-blend-screen opacity-70"
                      style={{
                        background:
                          'linear-gradient(125deg, transparent 35%, rgba(255,255,255,0.55) 50%, transparent 65%)',
                      }}
                    />

                    {/* Giant monogram watermark */}
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -right-6 -bottom-10 select-none font-serif text-[240px] leading-none text-[#b89a5e]/15 md:text-[260px]"
                    >
                      D
                    </span>

                    {/* Card content */}
                    <div className="relative flex h-full flex-col justify-between p-7 md:p-9">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[9px] uppercase tracking-[0.4em] text-[#7a6436]">
                            Dimo Center
                          </p>
                          <p className="mt-1 text-[9px] uppercase tracking-[0.32em] text-[#8a7340]">
                            Parfumeri · Est. 1997
                          </p>
                        </div>
                        <span
                          className="relative z-[1] block h-7 w-7 shrink-0 md:h-8 md:w-8"
                          aria-hidden
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 131.95 129.42"
                            className="relative z-[1] block h-full w-full"
                            aria-hidden
                          >
                            <g fill="#4a3a16">
                              <path d="M91.8,104.53c-5.04,3.4-9.82,5.98-14.34,7.8-5.43,2.15-12.2,3.23-20.34,3.23-.59,0-1.16-.02-1.73-.03h-.05c-8.62-.27-16.27-2.52-22.91-6.81-7.08-4.55-12.57-10.81-16.45-18.76-3.65-7.45-5.56-15.85-5.8-25.21v-.07c.23-9.34,2.15-17.75,5.8-25.2,3.88-7.95,9.38-14.22,16.45-18.77,6.64-4.27,14.29-6.54,22.91-6.81h.05c.57-.02,1.14-.03,1.73-.03,8.14,0,14.91,1.08,20.34,3.24,4.52,1.8,9.29,4.39,14.34,7.78,1.01.66,2.02,1.36,3.04,2.1l1.11-1.48c-1.53-1.08-2.99-2.07-4.37-2.97-2.76-1.82-5.24-3.33-7.46-4.5-3.33-1.8-7.33-3.24-12.02-4.35-.59-.13-1.19-.27-1.8-.39-.07-.02-.15-.03-.22-.03-4.25-.84-9.18-1.24-14.81-1.24h-.92c-10.35,0-19.66,2.28-27.92,6.84-8.25,4.57-14.72,10.91-19.41,19.04-1.61,2.81-2.94,5.71-4,8.77-2.02,5.43-3.02,11.19-3.02,17.29,0,.25,0,.5.02.74-.02.24-.02.49-.02.74,0,6.15,1.02,11.97,3.07,17.43,1.04,3.01,2.37,5.88,3.95,8.64,4.69,8.13,11.16,14.49,19.41,19.04,8.25,4.55,17.56,6.84,27.92,6.84h.92c5.63,0,10.55-.4,14.81-1.24.08-.02.15-.02.22-.03.6-.12,1.21-.25,1.8-.39,4.69-1.11,8.69-2.55,12.02-4.34,2.22-1.19,4.71-2.69,7.46-4.52,1.38-.91,2.84-1.9,4.37-2.98l-1.11-1.48c-1.02.74-2.03,1.45-3.04,2.1" />
                              <path d="M123.36,31.35c-5.73-9.68-14.15-17.33-25.24-22.93C87.02,2.81,73.82,0,58.55,0H20.09v.37c.5.37.94.87,1.31,1.48h34.93c21.56,0,37.87,5.8,48.91,17.38,11.03,11.6,16.54,27.36,16.54,47.33,0,18.74-5.06,33.6-15.16,44.56-10.1,10.98-25.33,16.46-45.67,16.46H21.42c-.39.6-.82,1.09-1.33,1.48v.37h38.64c16.15,0,29.7-2.92,40.67-8.77,10.97-5.87,19.14-13.72,24.51-23.58,5.36-9.85,8.03-20.94,8.03-33.28s-2.86-22.78-8.59-32.44" />
                            </g>
                          </svg>
                        </span>
                      </div>

                      <div className="text-center">
                        <div className="mx-auto mb-3 h-px w-10 bg-[#b89a5e]/60" />
                        <p className="font-serif text-[28px] leading-none tracking-[0.14em] text-[#4a3a16] md:text-[34px]">
                          Gift
                        </p>
                        <p className="mt-1 font-serif text-[28px] italic leading-none tracking-[0.04em] text-[#4a3a16] md:text-[34px]">
                          Card
                        </p>
                        <div className="mx-auto mt-3 h-px w-10 bg-[#b89a5e]/60" />
                        <p className="mt-4 text-[9px] uppercase tracking-[0.36em] text-[#7a6436]">
                          Pour
                        </p>
                        <p className="mt-1 font-serif text-[18px] italic leading-tight text-[#4a3a16] md:text-[20px] break-words">
                          {[trimmed.firstName, trimmed.lastName].filter(Boolean).join(' ') || 'votre bien-aimé(e)'}
                        </p>
                        {giftRecipient.message.length > 0 && (
                          <p className="mx-auto mt-3 max-w-[90%] whitespace-pre-wrap break-words font-serif text-[11px] italic leading-snug text-[#5a4720] md:text-[12px]">
                            “{giftRecipient.message}”
                          </p>
                        )}
                      </div>

                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[9px] uppercase tracking-[0.3em] text-[#8a7340]">
                            Value
                          </p>
                          <p className="font-serif text-[20px] leading-none text-[#4a3a16] md:text-[22px]">
                            {formatPrice(selectedVariant.price)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] uppercase tracking-[0.3em] text-[#8a7340]">
                            Delivery
                          </p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-[0.26em] text-[#4a3a16]">
                            By email
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
            <div className="flex gap-4 md:gap-5">
              {product.images.length > 1 && (
                <div className="hidden md:flex flex-col gap-3">
                  {product.images.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImage(i)}
                      onDoubleClick={() => openLightbox(i)}
                      title="Double-click to enlarge"
                      aria-label={`View image ${i + 1} in gallery`}
                      className={cn(
                        'relative h-20 w-20 flex-none overflow-hidden bg-[#f7f7f5] transition-opacity',
                        activeImage === i ? 'ring-1 ring-foreground' : 'opacity-60 hover:opacity-100'
                      )}
                    >
                      <Image src={img} alt="" fill sizes="80px" className="object-cover" />
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => openLightbox(activeImage)}
                aria-label="Open product image in full screen"
                title="Click to enlarge"
                    className="relative min-h-[clamp(280px,42vh,480px)] w-full min-w-0 flex-1 cursor-zoom-in overflow-hidden bg-[#f7f7f5] text-left outline-none ring-offset-background transition-opacity hover:opacity-[0.98] focus-visible:ring-2 focus-visible:ring-foreground md:min-h-[clamp(520px,62vh,860px)]"
              >
                <Image
                  src={product.images[activeImage] ?? product.images[0]}
                  alt={`${product.brand} ${product.name}`}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-contain object-center"
                />
                <div className="pointer-events-none absolute right-4 top-4 z-[1] flex flex-col items-end gap-2">
                  {firstOrderPriceEligible && (
                    <span
                      className="bg-green-800 px-2 py-[3px] text-[9px] font-semibold uppercase tracking-[0.2em] text-background"
                      title={t('sf.header.first_order_checkout')}
                    >
                      {t('sf.header.first_order_badge')}
                    </span>
                  )}
                  {(product.discountPercentage ?? 0) > 0 && (
                    <span className="bg-red-600 px-3 py-1 text-[10px] uppercase tracking-[0.24em] text-white">
                      Sale
                    </span>
                  )}
                </div>
              </button>
            </div>

            {/* Mobile thumbnails */}
            {product.images.length > 1 && (
              <div className="mt-4 flex gap-3 md:hidden">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    onDoubleClick={() => openLightbox(i)}
                    title="Double-click to enlarge"
                    aria-label={`View image ${i + 1} in gallery`}
                    className={cn(
                      'relative h-16 w-16 flex-none overflow-hidden bg-[#f7f7f5] transition-opacity',
                      activeImage === i ? 'ring-1 ring-foreground' : 'opacity-60'
                    )}
                  >
                    <Image src={img} alt="" fill sizes="64px" className="object-cover" />
                  </button>
                ))}
              </div>
                )}
              </>
            )}

            <Dialog
              open={lightboxOpen}
              onOpenChange={(open) => {
                setLightboxOpen(open)
                if (!open) setActiveImage(lightboxIndex)
              }}
            >
              <DialogContent
                showCloseButton
                className={cn(
                  'fixed inset-0 left-0 top-0 z-[100] flex h-[100dvh] w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-zinc-950 p-0 shadow-none sm:max-w-none',
                  '[&_[data-slot=dialog-close]]:right-4 [&_[data-slot=dialog-close]]:top-4 [&_[data-slot=dialog-close]]:text-white [&_[data-slot=dialog-close]]:opacity-80 hover:[&_[data-slot=dialog-close]]:opacity-100'
                )}
              >
                <DialogTitle className="sr-only">
                  {product.name} — image {lightboxIndex + 1} of {product.images.length}
                </DialogTitle>
                <p className="sr-only" aria-live="polite">
                  Image {lightboxIndex + 1} of {product.images.length}
                </p>
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="shrink-0 border-b border-white/10 px-4 py-3 text-center">
                    <span className="text-[10px] uppercase tracking-[0.28em] text-white/60">
                      {product.brand}
                    </span>
                    <p className="mt-1 font-serif text-sm text-white md:text-base">{product.name}</p>
                  </div>
                  <div className="relative min-h-0 flex-1">
                    <div className="absolute inset-0 flex items-center justify-center p-4 md:p-10">
                      <div className="relative h-full w-full max-w-5xl">
                        <Image
                          src={product.images[lightboxIndex] ?? product.images[0]}
                          alt=""
                          fill
                          sizes="100vw"
                          className="object-contain"
                          priority
                        />
                      </div>
                    </div>
                    {product.images.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous image"
                          onClick={() => goLightbox(-1)}
                          className="absolute left-2 top-1/2 z-[1] flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/20 bg-black/40 text-white transition-colors hover:bg-black/60 md:left-4 md:h-12 md:w-12"
                        >
                          <ChevronLeft className="h-6 w-6" strokeWidth={1.25} />
                        </button>
                        <button
                          type="button"
                          aria-label="Next image"
                          onClick={() => goLightbox(1)}
                          className="absolute right-2 top-1/2 z-[1] flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/20 bg-black/40 text-white transition-colors hover:bg-black/60 md:right-4 md:h-12 md:w-12"
                        >
                          <ChevronRight className="h-6 w-6" strokeWidth={1.25} />
                        </button>
                      </>
                    )}
                  </div>
                  {product.images.length > 1 && (
                    <div className="shrink-0 border-t border-white/10 px-4 py-3">
                      <div className="mx-auto flex max-w-3xl justify-center gap-2 overflow-x-auto pb-1">
                        {product.images.map((img, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setLightboxIndex(i)}
                            aria-label={`Show image ${i + 1}`}
                            aria-current={i === lightboxIndex ? 'true' : undefined}
                            className={cn(
                              'relative h-14 w-14 shrink-0 overflow-hidden border transition-colors md:h-16 md:w-16',
                              i === lightboxIndex
                                ? 'border-white ring-1 ring-white'
                                : 'border-white/20 opacity-70 hover:opacity-100'
                            )}
                          >
                            <Image src={img} alt="" fill sizes="64px" className="object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Info column — min-w-0 so long copy wraps; md:w-1/2 pairs with gallery in flex row */}
          <div className="flex min-w-0 w-full flex-col md:w-1/2 md:min-w-0">
            {/* 1. Brand (left) + Reviews summary (right) — hidden for gift cards */}
            {isGiftCard ? (
              <div>
                <span className="text-[10px] uppercase tracking-[0.3em] text-foreground/80">
                  Dimo Center · Gift card
                </span>
              </div>
            ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href={`/brand/${brandSlug}`}
                className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground transition-colors"
              >
                {product.brand}
              </Link>
              <div className="flex items-center gap-2">
                <StarRow
                  rating={reviewSummary.average ?? 0}
                  size={13}
                  ariaLabel={t('sf.pdp.stars_aria_out_of_five').replace(
                    '{rating}',
                    (reviewSummary.average ?? 0).toFixed(1)
                  )}
                />
                {reviewSummary.count > 0 ? (
                  <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                    <span className="text-foreground">
                      {reviewSummary.average?.toFixed(1)}
                    </span>{' '}
                    · {reviewSummary.count}{' '}
                    {reviewSummary.count === 1
                      ? t('sf.pdp.review_noun_singular')
                      : t('sf.pdp.review_noun_plural')}
                  </p>
                ) : (
                  <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                    {t('sf.pdp.no_reviews_yet_short')}
                  </p>
                )}
              </div>
            </div>
            )}

            {/* 2. Title */}
            <h1 className="mt-4 min-w-0 max-w-full break-words font-serif text-2xl font-medium tracking-[0.08em] leading-tight md:text-3xl lg:text-[32px]">
              {product.name}
            </h1>

            {/* 4. Description (short) */}
            {shortDescriptionText && (
              <p className="mt-5 min-w-0 max-w-[min(100%,65ch)] text-[13px] leading-relaxed text-pretty break-normal text-foreground/70 md:text-sm">
                {shortDescriptionText}
              </p>
            )}

            {/* 5. Full description */}
            {safeDescription && (
              <div
                className={cn('mt-6 min-w-0', descriptionProseClass)}
                dangerouslySetInnerHTML={{ __html: safeDescription }}
              />
            )}

            {/* Rendered but hidden — legacy top notes & fragrance pyramid so SEO/structured
                data stays intact. Content is still parsed by the page, just not shown. */}
            <div className="hidden" aria-hidden>
              {product.showIngredients && product.ingredients && (
                <p>{product.ingredients}</p>
              )}
              {!product.showIngredients && product.topNotes && (
                <p>{product.topNotes}</p>
              )}
              {!product.showIngredients && product.middleNotes && (
                <p>{product.middleNotes}</p>
              )}
              {!product.showIngredients && product.baseNotes && (
                <p>{product.baseNotes}</p>
              )}
            </div>

            {/* Price */}
            <div className="py-5">
              <div className="flex flex-wrap items-center gap-3">
                <FirstOrderUnitPrice
                  unitPrice={selectedVariant.price}
                  compareAtPrice={selectedVariant.compareAtPrice}
                  eligible={firstOrderPriceEligible}
                  variant="pdp"
                  showBadge={false}
                />
                {showVariantLabelOnPrice && (
                  <p className="ml-auto text-[10px] tracking-[0.22em] uppercase text-muted-foreground">
                    {variantVolumeLabel}
                  </p>
                )}
              </div>
            </div>

            {/* Variant selector */}
            {product.variants.length > 1 && (
              <div className="mt-6">
                <p className="text-[10px] uppercase tracking-[0.28em] font-semibold text-foreground">
                  {isGiftCard ? t('sf.pdp.gift_choose_amount') : t('sf.pdp.format_label')}
                </p>
                {isGiftCard ? (
                  <GiftCardVariantSelect
                    variants={product.variants}
                    selectedVariant={selectedVariant}
                    onSelectVariant={setSelectedVariant}
                    firstOrderPriceEligible={firstOrderPriceEligible}
                  />
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {product.variants.map((v) => {
                      const unavailable = !v.inStock
                      const isSelected = selectedVariant.id === v.id
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={unavailable}
                          onClick={() => !unavailable && setSelectedVariant(v)}
                          aria-pressed={isSelected}
                          title={unavailable ? t('sf.pdp.variation_no_stock') : v.label}
                          className={cn(
                            'flex min-w-[96px] items-center gap-3 px-4 py-2.5 text-[12px] border transition-colors',
                            unavailable
                              ? 'justify-center md:justify-between cursor-not-allowed border-foreground/15 text-muted-foreground opacity-75'
                              : 'justify-center md:justify-between',
                            !unavailable &&
                              isSelected &&
                              'border-foreground bg-foreground text-background',
                            !unavailable &&
                              !isSelected &&
                              'border-foreground/30 text-foreground hover:border-foreground'
                          )}
                        >
                          <span className="tracking-[0.18em] uppercase">
                            {variantVolumeDisplayLabel(v.label)}
                          </span>
                          {unavailable ? (
                            <span className="hidden max-w-[11rem] text-right text-[10px] font-medium leading-snug tracking-[0.06em] text-muted-foreground md:block">
                              {t('sf.pdp.variation_no_stock')}
                            </span>
                          ) : (
                            <span className="hidden flex-col items-end text-[11px] tracking-[0.14em] md:flex">
                              {firstOrderPriceEligible ? (
                                <>
                                  <span
                                    className={cn(
                                      'font-medium tabular-nums',
                                      isSelected ? 'text-background' : 'text-foreground'
                                    )}
                                  >
                                    {formatPrice(firstOrderDisplayUnitPrice(v.price))}
                                  </span>
                                  <span
                                    className={cn(
                                      'text-[10px] line-through tabular-nums',
                                      isSelected ? 'text-background/55' : 'text-muted-foreground'
                                    )}
                                  >
                                    {formatPrice(v.price)}
                                  </span>
                                </>
                              ) : (
                                <span
                                  className={cn(
                                    'tabular-nums opacity-80',
                                    isSelected && 'text-background opacity-100'
                                  )}
                                >
                                  {formatPrice(v.price)}
                                </span>
                              )}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Quantity + CTAs — gift cards get a recipient form + simplified CTA */}
            <div ref={addToCartAnchorRef}>
            {isGiftCard ? (
              <div className="mt-8">
                <section
                  aria-label={t('sf.pdp.gift_recipient_section_aria')}
                  className="border border-foreground/15 bg-beige/30 p-5 md:p-6"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-serif text-[16px] leading-tight text-foreground">
                      {t('sf.pdp.gift_send_to_heading')}
                    </h2>
                    <span className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
                      {t('sf.pdp.gift_required_badge')}
                    </span>
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-foreground/70">
                    {t('sf.pdp.gift_recipient_intro')}
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="gift-firstName"
                        className="text-[10px] uppercase tracking-[0.28em] font-semibold text-foreground"
                      >
                        {t('sf.pdp.gift_first_name_label')}
                      </label>
                      <input
                        id="gift-firstName"
                        type="text"
                        autoComplete="off"
                        value={giftRecipient.firstName}
                        onChange={(e) =>
                          setGiftRecipient((s) => ({ ...s, firstName: e.target.value }))
                        }
                        onBlur={() => setGiftTouched((t) => ({ ...t, firstName: true }))}
                        className={cn(
                          'mt-2 h-11 w-full border bg-background px-3 text-[13px] text-foreground transition-colors outline-none focus:border-foreground',
                          giftTouched.firstName && giftErrors.firstName
                            ? 'border-red-500/60'
                            : 'border-foreground/20'
                        )}
                        maxLength={80}
                      />
                      {giftTouched.firstName && giftErrors.firstName && (
                        <p className="mt-1 text-[11px] text-red-600">
                          {giftErrors.firstName}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="gift-lastName"
                        className="text-[10px] uppercase tracking-[0.28em] font-semibold text-foreground"
                      >
                        {t('sf.pdp.gift_last_name_label')}
                      </label>
                      <input
                        id="gift-lastName"
                        type="text"
                        autoComplete="off"
                        value={giftRecipient.lastName}
                        onChange={(e) =>
                          setGiftRecipient((s) => ({ ...s, lastName: e.target.value }))
                        }
                        onBlur={() => setGiftTouched((t) => ({ ...t, lastName: true }))}
                        className={cn(
                          'mt-2 h-11 w-full border bg-background px-3 text-[13px] text-foreground transition-colors outline-none focus:border-foreground',
                          giftTouched.lastName && giftErrors.lastName
                            ? 'border-red-500/60'
                            : 'border-foreground/20'
                        )}
                        maxLength={80}
                      />
                      {giftTouched.lastName && giftErrors.lastName && (
                        <p className="mt-1 text-[11px] text-red-600">
                          {giftErrors.lastName}
                        </p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="gift-phone"
                        className="text-[10px] uppercase tracking-[0.28em] font-semibold text-foreground"
                      >
                        {t('sf.pdp.gift_phone_label')}
                      </label>
                      <div className="mt-2">
                        <StorefrontPhoneInput
                          id="gift-phone"
                          variant="pdp"
                          value={giftRecipient.phone}
                          onChange={(phone) =>
                            setGiftRecipient((s) => ({ ...s, phone }))
                          }
                          onBlur={() => setGiftTouched((t) => ({ ...t, phone: true }))}
                          invalid={giftTouched.phone && !!giftErrors.phone}
                          autoComplete="tel"
                        />
                      </div>
                      {giftTouched.phone && giftErrors.phone && (
                        <p className="mt-1 text-[11px] text-red-600">{giftErrors.phone}</p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="gift-email"
                        className="text-[10px] uppercase tracking-[0.28em] font-semibold text-foreground"
                      >
                        {t('sf.pdp.gift_email_optional_label')}
                      </label>
                      <input
                        id="gift-email"
                        type="email"
                        autoComplete="off"
                        inputMode="email"
                        value={giftRecipient.email}
                        onChange={(e) =>
                          setGiftRecipient((s) => ({ ...s, email: e.target.value }))
                        }
                        onBlur={() => setGiftTouched((t) => ({ ...t, email: true }))}
                        className={cn(
                          'mt-2 h-11 w-full border bg-background px-3 text-[13px] text-foreground transition-colors outline-none focus:border-foreground',
                          giftTouched.email && giftErrors.email
                            ? 'border-red-500/60'
                            : 'border-foreground/20'
                        )}
                        maxLength={160}
                      />
                      {giftTouched.email && giftErrors.email && (
                        <p className="mt-1 text-[11px] text-red-600">
                          {giftErrors.email}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                        {t('sf.pdp.gift_email_optional_helper')}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="gift-message"
                        className="flex items-baseline justify-between text-[10px] uppercase tracking-[0.28em] font-semibold text-foreground"
                      >
                        <span>{t('sf.pdp.gift_message_label')}</span>
                        <span className="text-[10px] font-normal tracking-[0.22em] text-muted-foreground">
                          {t('sf.pdp.gift_message_counter').replace(
                            '{current}',
                            String(giftRecipient.message.length)
                          )}
                        </span>
                      </label>
                      <textarea
                        id="gift-message"
                        rows={4}
                        value={giftRecipient.message}
                        onChange={(e) =>
                          setGiftRecipient((s) => ({
                            ...s,
                            message: e.target.value.slice(0, 600),
                          }))
                        }
                        className="mt-2 w-full resize-y border border-foreground/20 bg-background p-3 text-[13px] leading-relaxed text-foreground outline-none transition-colors focus:border-foreground"
                        maxLength={600}
                      />
                    </div>
                  </div>
                </section>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!canPurchase || atcPhase !== 'idle'}
                    aria-busy={atcPhase === 'loading'}
                    className={cn(
                      'flex h-14 w-full items-center justify-center gap-3 border text-[11px] uppercase tracking-[0.32em] font-semibold transition-colors duration-200',
                      canPurchase && atcPhase === 'idle'
                        ? 'border-foreground bg-foreground text-background hover:bg-transparent hover:text-foreground'
                        : canPurchase && atcPhase === 'success'
                          ? 'border-[#490004] bg-[#490004] text-white'
                          : canPurchase && atcPhase === 'loading'
                            ? 'border-foreground bg-foreground/90 text-background'
                            : 'cursor-not-allowed border-foreground/20 text-muted-foreground'
                    )}
                  >
                    {atcPhase === 'loading' ? (
                      <>
                        <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden />
                        <span className="sr-only">{t('sf.common.loading')}</span>
                      </>
                    ) : atcPhase === 'success' ? (
                      <span className="text-white">
                        {t('sf.common.added_to_cart')}
                      </span>
                    ) : (
                      <>
                        <Gift size={16} strokeWidth={1.4} />
                        {canPurchase ? (
                          <>
                            <span className="md:hidden">{t('sf.pdp.gift_offer_cta')}</span>
                            <span className="hidden md:inline">
                              {`${t('sf.pdp.gift_offer_cta')} — ${formatPrice(selectedVariant.price)}`}
                            </span>
                          </>
                        ) : (
                          t('sf.pdp.unavailable')
                        )}
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
            <div className="mt-7">
              <div className="flex flex-row items-stretch gap-2 md:gap-3">
                <div className="inline-flex shrink-0 items-center border border-foreground/30">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label={t('sf.pdp.decrease_qty')}
                    disabled={!canPurchase}
                    className="flex h-12 w-10 items-center justify-center transition-colors hover:bg-foreground/5 disabled:opacity-40 md:w-12"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center text-[13px] font-medium tabular-nums md:w-10" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label={t('sf.pdp.increase_qty')}
                    disabled={!canPurchase}
                    className="flex h-12 w-10 items-center justify-center transition-colors hover:bg-foreground/5 disabled:opacity-40 md:w-12"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!canPurchase || atcPhase !== 'idle'}
                  aria-busy={atcPhase === 'loading'}
                  className={cn(
                    'h-12 min-w-0 flex-1 border px-2 text-[10px] uppercase tracking-[0.2em] font-semibold transition-colors duration-200 md:px-3 md:text-[11px] md:tracking-[0.28em]',
                    'inline-flex items-center justify-center gap-2',
                    canPurchase && atcPhase === 'idle'
                      ? 'border-foreground text-foreground hover:bg-[#490004] hover:text-background hover:border-[#490004]'
                      : canPurchase && atcPhase === 'success'
                        ? 'border-[#490004] bg-[#490004] text-white hover:bg-[#490004] hover:text-white hover:border-[#490004]'
                        : canPurchase && atcPhase === 'loading'
                          ? 'border-foreground/60 text-foreground'
                          : 'cursor-not-allowed border-foreground/20 text-muted-foreground'
                  )}
                >
                  {atcPhase === 'loading' ? (
                    <>
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                      <span className="sr-only">{t('sf.common.loading')}</span>
                    </>
                  ) : atcPhase === 'success' ? (
                    <span className="truncate text-white">
                      {t('sf.common.added_to_cart')}
                    </span>
                  ) : canPurchase ? (
                    <>
                      <span className="md:hidden">{t('sf.pdp.add_to_cart_price')}</span>
                      <span className="hidden md:inline">
                        {`${t('sf.pdp.add_to_cart_price')} — ${formatPrice(
                          firstOrderPriceEligible
                            ? firstOrderDisplayLineTotal(selectedVariant.price, quantity)
                            : selectedVariant.price * quantity
                        )}`}
                      </span>
                    </>
                  ) : (
                    t('sf.common.out_of_stock')
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => wishlist.toggle(product)}
                  aria-label={
                    isWished ? t('sf.wishlist.remove_aria') : t('sf.wishlist.add_aria')
                  }
                  title={isWished ? t('sf.wishlist.remove_aria') : t('sf.wishlist.add_aria')}
                  className={cn(
                    'flex h-12 w-11 shrink-0 items-center justify-center border border-foreground/30 text-foreground transition-colors hover:bg-foreground/5 md:w-12',
                    isWished && 'border-foreground bg-foreground/5'
                  )}
                >
                  <Heart
                    size={16}
                    strokeWidth={1.5}
                    className={cn(isWished && 'fill-foreground')}
                  />
                </button>
              </div>
            </div>
            )}
            </div>

            {/* Ingredients or fragrance notes (mutually exclusive) */}
            {hasIngredients && (
              <section
                aria-label={t('sf.pdp.ingredients_section_aria')}
                className="mt-10 rounded-sm bg-beige/45 px-5 py-6 md:px-8 md:py-8"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-serif text-[18px] leading-tight text-foreground">
                    {t('sf.pdp.ingredients')}
                  </h2>
                  <span className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
                    {t('sf.pdp.ingredients_list')}
                  </span>
                </div>
                <ul className="mt-6 space-y-5">
                  <NotesRow label={t('sf.pdp.ingredients_list')} values={ingredientItems} />
                </ul>
              </section>
            )}
            {hasOlfactoryNotes && (
              <section
                aria-label={t('sf.pdp.olfactory_section_aria')}
                className="mt-10 rounded-sm bg-beige/45 px-5 py-6 md:px-8 md:py-8"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-serif text-[18px] leading-tight text-foreground">
                    {t('sf.pdp.olfactory')}
                  </h2>
                  <span className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
                    {t('sf.pdp.fragrance_pyramid')}
                  </span>
                </div>
                <ul className="mt-6 space-y-5">
                  {olfactoryNotes.top.length > 0 && (
                    <NotesRow label={t('sf.pdp.notes_top')} values={olfactoryNotes.top} />
                  )}
                  {olfactoryNotes.heart.length > 0 && (
                    <NotesRow label={t('sf.pdp.notes_heart')} values={olfactoryNotes.heart} />
                  )}
                  {olfactoryNotes.base.length > 0 && (
                    <NotesRow label={t('sf.pdp.notes_base')} values={olfactoryNotes.base} />
                  )}
                </ul>
              </section>
            )}

            {/* Accordions: Karakteristikat, How to use, Reviews — hidden for gift cards */}
            {!isGiftCard && (
            <Accordion
              type="multiple"
              className="mt-10 w-full border-t border-foreground/10"
            >
              <AccordionItem value="karakteristikat" className="border-foreground/10">
                <AccordionTrigger className="py-5 text-[11px] uppercase tracking-[0.28em] font-semibold hover:no-underline">
                  {t('sf.pdp.accordion_spec')}
                </AccordionTrigger>
                <AccordionContent>
                  <div className="pb-2 text-[13px] leading-relaxed text-foreground/80">
                    {productAttrEntries.length > 0 ? (
                      <dl className="divide-y divide-foreground/10">
                        {productAttrEntries.map(([name, values]) => (
                          <div
                            key={name}
                            className="grid grid-cols-[140px_1fr] gap-4 py-3 md:grid-cols-[180px_1fr]"
                          >
                            <dt className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                              {name}
                            </dt>
                            <dd className="text-[13px] text-foreground">
                              {values.join(', ')}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-foreground/70">
                        {t('sf.pdp.attr_coming_soon')}
                      </p>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>

              {product.howToUse?.trim() ? (
                <AccordionItem value="how-to-use" className="border-foreground/10">
                  <AccordionTrigger className="py-5 text-[11px] uppercase tracking-[0.28em] font-semibold hover:no-underline">
                    {t('sf.pdp.how_to_use')}
                  </AccordionTrigger>
                  <AccordionContent className="pb-2 text-[13px] leading-relaxed text-foreground/80">
                    {product.howToUse.trim()}
                  </AccordionContent>
                </AccordionItem>
              ) : null}

              <AccordionItem value="reviews" className="border-foreground/10">
                <AccordionTrigger className="py-5 text-[11px] uppercase tracking-[0.28em] font-semibold hover:no-underline">
                  {t('sf.pdp.reviews')}
                  {/* {reviewSummary.count > 0 && (
                    <span className="ml-2 text-[10px] font-normal tracking-[0.22em] text-muted-foreground">
                      ({reviewSummary.count})
                    </span>
                  )} */}
                </AccordionTrigger>
                <AccordionContent>
                  <ProductReviews
                    productSlug={product.slug}
                    initialData={initialReviews}
                    onSummaryChange={setReviewSummary}
                  />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
            )}

            {/* Reassurance row — hidden for digital gift cards */}
            {!isGiftCard && (
            <ul className="mt-10 grid grid-cols-1 gap-4 border-t border-foreground/10 pt-8 sm:grid-cols-3">
              <ReassuranceItem
                icon={<Truck size={18} strokeWidth={1.4} />}
                label={t('sf.pdp.reassurance_shipping_label')}
                sub={t('sf.pdp.reassurance_shipping_sub')}
              />
              <ReassuranceItem
                icon={<Gift size={18} strokeWidth={1.4} />}
                label={t('sf.pdp.reassurance_gift_label')}
                sub={t('sf.pdp.reassurance_gift_sub')}
              />
              <ReassuranceItem
                icon={<MapPin size={18} strokeWidth={1.4} />}
                label={t('sf.pdp.reassurance_stores_label')}
                sub={t('sf.pdp.reassurance_stores_sub')}
              />
            </ul>
            )}

            {/* Tags */}
            {product.tags.length > 0 && (
              <div
                className="mt-8 flex flex-wrap gap-2"
                style={{ display: 'none' }}
              >
                {product.tags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-foreground/20 px-3 py-1 text-[10px] uppercase tracking-[0.24em] text-muted-foreground capitalize"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          </div>

          {/* Gift card — full-width row below gallery + product details (z-index above sticky gallery) */}
          {isGiftCard && giftCardCopy && (
            <div className="relative z-[15] w-full bg-background pt-10 md:pt-14">
              <section
                aria-label={giftCardCopy.heroEyebrow}
                className="overflow-hidden border border-foreground/10 bg-gradient-to-br from-[#f8f1e2] via-[#fbf7ee] to-[#f1e7d2]"
              >
                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr]">
                  <div className="p-6 md:p-8">
                    <p className="text-[10px] uppercase tracking-[0.32em] text-[#8a7340]">
                      {giftCardCopy.heroEyebrow}
                    </p>
                    <h2 className="mt-3 font-serif text-[22px] italic leading-tight text-[#3f3416] md:text-[26px]">
                      {giftCardCopy.heroTitle}
                    </h2>
                    <p className="mt-3 text-[13px] leading-relaxed text-foreground/75">
                      {giftCardCopy.heroBody}
                    </p>
                  </div>
                  <div
                    aria-hidden
                    className="hidden w-px self-stretch bg-[#b89a5e]/30 md:block"
                  />
                  <div className="flex items-center gap-4 p-6 md:p-8">
                    <span className="font-serif text-[40px] leading-none text-[#b89a5e]/80">
                      “
                    </span>
                    <p className="font-serif text-[14px] italic leading-relaxed text-[#3f3416] md:text-[15px]">
                      {giftCardCopy.quote}
                      {giftCardCopy.quoteAttribution.trim() ? (
                        <span className="mt-2 block text-[10px] not-italic uppercase tracking-[0.3em] text-[#8a7340]">
                          {giftCardCopy.quoteAttribution}
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>
              </section>

              <section
                aria-label={giftCardCopy.ritualTitle}
                className="mt-10"
              >
                <div className="flex items-baseline justify-between gap-3 border-t border-foreground/10 pt-8">
                  <h2 className="font-serif text-[18px] leading-tight text-foreground">
                    {giftCardCopy.ritualTitle}
                  </h2>
                </div>
                <ol className="mt-7 grid grid-cols-1 gap-0 sm:grid-cols-3">
                  {giftCardCopy.ritualSteps.map((s, i) => (
                    <li
                      key={`${s.step}-${i}`}
                      className={cn(
                        'relative px-5 py-5 sm:px-6',
                        i > 0 &&
                          'border-t border-foreground/10 sm:border-l sm:border-t-0'
                      )}
                    >
                      <div className="font-serif text-[22px] leading-none text-[#b89a5e]">
                        {s.step}
                      </div>
                      <div className="mt-3 text-[11px] uppercase tracking-[0.28em] font-semibold text-foreground">
                        {s.title}
                      </div>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-foreground/75">
                        {s.body}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          )}
        </div>
      </div>
      <CandleGiftSetToast message={giftSetToast} onDismiss={() => setGiftSetToast(null)} />
    </div>
  )
}

function NotesRow({
  label,
  values,
}: {
  label: string
  values: string[]
}) {
  return (
    <li className="grid grid-cols-[110px_1fr] gap-x-4 gap-y-1 md:grid-cols-[140px_1fr]">
      <span className="text-[10px] uppercase tracking-[0.28em] font-semibold text-foreground">
        {label}
      </span>
      <span className="min-w-0 font-serif text-[14px] leading-relaxed text-foreground/85">
        {values.join(', ')}
      </span>
    </li>
  )
}

function ReassuranceItem({
  icon,
  label,
  sub,
}: {
  icon: React.ReactNode
  label: string
  sub: string
}) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-foreground/15 text-foreground">
        {icon}
      </span>
      <span className="min-w-0">
        <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-foreground">
          {label}
        </p>
        <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{sub}</p>
      </span>
    </li>
  )
}
