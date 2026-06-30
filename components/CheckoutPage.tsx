'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CircleHelp, Gift, Truck } from 'lucide-react'
import { useMerchandiseTotals } from '@/lib/use-merchandise-totals'
import {
  checkoutUIViewSchema,
  checkoutUIViewToAddress,
  type CheckoutUIViewValues,
} from '@/lib/validation/checkout'
import { placeOrder } from '@/actions/place-order'
import { getCheckoutEligibility } from '@/actions/get-checkout-eligibility'
import { validateCouponCode } from '@/actions/validate-coupon'
import { formatPrice } from '@/lib/admin/types'
import {
  FREE_SHIPPING_THRESHOLD_LEK,
  firstOrderDiscountAmount,
  netMerchandiseLek,
  shippingLekAfterFreeShippingRule,
} from '@/lib/checkout-rules'
import {
  DEFAULT_FIRST_ORDER_EXCLUSIONS,
  firstOrderDiscountableMerchandiseSubtotal,
  productEligibleForFirstOrderTen,
  type FirstOrderExclusions,
} from '@/lib/first-order-exclusions'
import { cartLineVariantLabel } from '@/lib/variant-display-label'
import { giftCardRedemptionEligibleMerchandiseSubtotal } from '@/lib/coupon-brand-rules'
import { orderGiftCardCreditAmount, roundMoney } from '@/lib/pricing'
import { CASHBACK_ENABLED } from '@/lib/cashback'
import { citiesForCountry, FEES_LEK, SHIPPING_COUNTRIES } from '@/lib/shipping'
import { cn } from '@/lib/utils'
import { CheckoutSelect } from '@/components/checkout-select'
import { StorefrontPhoneInput } from '@/components/storefront-phone-input'
import { CheckoutAuthGate } from '@/components/checkout-auth-gate'
import { FirstOrderLineTotal } from '@/components/first-order-price'
import { RichStorefrontText } from '@/components/rich-storefront-text'
import { CartIcon } from '@/components/cart-icon'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useT } from '@/lib/i18n/use-t'
import { SITE_NAME } from '@/lib/site'

const checkoutSerifStyle: CSSProperties = {
  fontFamily: 'var(--font-libre-baskerville), ui-serif, Georgia, serif',
}

const fieldTextareaCls =
  'min-h-[108px] w-full resize-y rounded-[4px] border-[0.5px] border-[#c8c0a8] bg-white px-3 py-3 text-[15px] leading-relaxed text-[#241413] placeholder:text-[#998870] transition-[border-color,box-shadow] focus:border-[#490004] focus:shadow-[0_0_0_2px_rgba(73,0,4,0.08)] focus:outline-none'

const fieldInputCls =
  'h-12 w-full rounded-[4px] border-[0.5px] border-[#c8c0a8] bg-white px-3 text-[15px] text-[#241413] placeholder:text-[#998870] transition-[border-color,box-shadow] focus:border-[#490004] focus:shadow-[0_0_0_2px_rgba(73,0,4,0.08)] focus:outline-none'

const checkboxCls =
  'mt-0.5 h-4 w-4 shrink-0 rounded-[4px] border-[0.5px] border-[#c8c0a8] accent-[#490004] focus:outline-none focus:shadow-[0_0_0_2px_rgba(73,0,4,0.08)]'

const sectionTitleCls =
  'mb-4 border-b-[0.5px] border-[#d4ccba] pb-3 font-serif text-[20px] font-normal leading-snug text-[#241413]'

export type CheckoutPageProps = {
  /** Admin Settings → logo image URL; text fallback uses serif branding. */
  logoUrl?: string | null
}

