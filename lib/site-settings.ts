/**
 * Site-wide settings loaded from the single `SiteSettings` row (id = 1).
 *
 * Covers:
 *   - logoUrl     — header logo override
 *   - faviconUrl  — browser tab icon
 *   - announcements — rotating text announcements shown in the top bar
 *   - navigation  — main menu categories; each may set `submenuType` (megamenu | simple | link)
 *
 * Admin UI lives at /admin/settings and PATCHes /api/admin/settings.
 */

import {
  FIRST_ORDER_LOGIN_POPUP_DEFAULTS,
  parseFirstOrderLoginPopupConfig,
} from '@/lib/first-order-login-popup-config'
import type { FirstOrderLoginPopupConfig } from '@/lib/first-order-login-popup-config'

const SITE_SETTINGS_ID = 1

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toTrimmedString(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  return trimmed === '' ? fallback : trimmed
}

function toOptionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

// ---------------------------------------------------------------------------
// Announcement bar
// ---------------------------------------------------------------------------

export type AnnouncementItem = {
  /** The text shown in the top bar. */
  text: string
  /** Optional URL — makes the announcement clickable. */
  href?: string
}

export const ANNOUNCEMENT_DEFAULTS: AnnouncementItem[] = [
  { text: 'GET AN EXCLUSIVE GIFT WITH EVERY PURCHASE (75ML, 125ML, 200ML).' },
  { text: 'FREE SHIPPING ON ORDERS OVER $100.' },
  { text: 'NEW ARRIVALS — SHOP THE LATEST COLLECTIONS.' },
]

function parseAnnouncementItem(raw: unknown): AnnouncementItem | null {
  if (!isRecord(raw)) return null
  const text = toTrimmedString(raw.text)
  if (!text) return null
  return {
    text,
    href: toOptionalString(raw.href),
  }
}

export function parseAnnouncements(raw: unknown): AnnouncementItem[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map(parseAnnouncementItem)
    .filter((item): item is AnnouncementItem => item !== null)
}

// ---------------------------------------------------------------------------
// Main navigation (menu + megamenu)
// ---------------------------------------------------------------------------

export type NavMenuItem = {
  label: string
  href: string
}

export type NavMenuGroup = {
  title: string
  items: NavMenuItem[]
}

export type NavMenuFeature = {
  /** Optional — image + link still define a valid promo block. */
  title?: string
  subtitle?: string
  image: string
  href: string
  cta?: string
}

/** Per top-level nav item: full megamenu, compact dropdown, or link only (no desktop submenu). */
export type NavCategorySubmenuType = 'megamenu' | 'simple' | 'link'

export function parseNavCategorySubmenuType(raw: unknown): NavCategorySubmenuType {
  if (raw === 'simple' || raw === 'link') return raw
  return 'megamenu'
}

