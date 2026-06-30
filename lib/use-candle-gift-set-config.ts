'use client'

import { useEffect, useState } from 'react'
import {
  DEFAULT_CANDLE_GIFT_SET_CONFIG,
  type CandleGiftSetConfig,
} from '@/lib/candle-gift-set-config'

export function useCandleGiftSetConfig(): {
  config: CandleGiftSetConfig
  loading: boolean
} {
  const [config, setConfig] = useState<CandleGiftSetConfig>(DEFAULT_CANDLE_GIFT_SET_CONFIG)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    void fetch('/api/candle-gift-set', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json || typeof json !== 'object') return
        setConfig({
          enabled: json.enabled === true,
          productIds: Array.isArray(json.productIds)
            ? json.productIds.filter((x: unknown): x is string => typeof x === 'string')
            : [],
          requiredQuantity:
            typeof json.requiredQuantity === 'number' && json.requiredQuantity > 0
              ? json.requiredQuantity
              : DEFAULT_CANDLE_GIFT_SET_CONFIG.requiredQuantity,
          bundlePriceLek:
            typeof json.bundlePriceLek === 'number' && json.bundlePriceLek >= 0
              ? json.bundlePriceLek
              : DEFAULT_CANDLE_GIFT_SET_CONFIG.bundlePriceLek,
        })
      })
      .catch(() => {
        /* keep defaults */
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { config, loading }
}
