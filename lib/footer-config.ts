/**
 * Footer: newsletter copy, link columns, bottom bar (social + agency).
 * Stored in `SiteSettings.footer` (JSON) and managed from Admin → Footer.
 */

import type { Prisma } from '@prisma/client'
import { SITE_SETTINGS_ID } from '@/lib/site-settings'
import { type AppLocale } from '@/lib/i18n/string-catalog'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toStr(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') return fallback
  return value.trim() || fallback
}

export type Localized = { en: string; sq: string }

function parseLocalized(raw: unknown, fallback: Localized): Localized {
  if (!isRecord(raw)) return fallback
  return {
    en: toStr(raw.en, fallback.en) || fallback.en,
    sq: toStr(raw.sq, fallback.sq) || fallback.sq,
  }
}

export type FooterLinkItem = { id: string; href: string; label: Localized }

function parseLink(raw: unknown, index: number, group: string, fallback: FooterLinkItem): FooterLinkItem {
  if (!isRecord(raw)) return fallback
  return {
    id: toStr(raw.id, `${group}-link-${index}`) || `${group}-link-${index}`,
    href: toStr(raw.href, fallback.href) || '#',
    label: parseLocalized(raw.label, fallback.label),
  }
}

export type FooterColumn = {
  id: string
  title: Localized
  /** `split` = two sub-column lists (fragrance-style) */
  layout: 'single' | 'split'
  links: FooterLinkItem[]
  linksRight: FooterLinkItem[]
}

const LINK = (
  id: string,
  href: string,
  en: string,
  sq: string
): FooterLinkItem => ({ id, href, label: { en, sq } })

const FOOTER_CONFIG_SEED: {
  newsletter: {
    eyebrow: Localized
    headline: Localized
    longPlaceholder: Localized
    subscribeCta: Localized
  }
  columns: FooterColumn[]
  bottom: {
    instagram: string
    facebook: string
    tiktok: string
    youtube: string
    whatsapp: string
    /** Optional full copyright line per language; empty → storefront uses translation + site name. */
    copyrightLine: Localized
    agencyUrl: string
    showAgencyCredit: boolean
  }
} = {
  newsletter: {
    eyebrow: { en: 'Newsletter', sq: 'Buletini' },
    headline: {
      en: 'New fragrances, exclusive offers and events',
      sq: 'Parfume të rinj, oferta ekskluzive dhe evente',
    },
    longPlaceholder: {
      en: 'Enter your email address',
      sq: 'Shkruani adresën tuaj të email-it',
    },
    subscribeCta: { en: 'Subscribe', sq: 'Abonohu' },
  },
  columns: [
    {
      id: 'services',
      title: { en: 'Information', sq: 'Informacion' },
      layout: 'single',
      links: [
        LINK('s0', '/blog', 'Fragrance journal', 'Hapësira jonë magjike'),
        LINK('s1', '/stores', 'Store Locator', 'Lokalizo dyqanin'),
        LINK('s2', '/shipping', 'Shipping & Returns', 'Dërgesat dhe kthimet'),
        LINK('s5', '/payment', 'Payment methods', 'Mënyrat e pagesës'),
        LINK('s3', '/contact', 'Contact Us', 'Na kontaktoni'),
        LINK('s4', '/faq', 'FAQ', 'Pyetje të shpeshta'),
        LINK('s6', '/influencer', 'PR & Influencer', 'PR & Influencer'),
      ],
      linksRight: [],
    },
    {
      id: 'fragrances',
      title: { en: 'Fragrances', sq: 'Parfume' },
      layout: 'split',
      links: [
        LINK('f1', '/shop', 'All Fragrances', 'Të gjitha parfumet'),
        LINK('f2', '/shop?gender=women', 'For Women', 'Për gra'),
        LINK('f3', '/shop?gender=men', 'For Men', 'Për burra'),
        LINK('f4', '/shop?collection=iconics', 'The Iconics', 'Ikonikët'),
        LINK('f5', '/shop?collection=online-exclusives', 'Online Exclusives', 'Ekskluzivitete online'),
      ],
      linksRight: [
        LINK('f6', '/shop?collection=discovery-sets', 'Discovery Sets', 'Setet e zbulimit'),
        LINK('f7', '/shop?collection=travel', 'Travel', 'Udhëtim'),
      ],
    },
    {
      id: 'account',
      title: { en: 'Account & Legal', sq: 'Llogaria & Ligjore' },
      layout: 'single',
      links: [
        LINK('a1', '/account', 'My Account', 'Llogaria ime'),
        LINK('a2', '/terms', 'Terms of Sale', 'Kushtet e shitjes'),
        LINK('a3', '/privacy', 'Privacy Policy', 'Politika e privatësisë'),
      ],
      linksRight: [],
    },
  ],
  bottom: {
    instagram: 'https://www.instagram.com/',
    facebook: '',
    tiktok: 'https://www.tiktok.com/',
    youtube: '',
    whatsapp: 'https://wa.me/',
    copyrightLine: { en: '', sq: '' },
    agencyUrl: 'https://impactstudio.al/',
    showAgencyCredit: true,
  },
}