export type NavCategory = {
  label: string
  href: string
  /** Desktop behaviour for this tab. Defaults to megamenu when omitted. */
  submenuType?: NavCategorySubmenuType
  groups: NavMenuGroup[]
  /** One or more promo tiles stacked in the megamenu right column. */
  features?: NavMenuFeature[]
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

function brandItems(names: string[]): NavMenuItem[] {
  return names.map((name) => ({ label: name, href: `/brand/${slugify(name)}` }))
}

function shopQueryItems(labels: string[]): NavMenuItem[] {
  return labels.map((label) => ({
    label,
    href: `/shop?q=${encodeURIComponent(label)}`,
  }))
}

const DEFAULT_BRAND_NAMES = [
  'Maison Soleil',
  'Atelier Blanc',
  'Hûsn',
  'Sylvaine Delacour',
  'Fueguia 1833',
  'Stora Skuggan',
  'Orto Parisi',
  'Nishane',
]

export const NAV_DEFAULTS: NavCategory[] = [
  {
    label: 'Brands',
    href: '/brands',
    groups: [
      { title: 'House favorites', items: brandItems(DEFAULT_BRAND_NAMES.slice(0, 4)) },
      { title: 'Niche & rare', items: brandItems(DEFAULT_BRAND_NAMES.slice(4)) },
      {
        title: 'Discover',
        items: [
          { label: 'All brands', href: '/brands' },
          { label: 'New arrivals', href: '/shop?sort=newest' },
          { label: 'On sale', href: '/shop?on-sale=1' },
        ],
      },
    ],
    features: [
      {
        title: 'The Houses',
        subtitle: 'Meet the perfumers shaping the collection.',
        image:
          'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80',
        href: '/brands',
        cta: 'Explore',
      },
    ],
  },
  {
    label: 'Perfumes',
    href: '/category/perfumes',
    groups: [
      {
        title: 'Shop by edit',
        items: [
          { label: 'New arrivals', href: '/shop?sort=newest' },
          { label: 'Bestsellers', href: '/shop?on-sale=0' },
          { label: 'Discovery sets', href: '/shop?q=discovery' },
          { label: 'Samples', href: '/shop?q=sample' },
        ],
      },
      {
        title: 'Olfactory family',
        items: shopQueryItems([
          'Woody & Earthy',
          'Citrus & Fresh',
          'Floral',
          'Oriental & Amber',
          'Gourmand',
          'Chypre',
        ]),
      },
      {
        title: 'Shop by size',
        items: shopQueryItems(['50ml', '75ml', '100ml', '200ml']),
      },
    ],
    features: [
      {
        title: 'Signature scents',
        subtitle: 'The editors’ current obsession.',
        image:
          'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=800&q=80',
        href: '/shop?sort=newest',
        cta: 'Shop new',
      },
    ],
  },
  {
    label: 'Face',
    href: '/category/skincare',
    groups: [
      { title: 'Daily rituals', items: shopQueryItems(['Cleansers', 'Toners', 'Moisturisers', 'Eye Care']) },
      { title: 'Treatments', items: shopQueryItems(['Serums', 'Masks', 'Exfoliants', 'Retinol']) },
      { title: 'Protection', items: shopQueryItems(['SPF', 'Lip Care', 'Travel Size']) },
    ],
  },
  {
    label: 'Body',
    href: '/category/body',
    groups: [
      { title: 'Bath & shower', items: shopQueryItems(['Shower Gels', 'Soaps', 'Bath Oils']) },
      { title: 'Body care', items: shopQueryItems(['Body Lotions', 'Oils', 'Scrubs']) },
      { title: 'Everyday', items: shopQueryItems(['Deodorants', 'Hand Care', 'Foot Care']) },
    ],
  },
  {
    label: 'Hair',
    href: '/category/hair',
    groups: [
      { title: 'Cleanse & condition', items: shopQueryItems(['Shampoo', 'Conditioner']) },
      { title: 'Treatments', items: shopQueryItems(['Hair Masks', 'Scalp Care', 'Hair Oils']) },
      { title: 'Finishing', items: shopQueryItems(['Styling', 'Dry Shampoo', 'Perfume Mist']) },
    ],
  },
  {
    label: 'Home',
    href: '/category/home',
    groups: [
      { title: 'Scent the room', items: shopQueryItems(['Candles', 'Diffusers', 'Room Sprays']) },
      { title: 'Rituals', items: shopQueryItems(['Incense', 'Bath Salts', 'Ambient Oils']) },
    ],
  },
  {
    label: 'Gifts',
    href: '/category/gifts',
    groups: [
      {
        title: 'Curated sets',
        items: [
          { label: 'Gift Sets', href: '/shop?q=gift+set' },
          { label: 'Discovery Kits', href: '/shop?q=discovery' },
          { label: 'Gift Cards', href: '/shop?q=gift+card' },
        ],
      },
      { title: 'Occasions', items: shopQueryItems(['For Her', 'For Him', 'Home & Hosting']) },
      {
        title: 'Services',
        items: [
          { label: 'Complimentary wrapping', href: '/shop?q=gift' },
          { label: 'Personalised notes', href: '/shop?q=gift' },
        ],
      },
    ],
  },
]

/**
 * Split a flat list into N roughly-equal-sized chunks.
 */
function chunkInto<T>(list: T[], columns: number): T[][] {
  if (columns <= 1 || list.length <= columns) return [list]
  const size = Math.ceil(list.length / columns)
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) {
    out.push(list.slice(i, i + size))
  }
  return out
}

/**
 * Build the default main-navigation from real database data (brands, parent
 * categories, attributes). This is used whenever the admin hasn't saved an
 * explicit navigation override — so the storefront menu reflects the actual
 * shop without any manual curation.
 *
 * Failure at any step falls back to the static `NAV_DEFAULTS` so the menu
 * is never empty.
 */