export default function CheckoutPage({ logoUrl }: CheckoutPageProps = {}) {
  const t = useT()
  const tErr = (key?: string) => (key ? t(key) : undefined)
  const { data: session } = useSession()
  const router = useRouter()
  const {
    items,
    subtotal,
    regularSubtotal,
    appliedCoupon,
    setAppliedCoupon,
    couponDiscountAmount,
    getLineTotal,
    getEffectiveUnitPrice,
  } = useMerchandiseTotals()
  const [couponInput, setCouponInput] = useState('')
  const [couponMsg, setCouponMsg] = useState<string | null>(null)
  const [couponLoading, setCouponLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [firstOrderEligible, setFirstOrderEligible] = useState(false)
  const [firstOrderExclusions, setFirstOrderExclusions] = useState<FirstOrderExclusions>(
    DEFAULT_FIRST_ORDER_EXCLUSIONS
  )
  const [cashbackBalanceLek, setCashbackBalanceLek] = useState(0)
  const [giftCardBalanceLek, setGiftCardBalanceLek] = useState(0)
  const [useCashback, setUseCashback] = useState(false)
  const [cashbackToUseLek, setCashbackToUseLek] = useState(0)
  const [useGiftBalance, setUseGiftBalance] = useState(false)
  const [giftBalanceToUseLek, setGiftBalanceToUseLek] = useState(0)
  const [checkoutAuthSuccessEmail, setCheckoutAuthSuccessEmail] = useState<string | null>(null)
  const [isGiftOrder, setIsGiftOrder] = useState(false)
  const [giftMessage, setGiftMessage] = useState('')

  async function applyCheckoutCoupon() {
    setCouponMsg(null)
    setCouponLoading(true)
    const res = await validateCouponCode(
      couponInput,
      items.map((i) => ({
        brandId: i.product.brandId ?? null,
        lineTotal: getLineTotal(i.product.id, i.variant.id),
        isGiftCard: i.product.isGiftCard === true,
      })),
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
          t('sf.cart_page.applied_giftcard_msg').replace('{amount}', formatPrice(res.amount)),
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
          t('sf.cart_page.applied_coupon_msg').replace('{percent}', String(res.discountPercent)),
        )
      }
      setCouponInput('')
    } else {
      setCouponMsg(t(res.error))
    }
  }

  const form = useForm<CheckoutUIViewValues>({
    resolver: zodResolver(checkoutUIViewSchema),
    defaultValues: {
      email: '',
      firstName: '',
      lastName: '',
      address: '',
      phone: '',
      city: '',
      state: 'Albania',
      country: 'Albania',
      newsletter: false,
      saveInfo: false,
    },
  })

  const country = form.watch('country')
  const city = form.watch('city')
  const prevCountry = useRef(form.getValues('country'))

  const firstOrderDiscountableSubtotal = useMemo(
    () =>
      firstOrderDiscountableMerchandiseSubtotal(
        items.map((i) => ({
          lineTotal: getLineTotal(i.product.id, i.variant.id),
          isGiftCard: i.product.isGiftCard === true,
          brandId: i.product.brandId ?? null,
          productSlug: i.product.slug,
        })),
        firstOrderExclusions
      ),
    [items, firstOrderExclusions, getLineTotal],
  )

  const firstOrderDiscountPreview = useMemo(
    () =>
      firstOrderDiscountAmount(
        firstOrderDiscountableSubtotal,
        couponDiscountAmount,
        firstOrderEligible,
      ),
    [firstOrderDiscountableSubtotal, couponDiscountAmount, firstOrderEligible],
  )

  const giftCardRemainderLek = useMemo(() => {
    if (appliedCoupon?.kind !== 'giftCard') return 0
    const eligible = giftCardRedemptionEligibleMerchandiseSubtotal(
      items.map((i) => ({
        lineTotal: getLineTotal(i.product.id, i.variant.id),
        isGiftCard: i.product.isGiftCard === true,
      })),
    )
    const applied = orderGiftCardCreditAmount(eligible, appliedCoupon.amount)
    const face = Math.max(0, Math.floor(Number(appliedCoupon.amount)))
    return Math.max(0, face - Math.floor(roundMoney(applied)))
  }, [appliedCoupon, items, getLineTotal])

  const netAfterDiscounts = useMemo(
    () => netMerchandiseLek(subtotal, couponDiscountAmount, firstOrderDiscountPreview),
    [subtotal, couponDiscountAmount, firstOrderDiscountPreview],
  )

  const deliveryFee = useMemo(
    () => shippingLekAfterFreeShippingRule(netAfterDiscounts, country, city),
    [netAfterDiscounts, country, city],
  )

  const countryOptions = useMemo(
    () => SHIPPING_COUNTRIES.map((c) => ({ value: c, label: c })),
    [],
  )
  const cityOptions = useMemo(
    () => citiesForCountry(country).map((c) => ({ value: c, label: c })),
    [country],
  )

  const preCashbackTotal = useMemo(
    () => roundMoney(netAfterDiscounts + (deliveryFee ?? 0)),
    [netAfterDiscounts, deliveryFee],
  )

  const maxCashbackUse = useMemo(() => {
    if (!session?.user?.id || cashbackBalanceLek <= 0) return 0
    return Math.min(cashbackBalanceLek, Math.max(0, Math.floor(preCashbackTotal)))
  }, [session?.user?.id, cashbackBalanceLek, preCashbackTotal])

  const cashbackApplied = useMemo(() => {
    if (!useCashback || maxCashbackUse <= 0) return 0
    return Math.min(Math.max(0, Math.floor(cashbackToUseLek)), maxCashbackUse)
  }, [useCashback, cashbackToUseLek, maxCashbackUse])

  const afterCashbackTotal = useMemo(
    () => roundMoney(Math.max(0, preCashbackTotal - cashbackApplied)),
    [preCashbackTotal, cashbackApplied],
  )

  const maxGiftBalanceUse = useMemo(() => {
    if (!session?.user?.id || giftCardBalanceLek <= 0) return 0
    return Math.min(giftCardBalanceLek, Math.max(0, Math.floor(afterCashbackTotal)))
  }, [session?.user?.id, giftCardBalanceLek, afterCashbackTotal])

  const giftBalanceApplied = useMemo(() => {
    if (!useGiftBalance || maxGiftBalanceUse <= 0) return 0
    return Math.min(Math.max(0, Math.floor(giftBalanceToUseLek)), maxGiftBalanceUse)
  }, [useGiftBalance, giftBalanceToUseLek, maxGiftBalanceUse])

  const checkoutTotal = useMemo(
    () => roundMoney(Math.max(0, afterCashbackTotal - giftBalanceApplied)),
    [afterCashbackTotal, giftBalanceApplied],
  )

  const shippingTiersNote = useMemo(
    () =>
      t('sf.checkout_page.shipping_tiers_note')
        .replace('{threshold}', formatPrice(FREE_SHIPPING_THRESHOLD_LEK))
        .replace('{tirana}', formatPrice(FEES_LEK.albaniaTirana))
        .replace('{albania}', formatPrice(FEES_LEK.albaniaOther))
        .replace('{kosovo}', formatPrice(FEES_LEK.kosovo)),
    [t],
  )

  useEffect(() => {
    if (session?.user?.email) form.setValue('email', session.user.email ?? '')
    if (session?.user?.name) {
      const parts = session.user.name.trim().split(/\s+/)
      form.setValue('firstName', parts[0] ?? '')
      form.setValue('lastName', parts.slice(1).join(' ') ?? '')
    }
  }, [session?.user?.email, session?.user?.name, form])

  useEffect(() => {
    if (!session?.user?.id) {
      setFirstOrderEligible(false)
      return
    }
    let cancelled = false
    void getCheckoutEligibility().then((r) => {
      if (!cancelled) {
        setFirstOrderEligible(r.firstOrderEligible)
        setFirstOrderExclusions(r.firstOrderExclusions)
        setCashbackBalanceLek(r.cashbackBalanceLek)
        setGiftCardBalanceLek(r.giftCardBalanceLek)
      }
    })
    return () => {
      cancelled = true
    }
  }, [session?.user?.id])

  useEffect(() => {
    if (maxCashbackUse <= 0) setUseCashback(false)
  }, [maxCashbackUse])

  useEffect(() => {
    if (maxGiftBalanceUse <= 0) setUseGiftBalance(false)
  }, [maxGiftBalanceUse])

  useEffect(() => {
    if (useCashback && maxCashbackUse > 0) {
      setCashbackToUseLek((prev) => (prev === 0 ? maxCashbackUse : Math.min(prev, maxCashbackUse)))
    }
    if (!useCashback) setCashbackToUseLek(0)
  }, [useCashback, maxCashbackUse])

  useEffect(() => {
    if (useGiftBalance && maxGiftBalanceUse > 0) {
      setGiftBalanceToUseLek((prev) =>
        prev === 0 ? maxGiftBalanceUse : Math.min(prev, maxGiftBalanceUse),
      )
    }
    if (!useGiftBalance) setGiftBalanceToUseLek(0)
  }, [useGiftBalance, maxGiftBalanceUse])

  useEffect(() => {
    form.setValue('state', country)
  }, [country, form])

  useEffect(() => {
    if (prevCountry.current !== country) {
      form.setValue('city', '')
      prevCountry.current = country
    }
  }, [country, form])

  useEffect(() => {
    if (!submitting) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [submitting])

  async function onSubmit(data: CheckoutUIViewValues) {
    setFormError(null)
    setSubmitting(true)
    try {
      const addressPayload = checkoutUIViewToAddress(data)
      const lines = items.map((i) => ({
        productId: i.product.id,
        variantId: i.variant.id,
        quantity: i.quantity,
        giftRecipient: i.giftRecipient,
        lineMeta: i.lineMeta,
      }))
      const result = await placeOrder({
        ...addressPayload,
        lines,
        couponCode: appliedCoupon?.code,
        cashbackToUseLek: useCashback ? cashbackApplied : 0,
        giftCardBalanceToUseLek: useGiftBalance ? giftBalanceApplied : 0,
        isGiftOrder,
        giftMessage: isGiftOrder ? giftMessage : '',
      })
      if (result.ok) {
        router.push(`/success?order=${encodeURIComponent(result.orderNumber)}`)
        // Keep submitting true until this view unmounts so the loader stays up through navigation.
      } else {
        setSubmitting(false)
        setFormError(
          'error' in result ? t(result.error) : t('sf.checkout_page.error_generic'),
        )
      }
    } catch {
      setSubmitting(false)
      setFormError(t('sf.checkout_page.error_generic'))
    }
  }

  const orderSummaryInner = (
    <>
      <ul>
        {items.map((item) => {
          const variantLineLabel = cartLineVariantLabel(item.variant.label)
          const hasDiscoveryMeta = Boolean(item.lineMeta?.discoverySet?.testerIds?.length)
          return (
          <li
            key={`${item.product.id}-${item.variant.id}`}
            className="border-b-[0.5px] border-[#d4ccba] py-4 first:pt-0 last:border-b-0"
          >
            <div className="flex gap-4">
              <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[4px] bg-white">
                <Image
                  src={item.product.images[0]}
                  alt={item.product.name}
                  fill
                  className="object-cover"
                  sizes="68px"
                />
                <span className="absolute right-1 top-1 flex min-h-[1.25rem] min-w-[1.25rem] items-center justify-center rounded-full bg-[#490004] px-1.5 text-[10px] font-semibold tabular-nums text-[#F5F4EB]">
                  {item.quantity}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 flex-1 text-[15px] font-medium leading-snug text-[#241413]">
                    {item.product.name}
                  </p>
                  <div className="shrink-0 pt-0.5">
                    <FirstOrderLineTotal
                      variant="checkout"
                      unitPrice={getEffectiveUnitPrice(
                        item.product.id,
                        item.variant.id,
                        item.quantity
                      )}
                      quantity={item.quantity}
                      eligible={productEligibleForFirstOrderTen(
                        item.product,
                        firstOrderEligible,
                        firstOrderExclusions
                      )}
                    />
                  </div>
                </div>
                {variantLineLabel ? (
                  <p className="mt-1 text-sm text-[#664B30]">{variantLineLabel}</p>
                ) : null}
                {hasDiscoveryMeta ? (
                  <p className="mt-2 text-xs leading-relaxed text-[#998870]">
                    <span className="font-medium uppercase tracking-wide text-[#664B30]">
                      {t('sf.discovery.testers_label')}
                    </span>{' '}
                    {(
                      item.lineMeta?.discoverySet?.testerNames?.length
                        ? item.lineMeta.discoverySet.testerNames
                        : item.lineMeta?.discoverySet?.testerIds
                    )?.join(' · ')}
                  </p>
                ) : null}
              </div>
            </div>
          </li>
          )
        })}
      </ul>

      <div className="mt-5 border-t-[0.5px] border-[#d4ccba] pt-5">
        {appliedCoupon ? (
          <div className="flex items-center justify-between rounded-[4px] border-[0.5px] border-[#c8c0a8] bg-white px-3 py-2.5">
            <span className="font-mono text-xs tracking-wide text-[#241413]">{appliedCoupon.code}</span>
            <button
              type="button"
              onClick={() => setAppliedCoupon(null)}
              className="text-xs font-medium text-[#490004] underline decoration-[0.5px] underline-offset-2 hover:text-[#5a0005]"
            >
              {t('sf.common.remove')}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="checkout-coupon-code"
              className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#664B30]"
            >
              {t('sf.cart.coupon_enter')}
            </label>
            <div className="flex gap-2">
              <input
                id="checkout-coupon-code"
                className={cn(fieldInputCls, 'h-11 flex-1 text-sm')}
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                autoComplete="off"
              />
              <button
                type="button"
                disabled={couponLoading || !couponInput.trim()}
                onClick={() => void applyCheckoutCoupon()}
                className={cn(
                  'h-11 shrink-0 rounded-[4px] border-[0.5px] border-[#490004] bg-transparent px-5 text-sm font-medium uppercase tracking-[0.06em] text-[#490004] transition-colors hover:bg-[#490004]/[0.06]',
                  (couponLoading || !couponInput.trim()) && 'cursor-not-allowed opacity-50',
                )}
              >
                {t('sf.cart.coupon_apply')}
              </button>
            </div>
          </div>
        )}
        {couponMsg && (
          <div className="mt-2 text-xs text-[#664B30]">
            <RichStorefrontText>{couponMsg}</RichStorefrontText>
          </div>
        )}
        {appliedCoupon?.kind === 'giftCard' && giftCardRemainderLek > 0 && (
          <div
            className="mt-3 rounded-[4px] border-[0.5px] border-[#664b30]/25 bg-[#fffbe6]/80 px-3 py-2.5 text-xs leading-relaxed text-[#241413]"
            role="status"
          >
            <p>
              {t('sf.checkout_page.gift_card_remainder').replace(
                '{remaining}',
                formatPrice(giftCardRemainderLek),
              )}
            </p>
            {session?.user?.id && (
              <p className="mt-1 text-[#664B30]">
                {t('sf.checkout_page.gift_card_remainder_saved')}
              </p>
            )}
          </div>
        )}
      </div>

      <dl className="mt-6 space-y-2.5 text-[15px] text-[#241413]">
        <div className="flex justify-between gap-3">
          <dt className="text-[#664B30]">{t('sf.cart.subtotal')}</dt>
          <dd className="tabular-nums text-[#241413]">
            {regularSubtotal > subtotal ? (
              <span className="inline-flex items-baseline gap-2">
                <span>{formatPrice(subtotal)}</span>
                <span className="text-sm text-[#998870] line-through">
                  {formatPrice(regularSubtotal)}
                </span>
              </span>
            ) : (
              formatPrice(subtotal)
            )}
          </dd>
        </div>
        {appliedCoupon && couponDiscountAmount > 0 && (
          <div className="flex justify-between gap-3 text-[#490004]">
            <dt className="text-[#664B30]">
              {appliedCoupon.kind === 'giftCard'
                ? t('sf.cart.gift_card')
                : `${t('sf.cart_page.coupon_label')} (${appliedCoupon.discountPercent}%)`}
            </dt>
            <dd className="font-medium tabular-nums">−{formatPrice(couponDiscountAmount)}</dd>
          </div>
        )}
        {session && firstOrderEligible && firstOrderDiscountPreview > 0 && (
          <div className="flex justify-between gap-3 text-[#490004]">
            <dt className="text-[#664B30]">Zbritje porosi e parë (−10%)</dt>
            <dd className="font-medium tabular-nums">−{formatPrice(firstOrderDiscountPreview)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <dt className="flex items-center gap-1.5 text-[#664B30]">
            <span>{t('sf.cart.shipping_label')}</span>
            <ShippingInfoHint
              note={shippingTiersNote}
              ariaLabel={t('sf.checkout_page.shipping_info_aria')}
            />
          </dt>
          <dd className="tabular-nums">
            {deliveryFee === null
              ? t('sf.checkout_page.shipping_fee_unknown')
              : deliveryFee === 0
                ? t('sf.checkout_page.shipping_free')
                : formatPrice(deliveryFee)}
          </dd>
        </div>
        {cashbackApplied > 0 && (
          <div className="flex justify-between gap-3 text-[#490004]">
            <dt className="text-[#664B30]">{t('sf.checkout_page.cashback_line')}</dt>
            <dd className="font-medium tabular-nums">−{formatPrice(cashbackApplied)}</dd>
          </div>
        )}
        {giftBalanceApplied > 0 && (
          <div className="flex justify-between gap-3 text-[#490004]">
            <dt className="text-[#664B30]">{t('sf.checkout_page.gift_balance_line')}</dt>
            <dd className="font-medium tabular-nums">−{formatPrice(giftBalanceApplied)}</dd>
          </div>
        )}
      </dl>

      <div className="mt-6 border-t-[0.5px] border-[#d4ccba] pt-5">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-[15px] font-medium text-[#241413]">{t('sf.cart.total')}</span>
          <div className="text-right">
            <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.08em] text-[#998870]">
              {t('sf.order_summary.currency_hint')}
            </span>
            <span className="text-2xl font-bold tabular-nums text-[#490004]">
              {formatPrice(checkoutTotal)}
            </span>
          </div>
        </div>
      </div>
    </>
  )

  if (items.length === 0 && !submitting) {
    return (
      <div className="min-h-screen bg-[#F5F4EB] font-sans text-[#241413] antialiased">
        <header className="w-full bg-[#241413] px-4 py-4 sm:px-6 lg:px-10">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <Link href="/" className="inline-block max-w-[min(280px,72vw)] transition-opacity hover:opacity-90">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- same pattern as Header for admin uploads
                <img
                  src={logoUrl}
                  alt={SITE_NAME}
                  className="h-8 w-auto max-h-9 object-contain object-left brightness-0 invert-[0.92] sm:h-9"
                />
              ) : (
                <p
                  className="font-serif text-lg font-normal tracking-[0.28em] text-[#FFFBE6] sm:text-xl"
                  style={checkoutSerifStyle}
                >
                  {SITE_NAME.toUpperCase()}
                </p>
              )}
            </Link>
            <Link
              href="/cart"
              className="rounded p-2 text-[#FFFBE6] transition-opacity hover:opacity-80"
              aria-label={t('sf.nav.cart')}
            >
              <CartIcon className="h-6 w-6" />
            </Link>
          </div>
        </header>
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 md:py-24 lg:px-10">
          <p className="text-[#664B30]">{t('sf.cart_page.empty_long')}</p>
          <Link
            href="/shop"
            className="mt-4 inline-block text-sm font-medium text-[#490004] underline decoration-[0.5px] underline-offset-[3px] hover:text-[#5a0005]"
          >
            {t('sf.cart_page.go_to_shop')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F5F4EB] font-sans text-[#241413] antialiased">
      <header className="w-full bg-[#241413] px-4 py-4 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link
            href="/"
            className="inline-block max-w-[min(280px,72vw)] transition-opacity hover:opacity-90"
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- same pattern as Header for admin uploads
              <img
                src={logoUrl}
                alt={SITE_NAME}
                className="h-8 w-auto max-h-9 object-contain object-left brightness-0 invert-[0.92] sm:h-9"
              />
            ) : (
              <p
                className="font-serif text-lg font-normal tracking-[0.28em] text-[#FFFBE6] sm:text-xl"
                style={checkoutSerifStyle}
              >
                {SITE_NAME.toUpperCase()}
              </p>
            )}
          </Link>
          <Link
            href="/cart"
            className="rounded p-2 text-[#FFFBE6] transition-opacity hover:opacity-80"
            aria-label={t('sf.nav.cart')}
          >
            <CartIcon className="h-6 w-6" />
          </Link>
        </div>
      </header>

      <nav
        className="border-b-[0.5px] border-[#d4ccba] bg-[#F5F4EB] px-4 py-3.5 sm:px-6 lg:px-10"
        aria-label="Checkout"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11px] uppercase tracking-[0.08em]">
          <span className="font-medium text-[#241413]">Kontakti</span>
          <span className="text-[#664B30]" aria-hidden>
            ·
          </span>
          <span className="text-[#664B30]">Transporti</span>
          <span className="text-[#664B30]" aria-hidden>
            ·
          </span>
          <span className="text-[#664B30]">Pagesa</span>
        </div>
      </nav>

      <div className="mx-auto flex w-full max-w-6xl flex-col lg:flex-row lg:items-stretch">
        <div className="min-w-0 flex-1 bg-[#F5F4EB] px-4 pb-16 pt-8 sm:px-6 lg:px-10 lg:py-12">
          <section
            className="mb-8 border-[0.5px] border-[#c8c0a8] bg-white lg:hidden"
            aria-labelledby="checkout-mobile-order-summary"
          >
            <div className="border-b-[0.5px] border-[#d4ccba] px-4 py-4">
              <h2
                id="checkout-mobile-order-summary"
                className="text-[15px] font-medium text-[#241413]"
              >
                {t('sf.order_summary.title')}
              </h2>
              <p className="mt-1 text-[12px] text-[#664B30]">
                {items.length}{' '}
                {items.length === 1 ? t('sf.cart.item_singular') : t('sf.cart.item_plural')}
              </p>
            </div>
            <div className="px-4 pb-6 pt-4">{orderSummaryInner}</div>
          </section>

          <div className="mx-auto w-full max-w-xl lg:max-w-lg">
            {!session && (
              <CheckoutAuthGate
                onAuthenticated={({ email, firstName, lastName }) => {
                  form.setValue('email', email)
                  if (firstName) form.setValue('firstName', firstName)
                  if (lastName) form.setValue('lastName', lastName)
                  setCheckoutAuthSuccessEmail(email)
                }}
              />
            )}
            {checkoutAuthSuccessEmail && session?.user?.email && (
              <p className="mb-6 border-[0.5px] border-[#c8c0a8] bg-[#FFFBE6] px-3.5 py-2.5 text-sm text-[#241413]">
                Jeni identifikuar si {checkoutAuthSuccessEmail}. 10% zbritja juaj do aplikohet në fund.
              </p>
            )}
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
              {/* Contact */}
              <section>
                <h2 className={sectionTitleCls} style={checkoutSerifStyle}>
                  {t('sf.checkout_page.section_contact')}
                </h2>
                <Field
                  label={t('sf.checkout_page.field_email')}
                  error={tErr(form.formState.errors.email?.message)}
                >
                  <input
                    type="email"
                    autoComplete="email"
                    className={fieldInputCls}
                    placeholder={t('sf.checkout_page.email_placeholder')}
                    {...form.register('email')}
                  />
                </Field>
              </section>

              {/* Delivery */}
              <section>
                <h2 className={sectionTitleCls} style={checkoutSerifStyle}>
                  {t('sf.checkout_page.section_delivery')}
                </h2>
                <div className="space-y-[5px]">
                  <Field
                    label={t('sf.checkout_page.field_country')}
                    error={tErr(form.formState.errors.country?.message)}
                  >
                    <Controller
                      name="country"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <CheckoutSelect
                          inputId="checkout-country"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          options={countryOptions}
                          invalid={!!fieldState.error}
                        />
                      )}
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-[5px] sm:grid-cols-2">
                    <Field
                      label={t('sf.checkout_page.field_first_name')}
                      error={tErr(form.formState.errors.firstName?.message)}
                    >
                      <input className={fieldInputCls} autoComplete="given-name" {...form.register('firstName')} />
                    </Field>
                    <Field
                      label={t('sf.checkout_page.field_last_name')}
                      error={tErr(form.formState.errors.lastName?.message)}
                    >
                      <input className={fieldInputCls} autoComplete="family-name" {...form.register('lastName')} />
                    </Field>
                  </div>

                  <Field label={t('sf.checkout_page.field_address_line')} error={tErr(form.formState.errors.address?.message)}>
                    <input
                      className={fieldInputCls}
                      autoComplete="street-address"
                      {...form.register('address')}
                    />
                  </Field>

                  <Field label={t('sf.checkout_page.field_city')} error={tErr(form.formState.errors.city?.message)}>
                    <Controller
                      name="city"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <CheckoutSelect
                          inputId="checkout-city"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          options={cityOptions}
                          placeholder={t('sf.checkout_page.city_placeholder')}
                          invalid={!!fieldState.error}
                          isClearable
                        />
                      )}
                    />
                  </Field>

                  <input type="hidden" {...form.register('state')} />

                  <Field label={t('sf.checkout_page.field_phone')} error={tErr(form.formState.errors.phone?.message)}>
                    <div className="relative">
                      <Controller
                        name="phone"
                        control={form.control}
                        render={({ field, fieldState }) => (
                          <StorefrontPhoneInput
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            id="checkout-phone"
                            autoComplete="tel"
                            invalid={!!fieldState.error}
                            className="pr-11"
                          />
                        )}
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#998870]"
                        title={t('sf.checkout_page.phone_tooltip')}
                        aria-label={t('sf.checkout_page.phone_tooltip')}
                      >
                        <CircleHelp className="h-5 w-5" strokeWidth={1.5} aria-hidden />
                      </button>
                    </div>
                  </Field>
                </div>
              </section>

              {/* Shipping method */}
              <section>
                <h2 className={sectionTitleCls} style={checkoutSerifStyle}>
                  {t('sf.checkout_page.section_shipping_method')}
                </h2>
                <div className="rounded-[4px] border-[0.5px] border-[#c8c0a8] bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[0.5px] border-[#c8c0a8] bg-white text-[#664B30]">
                        <Truck className="h-5 w-5" strokeWidth={1.5} />
                      </span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-[#241413]">
                          <span>{t('sf.checkout_page.shipping_tiers_heading')}</span>
                          <ShippingInfoHint
                            note={shippingTiersNote}
                            ariaLabel={t('sf.checkout_page.shipping_info_aria')}
                          />
                        </p>
                        <p className="mt-0.5 text-xs text-[#664B30]">
                          {deliveryFee === null
                            ? t('sf.checkout_page.shipping_fee_unknown')
                            : deliveryFee === 0
                              ? t('sf.checkout_page.shipping_free')
                              : formatPrice(deliveryFee)}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-[#241413]">
                      {deliveryFee === null
                        ? t('sf.checkout_page.shipping_fee_unknown')
                        : deliveryFee === 0
                          ? t('sf.checkout_page.shipping_free')
                          : formatPrice(deliveryFee)}
                    </span>
                  </div>
                </div>
              </section>

              <section>
                <h2 className={sectionTitleCls} style={checkoutSerifStyle}>
                  {t('sf.checkout_page.section_gift_order')}
                </h2>
                <div className="rounded-[4px] border-[0.5px] border-[#c8c0a8] bg-white p-4 sm:p-5">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      className={cn(checkboxCls, 'mt-2')}
                      checked={isGiftOrder}
                      onChange={(e) => {
                        setIsGiftOrder(e.target.checked)
                        if (!e.target.checked) setGiftMessage('')
                      }}
                    />
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[0.5px] border-[#c8c0a8] bg-[#FFFBE6] text-[#490004]">
                        <Gift className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="text-sm font-medium leading-snug text-[#241413]">
                          {t('sf.checkout_page.gift_order_checkbox')}
                        </p>
                      </div>
                    </div>
                  </label>

                  {isGiftOrder && (
                    <div className="mt-4 border-t-[0.5px] border-[#d4ccba] pt-4">
                      <label htmlFor="checkout-gift-message" className="block min-w-0">
                        <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#664B30]">
                          {t('sf.checkout_page.gift_message_label')}
                        </span>
                        <span className="mt-1 block text-[11px] normal-case tracking-normal text-[#998870]">
                          ({t('sf.checkout_page.gift_message_optional')})
                        </span>
                        <textarea
                          id="checkout-gift-message"
                          value={giftMessage}
                          onChange={(e) => setGiftMessage(e.target.value)}
                          maxLength={500}
                          rows={4}
                          placeholder={t('sf.checkout_page.gift_message_placeholder')}
                          className={cn(fieldTextareaCls, 'mt-2')}
                        />
                      </label>
                    </div>
                  )}
                </div>
              </section>

              {CASHBACK_ENABLED && session?.user?.id && cashbackBalanceLek > 0 && (
                <section className="rounded-[4px] border-[0.5px] border-[#c8c0a8] bg-white p-5">
                  <h3 className="border-b-[0.5px] border-[#d4ccba] pb-2 font-serif text-[18px] font-normal text-[#241413]" style={checkoutSerifStyle}>
                    {t('sf.checkout_page.section_cashback')}
                  </h3>
                  <label className="mt-3 flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      className={checkboxCls}
                      checked={useCashback && maxCashbackUse > 0}
                      disabled={maxCashbackUse <= 0}
                      onChange={(e) => {
                        setUseCashback(e.target.checked)
                        if (e.target.checked && maxCashbackUse > 0) {
                          setCashbackToUseLek(maxCashbackUse)
                        }
                      }}
                    />
                    <span className="text-sm text-[#241413]">
                      {t('sf.checkout_page.cashback_use')}
                      <span className="mt-1 block text-xs text-[#998870]">
                        {t('sf.checkout_page.cashback_available')
                          .replace('{available}', formatPrice(cashbackBalanceLek))
                          .replace(
                            '{extra}',
                            maxCashbackUse > 0
                              ? t('sf.checkout_page.cashback_max').replace(
                                  '{max}',
                                  formatPrice(maxCashbackUse),
                                )
                              : t('sf.checkout_page.cashback_na'),
                          )}
                      </span>
                    </span>
                  </label>
                  {useCashback && maxCashbackUse > 0 && (
                    <div className="mt-4">
                      <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#664B30]">
                        {t('sf.checkout_page.cashback_amount_label')}
                        <input
                          type="number"
                          min={0}
                          max={maxCashbackUse}
                          value={cashbackToUseLek}
                          onChange={(e) => {
                            const v = parseInt(e.target.value, 10)
                            setCashbackToUseLek(
                              Number.isFinite(v) ? Math.min(Math.max(0, v), maxCashbackUse) : 0,
                            )
                          }}
                          className="ml-2 h-10 w-28 rounded-[4px] border-[0.5px] border-[#c8c0a8] bg-white px-2 text-sm tabular-nums text-[#241413] focus:border-[#490004] focus:shadow-[0_0_0_2px_rgba(73,0,4,0.08)] focus:outline-none"
                        />
                      </label>
                    </div>
                  )}
                </section>
              )}

              {!CASHBACK_ENABLED && session?.user?.id && giftCardBalanceLek > 0 && (
                <section className="rounded-[4px] border-[0.5px] border-[#c8c0a8] bg-white p-5">
                  <h3 className="border-b-[0.5px] border-[#d4ccba] pb-2 font-serif text-[18px] font-normal text-[#241413]" style={checkoutSerifStyle}>
                    {t('sf.checkout_page.section_gift_balance')}
                  </h3>
                  <label className="mt-3 flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      className={checkboxCls}
                      checked={useGiftBalance && maxGiftBalanceUse > 0}
                      disabled={maxGiftBalanceUse <= 0}
                      onChange={(e) => {
                        setUseGiftBalance(e.target.checked)
                        if (e.target.checked && maxGiftBalanceUse > 0) {
                          setGiftBalanceToUseLek(maxGiftBalanceUse)
                        }
                      }}
                    />
                    <span className="text-sm text-[#241413]">
                      {t('sf.checkout_page.gift_balance_use')}
                      <span className="mt-1 block text-xs text-[#998870]">
                        {t('sf.checkout_page.gift_balance_available')
                          .replace('{available}', formatPrice(giftCardBalanceLek))
                          .replace(
                            '{extra}',
                            maxGiftBalanceUse > 0
                              ? t('sf.checkout_page.gift_balance_max').replace(
                                  '{max}',
                                  formatPrice(maxGiftBalanceUse),
                                )
                              : t('sf.checkout_page.gift_balance_na'),
                          )}
                      </span>
                    </span>
                  </label>
                  {useGiftBalance && maxGiftBalanceUse > 0 && (
                    <div className="mt-4">
                      <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#664B30]">
                        {t('sf.checkout_page.gift_balance_amount_label')}
                        <input
                          type="number"
                          min={0}
                          max={maxGiftBalanceUse}
                          value={giftBalanceToUseLek}
                          onChange={(e) => {
                            const v = parseInt(e.target.value, 10)
                            setGiftBalanceToUseLek(
                              Number.isFinite(v) ? Math.min(Math.max(0, v), maxGiftBalanceUse) : 0,
                            )
                          }}
                          className="ml-2 h-10 w-28 rounded-[4px] border-[0.5px] border-[#c8c0a8] bg-white px-2 text-sm tabular-nums text-[#241413] focus:border-[#490004] focus:shadow-[0_0_0_2px_rgba(73,0,4,0.08)] focus:outline-none"
                        />
                      </label>
                    </div>
                  )}
                </section>
              )}

              <section>
                <h2 className={sectionTitleCls} style={checkoutSerifStyle}>
                  {t('sf.checkout_page.section_payment')}
                </h2>
                <div className="rounded-[4px] border-[0.5px] border-[#241413] bg-white p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#241413]">
                        {t('sf.checkout_page.cod_title')}
                      </p>
                      <div className="mt-1 text-sm text-[#664B30]">
                        <RichStorefrontText>{t('sf.checkout_page.cod_body')}</RichStorefrontText>
                      </div>
                    </div>
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[0.5px] border-[#490004]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#490004]" />
                    </span>
                  </div>
                </div>
                <div className="mt-3 text-xs leading-relaxed text-[#664B30]">
                  <RichStorefrontText>{t('sf.checkout_page.section_payment_hint')}</RichStorefrontText>
                </div>
              </section>

              {formError && (
                <p className="border-[0.5px] border-red-300 bg-red-50/90 px-4 py-3 text-sm text-red-900">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={cn(
                  'h-14 w-full rounded-[4px] bg-[#490004] px-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#F5F4EB] transition-colors hover:bg-[#5a0005]',
                  submitting && 'cursor-wait opacity-80',
                )}
              >
                {submitting
                  ? t('sf.checkout_page.placing_order')
                  : t('sf.checkout_page.place_order_cta').replace('{total}', formatPrice(checkoutTotal))}
              </button>
            </form>
          </div>
        </div>

        <aside className="hidden w-full shrink-0 border-t-[0.5px] border-t-[#e0d9c8] bg-white lg:sticky lg:top-0 lg:block lg:max-h-[calc(100vh-1px)] lg:w-[min(420px,40vw)] lg:overflow-y-auto lg:border-t-0 lg:border-l-[0.5px] lg:border-l-[#e0d9c8] lg:px-8 lg:py-10">
          <div className="w-full">
            <h2 className="sr-only">{t('sf.order_summary.title')}</h2>
            {orderSummaryInner}
          </div>
        </aside>
      </div>

      {submitting && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-[#241413]/55 backdrop-blur-[3px]"
          aria-hidden={false}
        >
          <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="mx-4 w-full max-w-sm rounded-md border-[0.5px] border-[#c8c0a8] bg-[#FFFBE6] px-8 py-10 shadow-[0_24px_48px_-12px_rgba(36,20,19,0.35)]"
          >
            <div className="flex flex-col items-center gap-6 text-center">
              <div
                className="h-12 w-12 shrink-0 animate-spin rounded-full border-2 border-[#c8c0a8] border-t-[#490004] border-r-[#490004]"
                aria-hidden
              />
              <p
                className="font-serif text-[18px] font-normal leading-snug text-[#241413]"
                style={checkoutSerifStyle}
              >
                {t('sf.checkout_page.placing_order')}
              </p>
              <p className="text-[12px] leading-relaxed text-[#664B30]">
                {t('sf.checkout_page.processing_order_hint')}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ShippingInfoHint({
  note,
  ariaLabel,
}: {
  note: string
  ariaLabel: string
}) {
  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex shrink-0 cursor-help rounded-full p-0.5 text-[#998870] transition-colors hover:text-[#490004] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#490004]/30"
          aria-label={ariaLabel}
        >
          <CircleHelp className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent
        side="top"
        sideOffset={8}
        className="max-w-[min(calc(100vw-1.5rem),22rem)] border-0 bg-[#241413] px-3 py-2.5 text-left text-[11px] leading-relaxed font-normal text-balance text-[#F5F4EB] shadow-lg [&_a]:text-[#F5F4EB] [&_a]:underline [&_a]:underline-offset-2"
      >
        <RichStorefrontText className="text-[#F5F4EB] [&_a]:text-[#F5F4EB]">{note}</RichStorefrontText>
      </TooltipContent>
    </Tooltip>
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#664B30]">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {error && <span className="mt-1 block text-xs text-red-700">{error}</span>}
    </label>
  )
}
