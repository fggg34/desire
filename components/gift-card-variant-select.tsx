'use client'

import { useId, useMemo } from 'react'
import Select, {
  components as RSComponents,
  type GroupBase,
  type OptionProps,
  type SingleValueProps,
  type StylesConfig,
} from 'react-select'
import type { ProductVariant } from '@/lib/data'
import { formatPrice } from '@/lib/admin/types'
import { firstOrderDisplayUnitPrice } from '@/lib/first-order-display'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/use-t'

export type GiftCardVariantOption = {
  value: string
  /** Accessibility — unique per option (variation labels hidden in UI). */
  label: string
  variant: ProductVariant
}

/** react-select amount picker: price-only display, luxury-facing chrome. */
function buildStyles(): StylesConfig<
  GiftCardVariantOption,
  false,
  GroupBase<GiftCardVariantOption>
> {
  return {
    container: (base) => ({ ...base, width: 'auto', display: 'inline-block' }),
    control: (base, state) => ({
      ...base,
      minHeight: 52,
      minWidth: '12rem',
      width: 'max-content',
      maxWidth: 'min(100vw - 3rem, 22rem)',
      borderRadius: 2,
      borderWidth: 1,
      borderColor: state.isFocused
        ? 'color-mix(in oklab, var(--foreground) 55%, transparent)'
        : 'color-mix(in oklab, var(--foreground) 14%, transparent)',
      boxShadow: state.isFocused
        ? '0 0 0 1px color-mix(in oklab, var(--foreground) 25%, transparent), 0 12px 40px -16px rgba(15, 12, 10, 0.18)'
        : 'inset 0 1px 0 rgba(255, 255, 255, 0.65)',
      backgroundColor: 'color-mix(in oklab, var(--beige) 45%, var(--background))',
      cursor: 'pointer',
      alignItems: 'center',
      paddingLeft: 4,
      paddingRight: 6,
      transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
      '&:hover': {
        borderColor: 'color-mix(in oklab, var(--foreground) 35%, transparent)',
        backgroundColor: 'color-mix(in oklab, var(--beige) 55%, white)',
      },
    }),
    valueContainer: (base) => ({
      ...base,
      flex: '1 1 auto',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: 10,
      paddingBottom: 10,
      paddingLeft: 18,
      paddingRight: 14,
      position: 'relative',
    }),
    menu: (base) => ({
      ...base,
      borderRadius: 2,
      zIndex: 50,
      marginTop: 8,
      border: '1px solid color-mix(in oklab, var(--foreground) 12%, transparent)',
      boxShadow:
        '0 24px 48px -20px rgba(15, 12, 10, 0.25), 0 0 0 1px color-mix(in oklab, var(--foreground) 6%, transparent)',
      backgroundColor: 'color-mix(in oklab, var(--beige) 25%, var(--background))',
      overflow: 'hidden',
      backdropFilter: 'blur(8px)',
    }),
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menuList: (base) => ({ ...base, padding: 6 }),
    option: (base, state) => ({
      ...base,
      fontSize: '0.9375rem',
      cursor: state.isDisabled ? 'not-allowed' : 'pointer',
      opacity: state.isDisabled ? 0.45 : 1,
      padding: '14px 16px',
      backgroundColor: state.isSelected
        ? 'color-mix(in oklab, var(--foreground) 92%, transparent)'
        : state.isFocused && !state.isDisabled
          ? 'color-mix(in oklab, var(--foreground) 6%, transparent)'
          : 'transparent',
      color: state.isSelected ? 'var(--background)' : 'var(--foreground)',
    }),
    singleValue: (base) => ({
      ...base,
      position: 'relative',
      left: 'auto',
      right: 'auto',
      top: 'auto',
      bottom: 'auto',
      transform: 'none',
      margin: 0,
      maxWidth: 'none',
      overflow: 'visible',
      color: 'var(--foreground)',
      whiteSpace: 'nowrap',
    }),
    placeholder: (base) => ({
      ...base,
      color: 'color-mix(in oklab, var(--muted-foreground) 90%, transparent)',
      fontFamily: 'var(--font-serif)',
      fontSize: '0.8125rem',
      letterSpacing: '0.22em',
      textTransform: 'uppercase' as const,
      width: '100%',
      textAlign: 'center',
    }),
    input: (base) => ({
      ...base,
      /** Collapse dummy input when not searchable so it doesn’t steal flex space / shift the value left. */
      position: 'absolute',
      width: 1,
      height: 1,
      margin: -1,
      padding: 0,
      opacity: 0,
      overflow: 'hidden',
      clipPath: 'inset(50%)',
    }),
    indicatorSeparator: () => ({ display: 'none' }),
    dropdownIndicator: (base, state) => ({
      ...base,
      flexShrink: 0,
      padding: 8,
      color: 'color-mix(in oklab, var(--foreground) 38%, transparent)',
      transform: state.selectProps.menuIsOpen ? 'rotate(180deg)' : undefined,
      transition: 'transform 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
    }),
  }
}