export async function buildDefaultNavigation(): Promise<NavCategory[]> {
  try {
    const { prisma } = await import('@/lib/prisma')

    const [brands, parentCategories, attributes] = await Promise.all([
      prisma.brand.findMany({
        orderBy: { name: 'asc' },
        select: { name: true, slug: true },
      }),
      prisma.category.findMany({
        where: { parentId: null },
        orderBy: { name: 'asc' },
        include: {
          children: {
            orderBy: { name: 'asc' },
            select: { name: true, slug: true },
          },
        },
      }),
      prisma.attribute.findMany({
        orderBy: { name: 'asc' },
        include: {
          terms: {
            orderBy: { name: 'asc' },
            select: { name: true, slug: true },
          },
        },
      }),
    ])

    // If the database is essentially empty, fall back to the curated
    // showroom defaults so first-time installs still show a menu.
    if (brands.length === 0 && parentCategories.length === 0) {
      return NAV_DEFAULTS
    }

    const categories: NavCategory[] = []

    // --- Brands column ------------------------------------------------------
    if (brands.length > 0) {
      const brandNavItems = brands.map((b) => ({
        label: b.name,
        href: `/brand/${b.slug}`,
      }))

      // Spread up to ~24 brands across 3 columns; anything beyond is still
      // reachable via the "All brands" link in the last group.
      const displayed = brandNavItems.slice(0, 24)
      const columns = chunkInto(displayed, Math.min(3, Math.max(1, Math.ceil(displayed.length / 8))))

      const groups: NavMenuGroup[] = columns.map((col, i) => ({
        title: i === 0 ? 'Houses' : i === 1 ? 'More brands' : 'Niche & rare',
        items: col,
      }))

      groups.push({
        title: 'Discover',
        items: [
          { label: 'All brands', href: '/brands' },
          { label: 'New arrivals', href: '/shop?sort=newest' },
          { label: 'On sale', href: '/shop?on-sale=1' },
        ],
      })

      categories.push({
        label: 'Brands',
        href: '/brands',
        submenuType: 'megamenu',
        // Keep to at most 4 groups to fit the megamenu layout.
        groups: groups.slice(0, 4),
      })
    }

    // --- One column per parent category -------------------------------------
    // Pick up to two attributes to surface inside each category's megamenu.
    const surfacedAttrs = attributes
      .filter((a) => a.terms.length > 0)
      .slice(0, 2)

    for (const cat of parentCategories.slice(0, 7)) {
      const groups: NavMenuGroup[] = []

      if (cat.children.length > 0) {
        groups.push({
          title: 'Collections',
          items: cat.children.slice(0, 10).map((c) => ({
            label: c.name,
            href: `/category/${c.slug}`,
          })),
        })
      }

      for (const attr of surfacedAttrs) {
        groups.push({
          title: attr.name,
          items: attr.terms.slice(0, 8).map((t) => ({
            label: t.name,
            href: `/category/${cat.slug}?${attr.slug}=${t.slug}`,
          })),
        })
      }

      if (groups.length === 0) {
        // No children and no attributes — surface sensible shortcuts so the
        // column isn't empty.
        groups.push({
          title: 'Shop',
          items: [
            { label: 'All products', href: `/category/${cat.slug}` },
            { label: 'New arrivals', href: `/category/${cat.slug}?sort=newest` },
            { label: 'On sale', href: `/category/${cat.slug}?on-sale=1` },
          ],
        })
      }

      categories.push({
        label: cat.name,
        href: `/category/${cat.slug}`,
        submenuType: 'megamenu',
        groups: groups.slice(0, 4),
      })
    }

    return categories.length > 0 ? categories : NAV_DEFAULTS
  } catch {
    return NAV_DEFAULTS
  }
}

function parseNavItem(raw: unknown): NavMenuItem | null {
  if (!isRecord(raw)) return null
  const label = toTrimmedString(raw.label)
  const href = toTrimmedString(raw.href)
  if (!label || !href) return null
  return { label, href }
}

