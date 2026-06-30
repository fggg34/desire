'use client'

import { formatPrice } from '@/lib/admin/types'
import { firstOrderDisplayLineTotal, firstOrderDisplayUnitPrice } from '@/lib/first-order-display'
import { cn } from '@/lib/utils'

type UnitProps = {
  unitPrice: number
  compareAtPrice?: number | null
  eligible: boolean
  /** Main price row (PDP). */
  variant?: 'pdp' | 'card' | 'inline'
  showBadge?: boolean
  className?: string
}

/**
 * Shows first-order price with strikethrough on the current sell price when eligible.
 * If the variant already has a retail compare-at, it is shown as an extra strikethrough where relevant.
 */
export function FirstOrderUnitPrice({
  unitPrice,
  compareAtPrice,
  eligible,
  variant = 'inline',
  showBadge = true,
  className,
}: UnitProps) {
  const fo = firstOrderDisplayUnitPrice(unitPrice)
  const hasRetailCompare =
    typeof compareAtPrice === 'number' && compareAtPrice > unitPrice
  const showFo = eligible && fo < unitPrice - 0.0001

  const primaryCls =
    variant === 'pdp'
      ? 'font-serif text-[22px] text-[#490004]'
      : variant === 'card'
        ? 'tabular-nums text-[15px] font-medium text-emerald-800 md:text-[16px]'
        : 'tabular-nums font-medium text-emerald-800'

  const cardCompareStrikeCls =
    'text-[11px] text-muted-foreground line-through tabular-nums md:text-[13px]'

  const cardPriceRowCls = 'inline-flex min-w-0 flex-wrap items-baseline gap-x-2'

  if (!showFo) {
    if (hasRetailCompare) {
      if (variant === 'card') {
        return (
          <span className={cn(cardPriceRowCls, className)}>
            <span className="tabular-nums text-[15px] text-foreground md:text-[16px]">
              {formatPrice(unitPrice)}
            </span>
            <span className={cardCompareStrikeCls}>{formatPrice(compareAtPrice!)}</span>
          </span>
        )
      }
      return (
        <span className={cn('inline-flex flex-wrap items-baseline gap-2', className)}>
          <span
            className={
              variant === 'pdp'
                ? 'font-serif text-[22px] text-[#490004]'
                : 'tabular-nums text-[15px] text-foreground md:text-[16px]'
            }
          >
            {formatPrice(unitPrice)}
          </span>
          <span
            className={
              variant === 'pdp'
                ? 'text-[13px] text-muted-foreground line-through'
                : cardCompareStrikeCls
            }
          >
            {formatPrice(compareAtPrice!)}
          </span>
        </span>
      )
    }
    return (
      <span
        className={
          variant === 'pdp'
            ? cn('font-serif text-[22px] text-[#490004]', className)
            : cn(
                'tabular-nums text-[15px] text-foreground md:text-[16px]',
                className
              )
        }
      >
        {formatPrice(unitPrice)}
      </span>
    )
  }

  if (variant === 'card') {
    return (
      <span className={cn(cardPriceRowCls, 'gap-y-0.5', className)}>
        <span className={primaryCls}>{formatPrice(fo)}</span>
        <span className={cardCompareStrikeCls}>{formatPrice(unitPrice)}</span>
        {hasRetailCompare && (
          <span className="text-[10px] text-muted-foreground line-through tabular-nums md:text-[12px]">
            {formatPrice(compareAtPrice!)}
          </span>
        )}
        {showBadge && (
          <span className="rounded border border-green-700/25 bg-green-50 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-green-900">
            10% 1st order
          </span>
        )}
      </span>
    )
  }

  return (
    <span className={cn('inline-flex flex-wrap items-center gap-x-2 gap-y-1', className)}>
      <span className={primaryCls}>{formatPrice(fo)}</span>
      <span className="text-muted-foreground line-through tabular-nums">
        {formatPrice(unitPrice)}
      </span>
      {hasRetailCompare && (
        <span className="text-[11px] text-muted-foreground line-through tabular-nums md:text-[12px]">
          {formatPrice(compareAtPrice!)}
        </span>
      )}
      {showBadge && (
        <span className="rounded border border-green-700/25 bg-green-50 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-green-900">
          10% 1st order
        </span>
      )}
    </span>
  )
}

type LineProps = {
  unitPrice: number
  quantity: number
  eligible: boolean
  className?: string
  /**
   * `checkout`: compact right-aligned stack (order summary) so product titles keep width.
   * `default`: cart drawer / cart page inline layout.
   */
  variant?: 'default' | 'checkout'
}

/** Cart / checkout line: line total with first-order pricing when eligible. */
export function FirstOrderLineTotal({
  unitPrice,
  quantity,
  eligible,
  className,
  variant = 'default',
}: LineProps) {
  const line = unitPrice * quantity
  const fo = firstOrderDisplayLineTotal(unitPrice, quantity)
  const showFo = eligible && fo < line - 0.0001

  if (!showFo) {
    return (
      <span
        className={cn(
          'tabular-nums',
          variant === 'checkout' && 'text-[14px] font-semibold text-[#490004]',
          className
        )}
      >
        {formatPrice(line)}
      </span>
    )
  }

  if (variant === 'checkout') {
    return (
      <span className={cn('inline-flex flex-col items-end gap-0.5 text-right', className)}>
        <span className="whitespace-nowrap tabular-nums text-[14px] font-semibold text-[#490004]">
          {formatPrice(fo)}
        </span>
        <span className="whitespace-nowrap tabular-nums text-[11px] leading-none text-[#998870] line-through">
          {formatPrice(line)}
        </span>
      </span>
    )
  }

  return (
    <span className={cn('inline-flex flex-col items-end gap-0.5 sm:flex-row sm:items-baseline sm:gap-2', className)}>
      <span className="tabular-nums font-medium text-emerald-800">{formatPrice(fo)}</span>
      <span className="tabular-nums text-[12px] text-muted-foreground line-through">{formatPrice(line)}</span>
    </span>
  )
}
