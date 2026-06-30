'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Minus, Plus, X } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useMerchandiseTotals } from '@/lib/use-merchandise-totals'
import { formatPrice } from '@/lib/admin/types'
import { validateCouponCode } from '@/actions/validate-coupon'
import { productEligibleForFirstOrderTen } from '@/lib/first-order-exclusions'
import { FirstOrderLineTotal } from '@/components/first-order-price'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/use-t'
import { cartLineVariantLabel } from '@/lib/variant-display-label'
import { sanitizeCartItems } from '@/lib/cart-line-sanitize'
import { useCandleGiftSetConfig } from '@/lib/use-candle-gift-set-config'
import { useCandleGiftSetNoticeMessage } from '@/lib/use-candle-gift-set-notice'
import { CandleGiftSetNoticeBanner } from '@/components/candle-gift-set-notice'

export function CartDrawer() {
  const t = useT()
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    removeItem,
    updateQuantity,
    subtotal,
    regularSubtotal,
    totalItems,
    appliedCoupon,
    setAppliedCoupon,
    couponDiscountAmount,
    firstOrderEligible,
    firstOrderExclusions,
    firstOrderDiscountPreview,
    estimatedMerchandiseTotal,
    getLineTotal,
    getEffectiveUnitPrice,
  } = useMerchandiseTotals()
  const { config: candleGiftSetConfig } = useCandleGiftSetConfig()
  const safeItems = useMemo(() => sanitizeCartItems(items), [items])
  const candleGiftSetNotice = useCandleGiftSetNoticeMessage(safeItems, candleGiftSetConfig)
  const hasFirstOrderApplicableMerchandise = safeItems.some((i) =>
    productEligibleForFirstOrderTen(i.product, firstOrderEligible, firstOrderExclusions)
  )
  const [couponInput, setCouponInput] = useState('')
  const [couponMsg, setCouponMsg] = useState<string | null>(null)
  const [couponLoading, setCouponLoading] = useState(false)

  async function applyCoupon() {
    setCouponMsg(null)
    setCouponLoading(true)
    const res = await validateCouponCode(
      couponInput,
      safeItems.map((i) => ({
        brandId: i.product.brandId ?? null,
        lineTotal: getLineTotal(i.product.id, i.variant.id),
        isGiftCard: i.product.isGiftCard === true,
      }))
    )
    setCouponLoading(false)
    if (res.ok) {
      if (res.kind === 'giftCard') {
        setAppliedCoupon({
          kind: 'giftCard',
          code: res.code,
          amount: res.amount,
        })
        setCouponMsg(
          t('sf.cart_page.applied_giftcard_msg').replace('{amount}', formatPrice(res.amount))
        )
      } else {
        setAppliedCoupon({
          kind: 'coupon',
          code: res.code,
          discountPercent: res.discountPercent,
          includedBrandIds: res.includedBrandIds,
          excludedBrandIds: res.excludedBrandIds,
        })
        setCouponMsg(
          t('sf.cart_page.applied_coupon_msg').replace('{percent}', String(res.discountPercent))
        )
      }
      setCouponInput('')
    } else {
      setCouponMsg(t(res.error))
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null)
    setCouponMsg(null)
  }

  return (
    <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
      <SheetContent
        side="right"
        hideClose
        overlayClassName="z-[250]"
        className="z-[250] flex w-full flex-col gap-0 border-border bg-background p-0 sm:max-w-md"
        aria-label={t('sf.nav.cart')}
      >
        <SheetHeader className="flex-row items-center justify-between border-b border-border p-0 px-6 py-5">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <SheetTitle className="font-serif text-xl font-normal text-foreground md:text-2xl">
              {t('sf.cart.title')}
              {totalItems > 0 && (
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  ({totalItems} {totalItems === 1 ? t('sf.cart.item_singular') : t('sf.cart.item_plural')})
                </span>
              )}
            </SheetTitle>
            {firstOrderEligible && hasFirstOrderApplicableMerchandise && (
              <span className="inline-flex shrink-0 items-center rounded-full border border-green-700/25 bg-green-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-green-900">
                {t('sf.cart.badge_first_order')}
              </span>
            )}
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            aria-label={t('sf.cart.close')}
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </SheetHeader>

        {safeItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted/30 text-muted-foreground">
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
              >
                <path d="M5 7h14l-1.3 11.5a2 2 0 0 1-2 1.5h-9.4a2 2 0 0 1-2-1.5L3 7h2z" />
                <path d="M8 7a4 4 0 0 1 8 0" />
              </svg>
            </div>
            <div>
              <p className="text-base font-medium text-foreground">{t('sf.cart.empty_title')}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {t('sf.cart.empty_sub')}
              </p>
            </div>
            <Link
              href="/shop"
              onClick={() => setIsCartOpen(false)}
              className="mt-2 border border-foreground bg-foreground px-6 py-2.5 text-sm font-medium text-background transition-colors hover:bg-background hover:text-foreground"
            >
              {t('sf.cart.browse_shop')}
            </Link>
          </div>
        ) : (
          <>
            <div className="border-b border-[#d9c9ac] bg-beige/45 px-6 py-3.5">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#c8a96e] text-[#8a6a39]"
                >
                  !
                </span>
                <div>
                  <p className="mt-1 text-sm text-[#5e4a2f]">{t('sf.cart.shipping_blurb')}</p>
                </div>
              </div>
            </div>

            <CandleGiftSetNoticeBanner message={candleGiftSetNotice} />

            {/* Items */}
            <div className="flex-1 divide-y divide-border overflow-y-auto">
              {safeItems.map((item) => {
                const lineFoEligible = productEligibleForFirstOrderTen(
                  item.product,
                  firstOrderEligible,
                  firstOrderExclusions
                )
                return (
                <div
                  key={`${item.product.id}-${item.variant.id}`}
                  className="flex gap-4 px-6 py-5"
                >
                  <Link
                    href={`/products/${item.product.slug}`}
                    onClick={() => setIsCartOpen(false)}
                    className="relative h-24 w-20 flex-none overflow-hidden bg-muted/40"
                  >
                    <Image
                      src={item.product.images[0] ?? '/images/product-1.jpg'}
                      alt={item.product.name}
                      fill
                      className="object-cover object-center"
                      sizes="80px"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        {item.product.brandId && !item.product.isGiftCard ? (
                          <p className="text-xs text-muted-foreground">{item.product.brand}</p>
                        ) : null}
                        <Link
                          href={`/products/${item.product.slug}`}
                          onClick={() => setIsCartOpen(false)}
                          className={cn(
                            'block text-[15px] font-medium leading-snug text-foreground hover:opacity-80',
                            item.product.brandId && !item.product.isGiftCard && 'mt-0.5'
                          )}
                        >
                          {item.product.name}
                        </Link>
                        {(() => {
                          const variantLineLabel = cartLineVariantLabel(item.variant.label)
                          return variantLineLabel ? (
                            <p className="mt-1 text-xs text-muted-foreground">{variantLineLabel}</p>
                          ) : null
                        })()}
                        {item.lineMeta?.discoverySet?.testerIds?.length ? (
                          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                            <span className="uppercase tracking-[0.2em] text-foreground/70">
                              {t('sf.testers.label')}
                            </span>{' '}
                            {(item.lineMeta.discoverySet.testerNames?.length
                              ? item.lineMeta.discoverySet.testerNames
                              : item.lineMeta.discoverySet.testerIds
                            ).join(' · ')}
                          </p>
                        ) : null}
                        {item.giftRecipient && (
                          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                            <span className="uppercase tracking-[0.2em] text-foreground/70">
                              {t('sf.cart.gift_to')}
                            </span>{' '}
                            {item.giftRecipient.firstName} {item.giftRecipient.lastName}
                            {item.giftRecipient.phone ? (
                              <>
                                {' '}
                                · {item.giftRecipient.phone}
                              </>
                            ) : null}
                            {item.giftRecipient.email ? (
                              <>
                                <br />
                                <span className="break-all">{item.giftRecipient.email}</span>
                              </>
                            ) : null}
                          </p>
                        )}
                      </div>
                      <div className="whitespace-nowrap text-sm font-medium">
                        <FirstOrderLineTotal
                          unitPrice={getEffectiveUnitPrice(
                            item.product.id,
                            item.variant.id,
                            item.quantity
                          )}
                          quantity={item.quantity}
                          eligible={lineFoEligible}
                        />
                      </div>
                    </div>

                    <div className="mt-auto flex items-end justify-between pt-4">
                      {item.product.isGiftCard ? (
                        <span className="text-sm tabular-nums text-muted-foreground">1</span>
                      ) : (
                        <div className="inline-flex items-center border border-border">
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.variant.id, item.quantity - 1)
                            }
                            aria-label={t('sf.pdp.decrease_qty')}
                            className="flex h-8 w-8 items-center justify-center hover:bg-muted/50"
                          >
                            <Minus size={14} strokeWidth={1.5} />
                          </button>
                          <span className="w-8 text-center text-sm tabular-nums">{item.quantity}</span>
                          <button
                            onClick={() =>
                              updateQuantity(item.product.id, item.variant.id, item.quantity + 1)
                            }
                            aria-label={t('sf.pdp.increase_qty')}
                            className="flex h-8 w-8 items-center justify-center hover:bg-muted/50"
                          >
                            <Plus size={14} strokeWidth={1.5} />
                          </button>
                        </div>
                      )}
                      <button
                        onClick={() => removeItem(item.product.id, item.variant.id)}
                        className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
                      >
                        {t('sf.common.remove')}
                      </button>
                    </div>
                  </div>
                </div>
                )
              })}
            </div>

            {/* Footer */}
            <div className="space-y-4 border-t border-border p-6">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{t('sf.cart.promo_label')}</p>
                {appliedCoupon ? (
                  <div className="mt-2 flex items-center justify-between border border-border bg-muted/20 px-3 py-2.5">
                    <span className="font-mono text-sm">{appliedCoupon.code}</span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    >
                      {t('sf.common.remove')}
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      placeholder={t('sf.cart.coupon_placeholder')}
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      className="h-10 flex-1 border border-border bg-background px-3 text-sm placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={couponLoading || !couponInput.trim()}
                      onClick={() => void applyCoupon()}
                      className={cn(
                        'h-10 shrink-0 border border-foreground px-4 text-sm font-medium transition-colors',
                        'hover:bg-[#490004] hover:text-background hover:border-[#490004]',
                        (couponLoading || !couponInput.trim()) &&
                          'cursor-not-allowed opacity-50 hover:bg-background hover:text-foreground'
                      )}
                    >
                      {t('sf.cart.coupon_apply')}
                    </button>
                  </div>
                )}
                {couponMsg && (
                  <p className="mt-2 text-sm text-muted-foreground">{couponMsg}</p>
                )}
              </div>

              <dl className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">{t('sf.cart.subtotal')}</dt>
                  <dd className="tabular-nums">
                    {regularSubtotal > subtotal + 0.0001 ? (
                      <span className="inline-flex items-baseline gap-2">
                        <span>{formatPrice(subtotal)}</span>
                        <span className="text-xs text-muted-foreground line-through">
                          {formatPrice(regularSubtotal)}
                        </span>
                      </span>
                    ) : (
                      formatPrice(subtotal)
                    )}
                  </dd>
                </div>
                {appliedCoupon && couponDiscountAmount > 0 && (
                  <div className="flex items-center justify-between">
                    <dt>
                      {appliedCoupon.kind === 'giftCard'
                        ? t('sf.cart.gift_card')
                        : `${t('sf.cart_page.coupon_label')} (${appliedCoupon.discountPercent}%)`}
                    </dt>
                    <dd className="tabular-nums">−{formatPrice(couponDiscountAmount)}</dd>
                  </div>
                )}
                {firstOrderEligible && firstOrderDiscountPreview > 0 && (
                  <div className="flex items-center justify-between text-green-800">
                    <dt>{t('sf.cart.first_order_discount_line')}</dt>
                    <dd className="tabular-nums">−{formatPrice(firstOrderDiscountPreview)}</dd>
                  </div>
                )}
              </dl>

              <div className="flex items-center justify-between border-t border-border pt-4 text-base font-medium">
                <span>{t('sf.cart.total')}</span>
                <span className="tabular-nums">{formatPrice(estimatedMerchandiseTotal)}</span>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href="/checkout"
                  onClick={() => setIsCartOpen(false)}
                  className="block border border-[#490004] bg-[#490004] px-6 py-3 text-center text-sm font-semibold text-[#f5f4eb] transition-colors hover:border-[#5c0810] hover:bg-[#5c0810]"
                >
                  {t('sf.cart.checkout')}
                </Link>
                <Link
                  href="/cart"
                  onClick={() => setIsCartOpen(false)}
                  className="block border border-[#664b30]/35 bg-beige/45 px-6 py-3 text-center text-sm font-medium text-[#241413] transition-colors hover:border-[#664b30]/55 hover:bg-beige/55"
                >
                  {t('sf.cart.view_full')}
                </Link>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
