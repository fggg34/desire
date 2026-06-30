/** Storefront gift-card blocks below the fold (admin-editable when product is in gift card mode). */

export type GiftCardRitualStep = {
  step: string
  title: string
  body: string
}

export type GiftCardPdpContent = {
  heroEyebrow: string
  heroTitle: string
  heroBody: string
  quote: string
  quoteAttribution: string
  ritualTitle: string
  ritualSteps: GiftCardRitualStep[]
}

const DEFAULT_RITUAL_STEPS: GiftCardRitualStep[] = [
  {
    step: 'I',
    title: 'Choose an amount',
    body: 'Pick a denomination that fits your occasion.',
  },
  {
    step: 'II',
    title: 'Place the order',
    body: 'Pay at delivery — the card is issued once the order is confirmed.',
  },
  {
    step: 'III',
    title: 'Receive by email',
    body: 'A unique gift code arrives in your inbox, ready to redeem online.',
  },
]

export const DEFAULT_GIFT_CARD_PDP: GiftCardPdpContent = {
  heroEyebrow: 'The gesture',
  heroTitle: 'A signature, chosen by you.',
  heroBody:
    'Offer the freedom of choosing a scent — a private ritual, a new chapter, a memory to wear.',
  quote: 'Le parfum est la forme la plus intense du souvenir.',
  quoteAttribution: '— Jean-Paul Guerlain',
  ritualTitle: 'The ritual',
  ritualSteps: DEFAULT_RITUAL_STEPS,
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : ''
}

function parseRitualSteps(raw: unknown): GiftCardRitualStep[] {
  if (!Array.isArray(raw) || raw.length === 0) return [...DEFAULT_RITUAL_STEPS]
  const out: GiftCardRitualStep[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    const step = str(o.step)
    const title = str(o.title)
    const body = str(o.body)
    if (!step && !title && !body) continue
    out.push({
      step: step || String(out.length + 1),
      title: title || DEFAULT_RITUAL_STEPS[out.length]?.title || '',
      body: body || DEFAULT_RITUAL_STEPS[out.length]?.body || '',
    })
  }
  return out.length > 0 ? out : [...DEFAULT_RITUAL_STEPS]
}

/** Merges DB JSON with defaults so the PDP always has complete copy. */
export function parseGiftCardPdp(raw: unknown): GiftCardPdpContent {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  return {
    heroEyebrow: str(o.heroEyebrow) || DEFAULT_GIFT_CARD_PDP.heroEyebrow,
    heroTitle: str(o.heroTitle) || DEFAULT_GIFT_CARD_PDP.heroTitle,
    heroBody: str(o.heroBody) || DEFAULT_GIFT_CARD_PDP.heroBody,
    quote: str(o.quote) || DEFAULT_GIFT_CARD_PDP.quote,
    quoteAttribution: str(o.quoteAttribution) || DEFAULT_GIFT_CARD_PDP.quoteAttribution,
    ritualTitle: str(o.ritualTitle) || DEFAULT_GIFT_CARD_PDP.ritualTitle,
    ritualSteps: parseRitualSteps(o.ritualSteps),
  }
}
