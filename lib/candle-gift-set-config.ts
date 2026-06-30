import { SITE_SETTINGS_ID } from '@/lib/site-settings'

export const CANDLE_GIFT_SET_REQUIRED_QTY = 3
export const DEFAULT_CANDLE_GIFT_SET_PRICE_LEK = 9999

export type CandleGiftSetConfig = {
  enabled: boolean
  productIds: string[]
  requiredQuantity: number
  bundlePriceLek: number
}

export const DEFAULT_CANDLE_GIFT_SET_CONFIG: CandleGiftSetConfig = {
  enabled: false,
  productIds: [],
  requiredQuantity: CANDLE_GIFT_SET_REQUIRED_QTY,
  bundlePriceLek: DEFAULT_CANDLE_GIFT_SET_PRICE_LEK,
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null
}

function toIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((x): x is string => typeof x === 'string')
    .map((s) => s.trim())
    .filter(Boolean)
}

function toPositiveInt(raw: unknown, fallback: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(n) || n < 1) return fallback
  return Math.floor(n)
}

function toPriceLek(raw: unknown, fallback: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(n) || n < 0) return fallback
  return Math.round(n)
}

export function parseCandleGiftSetConfig(raw: unknown): CandleGiftSetConfig {
  if (!isRecord(raw)) return { ...DEFAULT_CANDLE_GIFT_SET_CONFIG }
  return {
    enabled: raw.enabled === true,
    productIds: toIdList(raw.productIds),
    requiredQuantity: toPositiveInt(raw.requiredQuantity, CANDLE_GIFT_SET_REQUIRED_QTY),
    bundlePriceLek: toPriceLek(raw.bundlePriceLek, DEFAULT_CANDLE_GIFT_SET_PRICE_LEK),
  }
}

export function sanitizeCandleGiftSetForSave(raw: unknown): CandleGiftSetConfig {
  const parsed = parseCandleGiftSetConfig(raw)
  return {
    enabled: parsed.enabled,
    productIds: [...new Set(parsed.productIds)],
    requiredQuantity: Math.min(12, Math.max(1, parsed.requiredQuantity)),
    bundlePriceLek: Math.min(999_999, Math.max(0, parsed.bundlePriceLek)),
  }
}

export async function getCandleGiftSetConfig(): Promise<CandleGiftSetConfig> {
  try {
    const { prisma } = await import('@/lib/prisma')
    const row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: { candleGiftSet: true },
    })
    return parseCandleGiftSetConfig(row?.candleGiftSet)
  } catch {
    return { ...DEFAULT_CANDLE_GIFT_SET_CONFIG }
  }
}