function parseNavGroup(raw: unknown): NavMenuGroup | null {
  if (!isRecord(raw)) return null
  const title = toTrimmedString(raw.title)
  if (!title) return null
  const items = Array.isArray(raw.items)
    ? (raw.items.map(parseNavItem).filter(Boolean) as NavMenuItem[])
    : []
  return { title, items }
}

function parseNavFeature(raw: unknown): NavMenuFeature | undefined {
  if (!isRecord(raw)) return undefined
  const image = toTrimmedString(raw.image)
  const href = toTrimmedString(raw.href)
  if (!image || !href) return undefined
  const title = toOptionalString(raw.title)
  const out: NavMenuFeature = { image, href }
  if (title) out.title = title
  const subtitle = toOptionalString(raw.subtitle)
  if (subtitle) out.subtitle = subtitle
  const cta = toOptionalString(raw.cta)
  if (cta) out.cta = cta
  return out
}

function parseNavFeaturesList(raw: unknown): NavMenuFeature[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map(parseNavFeature)
    .filter((f): f is NavMenuFeature => f !== undefined)
}

function parseNavCategory(raw: unknown): NavCategory | null {
  if (!isRecord(raw)) return null
  const label = toTrimmedString(raw.label)
  const href = toTrimmedString(raw.href)
  if (!label || !href) return null
  const groups = Array.isArray(raw.groups)
    ? (raw.groups.map(parseNavGroup).filter(Boolean) as NavMenuGroup[])
    : []
  let features = parseNavFeaturesList(raw.features)
  if (features.length === 0 && raw.feature != null) {
    const legacy = parseNavFeature(raw.feature)
    if (legacy) features = [legacy]
  }
  const submenuType = parseNavCategorySubmenuType(raw.submenuType)
  const category: NavCategory = { label, href, groups, submenuType }
  if (features.length > 0) category.features = features
  return category
}

export function parseNavigation(raw: unknown): NavCategory[] {
  if (!Array.isArray(raw)) return []
  return raw.map(parseNavCategory).filter((c): c is NavCategory => c !== null)
}

// ---------------------------------------------------------------------------
// Aggregate loader
// ---------------------------------------------------------------------------

export type SiteSettingsData = {
  logoUrl: string | null
  announcements: AnnouncementItem[]
  navigation: NavCategory[]
  /** Shown in header when true and a published gift-card product exists. */
  showGiftCardInNav: boolean
  /** Post-login first-order welcome popup + learn-more modal copy (admin). */
  firstOrderLoginPopup: FirstOrderLoginPopupConfig
}

export async function getSiteSettings(): Promise<SiteSettingsData> {
  try {
    const { prisma } = await import('@/lib/prisma')
    const row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: {
        logoUrl: true,
        announcements: true,
        navigation: true,
        showGiftCardInNav: true,
        firstOrderLoginPopup: true,
      },
    })

    const parsedAnnouncements = parseAnnouncements(row?.announcements)
    const parsedNavigation = parseNavigation(row?.navigation)
    const firstOrderLoginPopup = parseFirstOrderLoginPopupConfig(row?.firstOrderLoginPopup)

    // If the admin has saved an explicit navigation, use it verbatim.
    // Otherwise build the default dynamically from brands + parent categories
    // + attributes so the menu reflects the actual catalogue.
    const navigation =
      parsedNavigation.length > 0 ? parsedNavigation : await buildDefaultNavigation()

    return {
      logoUrl: row?.logoUrl?.trim() ? row.logoUrl.trim() : null,
      announcements:
        parsedAnnouncements.length > 0 ? parsedAnnouncements : ANNOUNCEMENT_DEFAULTS,
      navigation,
      showGiftCardInNav: row?.showGiftCardInNav !== false,
      firstOrderLoginPopup,
    }
  } catch {
    return {
      logoUrl: null,
      announcements: ANNOUNCEMENT_DEFAULTS,
      navigation: NAV_DEFAULTS,
      showGiftCardInNav: true,
      firstOrderLoginPopup: { ...FIRST_ORDER_LOGIN_POPUP_DEFAULTS },
    }
  }
}

export async function getFaviconUrl(): Promise<string | null> {
  try {
    const { prisma } = await import('@/lib/prisma')
    const row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: { faviconUrl: true },
    })
    return row?.faviconUrl?.trim() ? row.faviconUrl.trim() : null
  } catch {
    return null
  }
}

export { SITE_SETTINGS_ID }
