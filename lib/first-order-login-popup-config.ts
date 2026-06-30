import { SITE_SETTINGS_ID } from '@/lib/site-settings'

/** Default copy for the post-login popup. Visual styling uses brand palette in `components/first-order-login-popup.tsx`. */

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null
}

/** Missing key → fallback; explicit empty string in JSON → empty (hidden on storefront). */
function trimOptional(raw: unknown, fallback: string): string {
  if (raw === undefined || raw === null) return fallback
  if (typeof raw !== 'string') return fallback
  return raw.trim()
}

export type FirstOrderLoginPopupConfig = {
  /** Bold headline (centered). */
  popupHeadline: string
  /** Subcopy under headline (centered). */
  popupDescription: string
  /** Legacy JSON key; kept equal to `popupDescription` on save. */
  popupMessage: string
  /** Section heading above the ✓ / ✗ explainer rows. */
  eligibilitySectionTitle: string
  /** Short label for the included row (e.g. Designer perfumes). */
  includedLabel: string
  /** One line clarifying what the tick means. */
  includedDetail: string
  /** Short label for the excluded row (e.g. Niche collection). */
  excludedLabel: string
  /** One line clarifying what the cross means. */
  excludedDetail: string
  /** Primary button (links to `/shop` or `NEXT_PUBLIC_STOREFRONT_SHOP_PATH`). */
  shopCtaLabel: string
  /** Secondary dismiss control (text link). */
  dismissLabel: string
  /** Optional; if empty, “Learn more” is hidden on the main popup. */
  learnMoreLabel: string
  modalTitle: string
  modalIntro: string
  modalDesignerLine: string
  modalNicheLine: string
  modalBullet1: string
  modalBullet2: string
  modalBullet3: string
  modalBullet4: string
  modalCtaLabel: string
}

export const FIRST_ORDER_LOGIN_POPUP_DEFAULTS: FirstOrderLoginPopupConfig = {
  popupHeadline: '10% off your first order',
  popupDescription:
    'Welcome to Dimo Center. Your welcome saving is ready—we apply it automatically at checkout. No code needed.',
  popupMessage:
    'Welcome to Dimo Center. Your welcome saving is ready—we apply it automatically at checkout. No code needed.',
  eligibilitySectionTitle: 'What this offer applies to',
  includedLabel: 'Designer perfumes',
  includedDetail:
    'Your 10% welcome saving applies to these products on your first order—no code needed.',
  excludedLabel: 'Niche collection',
  excludedDetail:
    'The welcome rate does not apply here. You can still browse and buy at the usual prices.',
  shopCtaLabel: 'Shop now',
  dismissLabel: 'Maybe later',
  learnMoreLabel: '',
  modalTitle: 'How your first-order offer works',
  modalIntro:
    'Designer fragrances are included in your welcome discount. Our niche curation is separate—explore both in the shop.',
  modalDesignerLine:
    'Designer perfumes: 10% off your first qualifying order, applied automatically.',
  modalNicheLine:
    'Niche collection: not part of this promotion; you can still browse and shop it anytime.',
  modalBullet1: 'The discount applies to eligible designer lines only.',
  modalBullet2: 'Niche and other excluded products are marked across the catalogue.',
  modalBullet3: 'No promo code—checkout applies the savings for you.',
  modalBullet4: 'One welcome use per customer account.',
  modalCtaLabel: 'Browse the shop',
}

export function parseFirstOrderLoginPopupConfig(raw: unknown): FirstOrderLoginPopupConfig {
  const d = FIRST_ORDER_LOGIN_POPUP_DEFAULTS
  if (!isRecord(raw)) return { ...d }
  const popupDescription = trimOptional(
    raw.popupDescription ?? raw.popupMessage,
    d.popupDescription,
  )

  const includedLabel = trimOptional(
    raw.includedLabel ?? raw.pillDesignerLabel,
    d.includedLabel,
  )
  const excludedLabel = trimOptional(
    raw.excludedLabel ?? raw.pillNicheLabel,
    d.excludedLabel,
  )
  const shopCtaLabel = trimOptional(
    raw.shopCtaLabel ?? raw.ctaDesignerLabel ?? raw.ctaNicheLabel,
    d.shopCtaLabel,
  )

  return {
    popupHeadline: trimOptional(raw.popupHeadline, d.popupHeadline),
    popupDescription,
    popupMessage: popupDescription,
    eligibilitySectionTitle: trimOptional(raw.eligibilitySectionTitle, d.eligibilitySectionTitle),
    includedLabel,
    includedDetail: trimOptional(raw.includedDetail, d.includedDetail),
    excludedLabel,
    excludedDetail: trimOptional(raw.excludedDetail, d.excludedDetail),
    shopCtaLabel,
    dismissLabel: trimOptional(raw.dismissLabel, d.dismissLabel),
    learnMoreLabel: trimOptional(raw.learnMoreLabel, d.learnMoreLabel),
    modalTitle: trimOptional(raw.modalTitle, d.modalTitle),
    modalIntro: trimOptional(raw.modalIntro, d.modalIntro),
    modalDesignerLine: trimOptional(raw.modalDesignerLine, d.modalDesignerLine),
    modalNicheLine: trimOptional(raw.modalNicheLine, d.modalNicheLine),
    modalBullet1: trimOptional(raw.modalBullet1, d.modalBullet1),
    modalBullet2: trimOptional(raw.modalBullet2, d.modalBullet2),
    modalBullet3: trimOptional(raw.modalBullet3, d.modalBullet3),
    modalBullet4: trimOptional(raw.modalBullet4, d.modalBullet4),
    modalCtaLabel: trimOptional(raw.modalCtaLabel, d.modalCtaLabel),
  }
}

export function sanitizeFirstOrderLoginPopupForSave(raw: unknown): FirstOrderLoginPopupConfig {
  return parseFirstOrderLoginPopupConfig(raw)
}

export async function tryLoadFirstOrderLoginPopupJson(): Promise<unknown | null> {
  const { prisma } = await import('@/lib/prisma')
  const row = await prisma.siteSettings.findUnique({
    where: { id: SITE_SETTINGS_ID },
    select: { firstOrderLoginPopup: true },
  })
  return row?.firstOrderLoginPopup ?? null
}

export async function getFirstOrderLoginPopupConfig(): Promise<FirstOrderLoginPopupConfig> {
  const raw = await tryLoadFirstOrderLoginPopupJson()
  return parseFirstOrderLoginPopupConfig(raw)
}