/** Cloned on each `parse` so the seed object is never mutated. */
export const FOOTER_CONFIG_DEFAULT: typeof FOOTER_CONFIG_SEED = JSON.parse(
  JSON.stringify(FOOTER_CONFIG_SEED),
) as typeof FOOTER_CONFIG_SEED

function mapLinks(
  raw: unknown,
  group: string,
  fallbacks: FooterLinkItem[],
): FooterLinkItem[] {
  const seedFallback: FooterLinkItem = {
    id: `${group}-link-0`,
    href: '#',
    label: { en: 'Link', sq: 'Lidhje' },
  }
  const safeFallbacks = fallbacks.length ? fallbacks : [seedFallback]
  if (!Array.isArray(raw) || raw.length === 0) {
    return safeFallbacks.map((f) => ({ ...f, label: { ...f.label } }))
  }
  return raw.map((r, i) => parseLink(r, i, group, safeFallbacks[i] ?? safeFallbacks[0]!))
}

function parseColumn(raw: unknown, fallback: FooterColumn): FooterColumn {
  if (!isRecord(raw)) {
    return {
      ...fallback,
      title: { ...fallback.title },
      links: fallback.links.map((l) => ({ ...l, label: { ...l.label } })),
      linksRight: fallback.linksRight.map((l) => ({ ...l, label: { ...l.label } })),
    }
  }
  const id = toStr(raw.id) || fallback.id
  const title = parseLocalized(raw.title, fallback.title)
  const layout = raw.layout === 'split' ? 'split' : 'single'
  const links = mapLinks(raw.links, id, fallback.links)
  const linksRight =
    layout === 'split'
      ? mapLinks(raw.linksRight, `${id}-r`, fallback.linksRight.length ? fallback.linksRight : [])
      : []
  return { id, title, layout, links, linksRight } satisfies FooterColumn
}

/** Shape stored in `SiteSettings.footer` — validated & merged with defaults. */
export type SiteFooterConfig = {
  newsletter: (typeof FOOTER_CONFIG_DEFAULT)['newsletter']
  columns: FooterColumn[]
  bottom: (typeof FOOTER_CONFIG_DEFAULT)['bottom']
}

