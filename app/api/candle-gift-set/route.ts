import { NextResponse } from 'next/server'
import { getCandleGiftSetConfig } from '@/lib/candle-gift-set-config'

export const dynamic = 'force-dynamic'

/** Public storefront config for the candle gift-set promo. */
export async function GET() {
  try {
    const config = await getCandleGiftSetConfig()
    return NextResponse.json({
      enabled: config.enabled,
      productIds: config.productIds,
      requiredQuantity: config.requiredQuantity,
      bundlePriceLek: config.bundlePriceLek,
    })
  } catch {
    return NextResponse.json({
      enabled: false,
      productIds: [],
      requiredQuantity: 3,
      bundlePriceLek: 9999,
    })
  }
}