type GiftCardVariantSelectProps = {
  variants: ProductVariant[]
  selectedVariant: ProductVariant
  onSelectVariant: (v: ProductVariant) => void
  firstOrderPriceEligible: boolean
}

function PriceStack({
  v,
  firstOrderPriceEligible,
  onDark,
}: {
  v: ProductVariant
  firstOrderPriceEligible: boolean
  onDark?: boolean
}) {
  if (firstOrderPriceEligible) {
    return (
      <span className="flex flex-col items-center gap-0.5 font-serif text-[0.9375rem] tabular-nums tracking-[0.04em]">
        <span
          className={cn(
            'font-normal',
            onDark ? 'text-emerald-100' : 'text-[#1a2f27]'
          )}
        >
          {formatPrice(firstOrderDisplayUnitPrice(v.price))}
        </span>
        <span
          className={cn(
            'font-sans text-[10px] tracking-[0.14em] line-through',
            onDark ? 'text-white/45' : 'text-muted-foreground'
          )}
        >
          {formatPrice(v.price)}
        </span>
      </span>
    )
  }
  return (
    <span
      className={cn(
        'font-serif text-[0.9375rem] tabular-nums tracking-[0.06em]',
        onDark ? 'text-[color:var(--background)]' : 'text-foreground'
      )}
    >
      {formatPrice(v.price)}
    </span>
  )
}

export function GiftCardVariantSelect({
  variants,
  selectedVariant,
  onSelectVariant,
  firstOrderPriceEligible,
}: GiftCardVariantSelectProps) {
  const t = useT()
  const reactSelectId = useId()
  const styles = useMemo(() => buildStyles(), [])

  const options = useMemo(
    () =>
      variants.map((v) => ({
        value: v.id,
        variant: v,
        label: `${formatPrice(v.price)} · ${v.id}`,
      })),
    [variants]
  )

  const value = useMemo(
    () => options.find((o) => o.variant.id === selectedVariant.id) ?? null,
    [options, selectedVariant.id]
  )

  function GiftCardOption(
    props: OptionProps<GiftCardVariantOption, false, GroupBase<GiftCardVariantOption>>
  ) {
    const { data, isSelected, isDisabled } = props
    const v = data.variant
    const unavailable = !v.inStock
    const onDark = isSelected && !isDisabled

    return (
      <RSComponents.Option {...props}>
        <span className="inline-flex max-w-full flex-col items-center justify-center gap-1 text-center">
          {unavailable ? (
            <span className="hidden max-w-[14rem] font-sans text-[10px] font-medium leading-snug tracking-[0.18em] text-muted-foreground md:inline">
              {t('sf.pdp.variation_no_stock')}
            </span>
          ) : (
            <PriceStack
              v={v}
              firstOrderPriceEligible={firstOrderPriceEligible}
              onDark={onDark}
            />
          )}
        </span>
      </RSComponents.Option>
    )
  }

  function GiftCardSingleValue(
    props: SingleValueProps<GiftCardVariantOption, false, GroupBase<GiftCardVariantOption>>
  ) {
    const v = props.data.variant
    const unavailable = !v.inStock

    return (
      <RSComponents.SingleValue {...props}>
        <span className="inline-flex max-w-full flex-col items-center justify-center gap-1 py-0.5 text-center">
          {unavailable ? (
            <span className="hidden font-sans text-[10px] font-medium tracking-[0.18em] text-muted-foreground md:inline">
              {t('sf.pdp.variation_no_stock')}
            </span>
          ) : (
            <PriceStack v={v} firstOrderPriceEligible={firstOrderPriceEligible} />
          )}
        </span>
      </RSComponents.SingleValue>
    )
  }

  return (
    <div className="mt-3 inline-block max-w-full">
      <label htmlFor="gift-card-variant-select" className="sr-only">
        {t('sf.pdp.gift_choose_amount')}
      </label>
      <div className="relative overflow-hidden rounded-[2px] ring-1 ring-foreground/[0.06]">
        <Select<GiftCardVariantOption, false, GroupBase<GiftCardVariantOption>>
          instanceId={reactSelectId}
          inputId="gift-card-variant-select"
          options={options}
          value={value}
          onChange={(opt: GiftCardVariantOption | null) => opt && onSelectVariant(opt.variant)}
          isOptionDisabled={(opt: GiftCardVariantOption) => !opt.variant.inStock}
          isSearchable={false}
          placeholder={t('sf.pdp.gift_choose_amount')}
          styles={styles}
          components={{ Option: GiftCardOption, SingleValue: GiftCardSingleValue }}
          menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
          menuPosition="fixed"
          noOptionsMessage={() => t('sf.header_search.no_results')}
          classNamePrefix="gift-card-amount-select"
        />
      </div>
    </div>
  )
}