export function parseFooterConfig(raw: unknown): SiteFooterConfig {
  if (!isRecord(raw)) {
    return JSON.parse(JSON.stringify(FOOTER_CONFIG_DEFAULT)) as SiteFooterConfig
  }
  return {
    newsletter: {
      eyebrow: parseLocalized(
        (raw as { newsletter?: { eyebrow?: unknown } }).newsletter?.eyebrow,
        FOOTER_CONFIG_DEFAULT.newsletter.eyebrow,
      ),
      headline: parseLocalized(
        (raw as { newsletter?: { headline?: unknown } }).newsletter?.headline,
        FOOTER_CONFIG_DEFAULT.newsletter.headline,
      ),
      longPlaceholder: parseLocalized(
        (raw as { newsletter?: { longPlaceholder?: unknown } }).newsletter?.longPlaceholder,
        FOOTER_CONFIG_DEFAULT.newsletter.longPlaceholder,
      ),
      subscribeCta: parseLocalized(
        (raw as { newsletter?: { subscribeCta?: unknown } }).newsletter?.subscribeCta,
        FOOTER_CONFIG_DEFAULT.newsletter.subscribeCta,
      ),
    },
    columns: (() => {
      const list = (raw as { columns?: unknown }).columns
      const cols = Array.isArray(list) && list.length > 0 ? list : FOOTER_CONFIG_DEFAULT.columns
      return (cols as unknown[]).map((c, i) =>
        parseColumn(
          c,
          FOOTER_CONFIG_DEFAULT.columns[i] ?? FOOTER_CONFIG_DEFAULT.columns[0]!,
        ),
      )
    })(),
    bottom: (() => {
      const b = (raw as { bottom?: unknown }).bottom
      const d = FOOTER_CONFIG_DEFAULT.bottom
      if (!isRecord(b)) return { ...d }
      return {
        instagram: toStr(b.instagram, d.instagram) || d.instagram,
        facebook: toStr((b as { facebook?: unknown }).facebook, d.facebook) || d.facebook,
        tiktok: toStr(b.tiktok, d.tiktok) || d.tiktok,
        youtube: toStr((b as { youtube?: unknown }).youtube, d.youtube) || d.youtube,
        whatsapp: toStr(b.whatsapp, d.whatsapp) || d.whatsapp,
        copyrightLine: parseLocalized((b as { copyrightLine?: unknown }).copyrightLine, d.copyrightLine),
        agencyUrl: toStr(b.agencyUrl, d.agencyUrl) || d.agencyUrl,
        showAgencyCredit: b.showAgencyCredit !== false,
      }
    })(),
  }
}

function pickStr(loc: Localized, locale: AppLocale): string {
  if (locale === 'sq' && loc.sq.trim()) return loc.sq
  if (loc.en.trim()) return loc.en
  return loc.sq || '—'
}

export type ResolvedFooterLink = { href: string; label: string }
export type ResolvedColumn = {
  id: string
  title: string
  layout: 'single' | 'split'
  links: ResolvedFooterLink[]
  linksRight: ResolvedFooterLink[]
}

export type ResolvedFooter = {
  newsletter: {
    eyebrow: string
    headline: string
    longPlaceholder: string
    subscribeCta: string
  }
  columns: ResolvedColumn[]
  bottom: (typeof FOOTER_CONFIG_DEFAULT)['bottom']
  /**
   * Admin-configured copyright for the active locale (trimmed). Empty → use `sf.footer.bottom_bar_copyright` + replacements.
   */
  copyrightOverride: string
}

export function resolveFooterForLocale(config: SiteFooterConfig, locale: AppLocale): ResolvedFooter {
  const copyrightOverride =
    locale === 'sq' ? config.bottom.copyrightLine.sq.trim() : config.bottom.copyrightLine.en.trim()
  return {
    newsletter: {
      eyebrow: pickStr(config.newsletter.eyebrow, locale),
      headline: pickStr(config.newsletter.headline, locale),
      longPlaceholder: pickStr(config.newsletter.longPlaceholder, locale),
      subscribeCta: pickStr(config.newsletter.subscribeCta, locale),
    },
    columns: config.columns.map((c) => ({
      id: c.id,
      title: pickStr(c.title, locale),
      layout: c.layout,
      links: c.links.map((l) => ({ href: l.href, label: pickStr(l.label, locale) })),
      linksRight: c.linksRight.map((l) => ({ href: l.href, label: pickStr(l.label, locale) })),
    })),
    bottom: { ...config.bottom },
    copyrightOverride,
  }
}

/**
 * Server-only: full bilingual config + Prisma.
 */
export async function getSiteFooterConfig(): Promise<SiteFooterConfig> {
  try {
    const { prisma } = await import('@/lib/prisma')
    const row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: { footer: true },
    })
    return parseFooterConfig(row?.footer)
  } catch {
    return parseFooterConfig(null)
  }
}

export async function getFooterResolvedForRequest(locale: AppLocale): Promise<ResolvedFooter> {
  try {
    return resolveFooterForLocale(await getSiteFooterConfig(), locale)
  } catch {
    return resolveFooterForLocale(parseFooterConfig(null), locale)
  }
}

/** `SiteSettings.footer` for Prisma upsert */
export function footerConfigToInput(config: SiteFooterConfig): Prisma.InputJsonValue {
  return config as unknown as Prisma.InputJsonValue
}

/** Validate & normalize a POST body in admin API */
export function safeParseFooterConfigPayload(raw: unknown): SiteFooterConfig {
  return parseFooterConfig(raw)
}
