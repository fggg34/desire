'use client'

import { useMemo } from 'react'
import { formatPrice } from '@/lib/admin/types'
import { getCandleGiftSetNotice } from '@/lib/candle-gift-set'
import type { CartLine } from '@/lib/cart-store'
import type { CandleGiftSetConfig } from '@/lib/candle-gift-set-config'
import { useT } from '@/lib/i18n/use-t'

export function formatCandleGiftSetNoticeText(
  notice: NonNullable<ReturnType<typeof getCandleGiftSetNotice>>,
  t: (key: string) => string
): string {
  const price = formatPrice(notice.bundlePriceLek)
  if (notice.kind === 'unlocked') {
    return t('sf.candle_gift_set.notice_unlocked')
      .replace('{quantity}', String(notice.requiredQuantity))
      .replace('{price}', price)
  }
  return t('sf.candle_gift_set.notice_remaining')
    .replace('{remaining}', String(notice.remaining))
    .replace('{price}', price)
}

export function useCandleGiftSetNoticeMessage(
  items: CartLine[],
  config: CandleGiftSetConfig
): string | null {
  const t = useT()
  return useMemo(() => {
    const notice = getCandleGiftSetNotice(items, config)
    if (!notice) return null
    return formatCandleGiftSetNoticeText(notice, t)
  }, [items, config, t])
}
