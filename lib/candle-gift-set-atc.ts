'use client'

import { useCallback } from 'react'
import { useCartStore } from '@/lib/cart-store'
import { getCandleGiftSetNotice, isCandleGiftSetProduct } from '@/lib/candle-gift-set'
import type { CandleGiftSetConfig } from '@/lib/candle-gift-set-config'
import { formatCandleGiftSetNoticeText } from '@/lib/use-candle-gift-set-notice'

/** After add-to-cart, returns the gift-set notice text if the product is eligible. */
export function getCandleGiftSetToastAfterAdd(
  productId: string,
  config: CandleGiftSetConfig,
  t: (key: string) => string
): string | null {
  if (!isCandleGiftSetProduct(productId, config)) return null
  const items = useCartStore.getState().items
  const notice = getCandleGiftSetNotice(items, config)
  if (!notice) return null
  return formatCandleGiftSetNoticeText(notice, t)
}

export function useCandleGiftSetAtcToast(
  config: CandleGiftSetConfig,
  t: (key: string) => string
) {
  return useCallback(
    (productId: string) => getCandleGiftSetToastAfterAdd(productId, config, t),
    [config, t]
  )
}
