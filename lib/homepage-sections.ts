import type { Product } from '@/lib/data'
import {
  getStorefrontProducts,
  getStorefrontProductsByBrand,
  type StorefrontBrandListItem,
} from '@/lib/catalog'

/**
 * Homepage section keys are the stable identifiers used by the admin UI and
 * the storefront loader. Add a new key here when introducing a new section.
 */
export const HOMEPAGE_SECTION_KEYS = {
  homepageSeo: 'homepage-seo',
  featuredProducts: 'featured-products',
  uniqueScents: 'unique-scents',
  uniqueScentsSecondary: 'unique-scents-secondary',
  categoryShowcase: 'category-showcase',
  exclusiveBrandsCarousel: 'exclusive-brands-carousel',
  fragrancesForHer: 'fragrances-for-her',
  fragrancesForHim: 'fragrances-for-him',
  signaturePromotions: 'signature-promotions',
} as const

export type HomepageSectionKey =
  (typeof HOMEPAGE_SECTION_KEYS)[keyof typeof HOMEPAGE_SECTION_KEYS]

// ---------------------------------------------------------------------------
// Homepage SEO
// ---------------------------------------------------------------------------

export type HomepageSeoConfig = {
  title: string
  description: string
  image: string
}

export const HOMEPAGE_SEO_DEFAULTS: HomepageSeoConfig = {
  title: 'Dimo Center — Niche Perfumery & Luxury Skincare',
  description:
    'Discover an exclusive curation of niche perfumes, luxury skincare, and premium beauty. Free shipping over €60.',
  image: '',
}

export function parseHomepageSeoConfig(raw: unknown): HomepageSeoConfig {
  if (!isRecord(raw)) return HOMEPAGE_SEO_DEFAULTS
  return {
    title: asString(raw.title, HOMEPAGE_SEO_DEFAULTS.title),
    description: asString(raw.description, HOMEPAGE_SEO_DEFAULTS.description),
    image: asString(raw.image, HOMEPAGE_SEO_DEFAULTS.image),
  }
}

export function getHomepageSeoSection() {
  return getHomepageSection(
    HOMEPAGE_SECTION_KEYS.homepageSeo,
    parseHomepageSeoConfig,
    HOMEPAGE_SEO_DEFAULTS
  )
}

// ---------------------------------------------------------------------------
// Unique Scents section
// ---------------------------------------------------------------------------

export type UniqueScentsConfig = {
  title: string
  description: string
  /** Banner media: static image or looping background video. */
  mediaType: 'image' | 'video'
  image: string
  imageAlt: string
  /** Used when mediaType is "video". Image can still serve as poster thumbnail. */
  videoUrl: string
  ctaLabel: string
  ctaHref: string
  /** How products are sourced for the slider on the right side. */
  source: {
    type: 'brand' | 'featured'
    brandSlug?: string
    limit: number
  }
}

export const UNIQUE_SCENTS_DEFAULTS: UniqueScentsConfig = {
  title: 'Unique Scents',
  description:
    'Rooted in heritage yet unmistakably modern, each fragrance takes center stage to tell its own story and reveal its distinct character.',
  mediaType: 'image',
  image:
    'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1200&q=80',
  imageAlt: 'Signature fragrance collection',
  videoUrl: '',
  ctaLabel: 'Shop Now',
  ctaHref: '/shop',
  source: {
    type: 'brand',
    brandSlug: 'armani-beauty',
    limit: 6,
  },
}

export const UNIQUE_SCENTS_SECONDARY_DEFAULTS: UniqueScentsConfig = {
  title: 'Signature Discoveries',
  description:
    'A second curated slider to spotlight another olfactive story, seasonal drop, or highlighted house.',
  mediaType: 'image',
  image:
    'https://images.unsplash.com/photo-1590736969955-71cc94901144?auto=format&fit=crop&w=1200&q=80',
  imageAlt: 'Curated fragrance selection',
  videoUrl: '',
  ctaLabel: 'Explore',
  ctaHref: '/shop?sort=newest',
  source: {
    type: 'featured',
    limit: 6,
  },
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value : fallback
}

function asNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

export function parseUniqueScentsConfig(raw: unknown): UniqueScentsConfig {
  if (!isRecord(raw)) return UNIQUE_SCENTS_DEFAULTS
  const source = isRecord(raw.source) ? raw.source : {}
  const srcType = source.type === 'featured' ? 'featured' : 'brand'
  return {
    title: asString(raw.title, UNIQUE_SCENTS_DEFAULTS.title),
    description: asString(raw.description, UNIQUE_SCENTS_DEFAULTS.description),
    mediaType: raw.mediaType === 'video' ? 'video' : 'image',
    image: asString(raw.image, UNIQUE_SCENTS_DEFAULTS.image),
    imageAlt: asString(raw.imageAlt, UNIQUE_SCENTS_DEFAULTS.imageAlt),
    videoUrl: typeof raw.videoUrl === 'string' ? raw.videoUrl.trim() : '',
    ctaLabel: asString(raw.ctaLabel, UNIQUE_SCENTS_DEFAULTS.ctaLabel),
    ctaHref: asString(raw.ctaHref, UNIQUE_SCENTS_DEFAULTS.ctaHref),
    source: {
      type: srcType,
      brandSlug:
        typeof source.brandSlug === 'string' && source.brandSlug.trim() !== ''
          ? source.brandSlug.trim()
          : undefined,
      limit: asNumber(source.limit, UNIQUE_SCENTS_DEFAULTS.source.limit, 2, 24),
    },
  }
}

export type LoadedSection<TConfig> = {
  enabled: boolean
  config: TConfig
}

/**
 * Fetch a section record from the database. Falls back to the provided
 * defaults when the row is missing or the table has not yet been migrated.
 */
export async function getHomepageSection<TConfig>(
  key: HomepageSectionKey,
  parse: (raw: unknown) => TConfig,
  defaults: TConfig
): Promise<LoadedSection<TConfig>> {
  try {
    const { prisma } = await import('@/lib/prisma')
    const row = await prisma.homepageSectionConfig.findUnique({ where: { key } })
    if (!row) return { enabled: true, config: defaults }
    return { enabled: row.enabled, config: parse(row.data) }
  } catch {
    return { enabled: true, config: defaults }
  }
}

export function getUniqueScentsSection() {
  return getHomepageSection(
    HOMEPAGE_SECTION_KEYS.uniqueScents,
    parseUniqueScentsConfig,
    UNIQUE_SCENTS_DEFAULTS
  )
}

export function getUniqueScentsSecondarySection() {
  return getHomepageSection(
    HOMEPAGE_SECTION_KEYS.uniqueScentsSecondary,
    parseUniqueScentsConfig,
    UNIQUE_SCENTS_SECONDARY_DEFAULTS
  )
}

// ---------------------------------------------------------------------------
// Category Showcase section (Shop by category)
// ---------------------------------------------------------------------------

export type CategoryShowcaseItem = {
  image: string
  imageAlt: string
  title: string
  ctaLabel: string
  href: string
}

export type CategoryShowcaseConfig = {
  items: CategoryShowcaseItem[]
}

export const CATEGORY_SHOWCASE_DEFAULTS: CategoryShowcaseConfig = {
  items: [
    {
      image:
        'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80',
      imageAlt: 'For Her',
      title: 'For Her',
      ctaLabel: 'Discover',
      href: '/category/for-her',
    },
    {
      image:
        'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80',
      imageAlt: 'For Him',
      title: 'For Him',
      ctaLabel: 'Discover',
      href: '/category/for-him',
    },
    {
      image:
        'https://images.unsplash.com/photo-1585399000684-d2f72660f092?auto=format&fit=crop&w=800&q=80',
      imageAlt: 'Little Luxuries',
      title: 'Little Luxuries',
      ctaLabel: 'Discover',
      href: '/category/little-luxuries',
    },
    {
      image:
        'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80',
      imageAlt: 'Body Line',
      title: 'Body Line',
      ctaLabel: 'Discover',
      href: '/category/body-line',
    },
  ],
}

function parseCategoryShowcaseItem(raw: unknown): CategoryShowcaseItem | null {
  if (!isRecord(raw)) return null
  const image = typeof raw.image === 'string' ? raw.image.trim() : ''
  if (!image) return null
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  const href = typeof raw.href === 'string' && raw.href.trim() !== '' ? raw.href.trim() : '/'
  const imageAlt =
    typeof raw.imageAlt === 'string' && raw.imageAlt.trim() !== ''
      ? raw.imageAlt.trim()
      : title
  const ctaLabel =
    typeof raw.ctaLabel === 'string' && raw.ctaLabel.trim() !== ''
      ? raw.ctaLabel.trim()
      : 'Discover'
  return { image, imageAlt, title, ctaLabel, href }
}

export function parseCategoryShowcaseConfig(raw: unknown): CategoryShowcaseConfig {
  if (!isRecord(raw)) return CATEGORY_SHOWCASE_DEFAULTS
  const items = Array.isArray(raw.items)
    ? (raw.items
        .map(parseCategoryShowcaseItem)
        .filter(Boolean) as CategoryShowcaseItem[])
    : []
  return { items }
}

export function getCategoryShowcaseSection() {
  return getHomepageSection(
    HOMEPAGE_SECTION_KEYS.categoryShowcase,
    parseCategoryShowcaseConfig,
    CATEGORY_SHOWCASE_DEFAULTS
  )
}

// ---------------------------------------------------------------------------
// Exclusive brands carousel (burgundy strip)
// ---------------------------------------------------------------------------

export type ExclusiveBrandsCarouselConfig = {
  title: string
  viewAllHref: string
  viewAllLabel: string
  /**
   * Curated brand order on the homepage strip.
   * When empty, every brand with at least one published product is shown (legacy behaviour).
   */
  brandIds: string[]
}

export const EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS: ExclusiveBrandsCarouselConfig = {
  title: 'Our brands',
  viewAllHref: '/brands',
  viewAllLabel: 'Discover all brands',
  brandIds: [],
}

export function parseExclusiveBrandsCarouselConfig(raw: unknown): ExclusiveBrandsCarouselConfig {
  if (!isRecord(raw)) return EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS
  const seen = new Set<string>()
  const ids: string[] = []
  if (Array.isArray(raw.brandIds)) {
    for (const x of raw.brandIds) {
      const id = typeof x === 'string' ? x.trim() : ''
      if (!id || seen.has(id)) continue
      seen.add(id)
      ids.push(id)
    }
  }
  return {
    title: asString(raw.title, EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS.title),
    viewAllHref: asString(raw.viewAllHref, EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS.viewAllHref),
    viewAllLabel: asString(raw.viewAllLabel, EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS.viewAllLabel),
    brandIds: ids,
  }
}

export function getExclusiveBrandsCarouselSection() {
  return getHomepageSection(
    HOMEPAGE_SECTION_KEYS.exclusiveBrandsCarousel,
    parseExclusiveBrandsCarouselConfig,
    EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS
  )
}

/**
 * Brands shown in the homepage carousel: curated order when `brandIds` is set,
 * otherwise all brands that have published products.
 */
export function resolveExclusiveBrandsCarouselBrands(
  allBrands: StorefrontBrandListItem[],
  cfg: ExclusiveBrandsCarouselConfig
): StorefrontBrandListItem[] {
  const withStock = allBrands.filter((b) => b.productCount > 0)
  if (!cfg.brandIds.length) return withStock
  const byId = new Map(withStock.map((b) => [b.id, b]))
  return cfg.brandIds.map((id) => byId.get(id)).filter((b): b is StorefrontBrandListItem => Boolean(b))
}

// ---------------------------------------------------------------------------
// Editorial banner sections (Fragrances For Her / Him)
// ---------------------------------------------------------------------------

export type EditorialBannerConfig = {
  title: string
  description: string
  ctaLabel: string
  ctaHref: string
  image: string
  imageAlt: string
  /** Optional full-bleed image for viewports below `md`; falls back to `image`. */
  mobileImage: string
  mobileImageAlt: string
}

export const FRAGRANCES_FOR_HER_DEFAULTS: EditorialBannerConfig = {
  title: 'Fragrances For Her',
  description: 'Discover scented creations that capture her uniqueness.',
  ctaLabel: 'Shop Now',
  ctaHref: '/category/women',
  image:
    'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=1800&q=85',
  imageAlt: 'Fragrances for her',
  mobileImage: '',
  mobileImageAlt: '',
}

export const FRAGRANCES_FOR_HIM_DEFAULTS: EditorialBannerConfig = {
  title: 'Fragrances For Him',
  description: 'Discover scented creations that capture his character.',
  ctaLabel: 'Shop Now',
  ctaHref: '/category/men',
  image:
    'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1800&q=85',
  imageAlt: 'Fragrances for him',
  mobileImage: '',
  mobileImageAlt: '',
}

function makeEditorialParser(defaults: EditorialBannerConfig) {
  return function parse(raw: unknown): EditorialBannerConfig {
    if (!isRecord(raw)) return defaults
    return {
      title: asString(raw.title, defaults.title),
      description: asString(raw.description, defaults.description),
      ctaLabel: asString(raw.ctaLabel, defaults.ctaLabel),
      ctaHref: asString(raw.ctaHref, defaults.ctaHref),
      image: asString(raw.image, defaults.image),
      imageAlt: asString(raw.imageAlt, defaults.imageAlt),
      mobileImage: asString(raw.mobileImage, defaults.mobileImage),
      mobileImageAlt: asString(raw.mobileImageAlt, defaults.mobileImageAlt),
    }
  }
}

export const parseFragrancesForHerConfig = makeEditorialParser(FRAGRANCES_FOR_HER_DEFAULTS)
export const parseFragrancesForHimConfig = makeEditorialParser(FRAGRANCES_FOR_HIM_DEFAULTS)

export function getFragrancesForHerSection() {
  return getHomepageSection(
    HOMEPAGE_SECTION_KEYS.fragrancesForHer,
    parseFragrancesForHerConfig,
    FRAGRANCES_FOR_HER_DEFAULTS
  )
}

export function getFragrancesForHimSection() {
  return getHomepageSection(
    HOMEPAGE_SECTION_KEYS.fragrancesForHim,
    parseFragrancesForHimConfig,
    FRAGRANCES_FOR_HIM_DEFAULTS
  )
}

// ---------------------------------------------------------------------------
// Signature Promotions (repeatable)
// ---------------------------------------------------------------------------

export type SignaturePromoItem = {
  image: string
  imageAlt: string
  /** Optional image below `md`; falls back to `image`. */
  mobileImage: string
  mobileImageAlt: string
  title: string
  ctaLabel: string
  ctaHref: string
}

export type SignaturePromoConfig = {
  items: SignaturePromoItem[]
}

export const SIGNATURE_PROMO_DEFAULTS: SignaturePromoConfig = {
  items: [
    {
      image:
        'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1600&q=85',
      imageAlt: 'Les Signatures fragrance collection',
      mobileImage: '',
      mobileImageAlt: '',
      title: 'Les signatures',
      ctaLabel: 'Shop the collection',
      ctaHref: '/shop',
    },
    {
      image:
        'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1200&q=85',
      imageAlt: 'Your scented gift offer',
      mobileImage: '',
      mobileImageAlt: '',
      title: 'Your scented present',
      ctaLabel: 'Enjoy the offer',
      ctaHref: '/shop?sort=newest',
    },
  ],
}

function parseSignaturePromoItem(raw: unknown): SignaturePromoItem | null {
  if (!isRecord(raw)) return null
  const image = typeof raw.image === 'string' ? raw.image.trim() : ''
  if (!image) return null
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  const ctaHref =
    typeof raw.ctaHref === 'string' && raw.ctaHref.trim() !== ''
      ? raw.ctaHref.trim()
      : '/'
  const ctaLabel =
    typeof raw.ctaLabel === 'string' && raw.ctaLabel.trim() !== ''
      ? raw.ctaLabel.trim()
      : 'Shop now'
  const imageAlt =
    typeof raw.imageAlt === 'string' && raw.imageAlt.trim() !== ''
      ? raw.imageAlt.trim()
      : title
  const mobileImage = typeof raw.mobileImage === 'string' ? raw.mobileImage.trim() : ''
  const mobileImageAlt =
    typeof raw.mobileImageAlt === 'string' && raw.mobileImageAlt.trim() !== ''
      ? raw.mobileImageAlt.trim()
      : ''
  return {
    image,
    imageAlt,
    mobileImage,
    mobileImageAlt,
    title,
    ctaLabel,
    ctaHref,
  }
}

export function parseSignaturePromoConfig(raw: unknown): SignaturePromoConfig {
  if (!isRecord(raw)) return SIGNATURE_PROMO_DEFAULTS
  const items = Array.isArray(raw.items)
    ? (raw.items.map(parseSignaturePromoItem).filter(Boolean) as SignaturePromoItem[])
    : []
  return { items }
}

export function getSignaturePromotionsSection() {
  return getHomepageSection(
    HOMEPAGE_SECTION_KEYS.signaturePromotions,
    parseSignaturePromoConfig,
    SIGNATURE_PROMO_DEFAULTS
  )
}

/**
 * Resolve the product list the Unique Scents slider should display based on
 * the admin-configured source. Always returns at least 2 products by falling
 * back to the global featured list when the primary source is empty.
 */
export async function resolveUniqueScentsProducts(
  cfg: UniqueScentsConfig
): Promise<Product[]> {
  const { source } = cfg
  let products: Product[] = []
  if (source.type === 'brand' && source.brandSlug) {
    products = await getStorefrontProductsByBrand(source.brandSlug, source.limit)
  }
  if (products.length < 2) {
    const fallback = await getStorefrontProducts()
    products = fallback.slice(0, Math.max(source.limit, 2))
  }
  return products.slice(0, source.limit)
}

// ---------------------------------------------------------------------------
// Featured Products (tabbed carousel at top of homepage)
// ---------------------------------------------------------------------------

/**
 * Each tab in the featured-products carousel can source its products in two
 * ways:
 *   - 'brand'  — auto-fill with the N most recently updated products from
 *                a specific brand
 *   - 'manual' — the admin hand-picks specific product IDs in a specific
 *                order
 */
export type FeaturedProductsSource =
  | { type: 'brand'; brandSlug: string; limit: number }
  | { type: 'manual'; productIds: string[] }

export type FeaturedProductsTab = {
  label: string
  /** CTA label for the tab’s “see more” link (desktop + mobile). */
  viewAllLabel: string
  viewAllHref: string
  source: FeaturedProductsSource
}

export type FeaturedProductsConfig = {
  tabs: FeaturedProductsTab[]
}

export const FEATURED_PRODUCTS_DEFAULTS: FeaturedProductsConfig = {
  tabs: [
    {
      label: 'The Favorites',
      viewAllLabel: 'View all',
      viewAllHref: '/shop',
      source: { type: 'brand', brandSlug: 'armani-beauty', limit: 8 },
    },
    {
      label: 'Featured',
      viewAllLabel: 'View all',
      viewAllHref: '/shop?sort=newest',
      source: { type: 'brand', brandSlug: 'armani-beauty', limit: 8 },
    },
    {
      label: 'Online Exclusives',
      viewAllLabel: 'View all',
      viewAllHref: '/shop?on-sale=1',
      source: { type: 'brand', brandSlug: 'armani-beauty', limit: 8 },
    },
  ],
}

function parseFeaturedSource(raw: unknown): FeaturedProductsSource {
  if (!isRecord(raw)) return { type: 'brand', brandSlug: '', limit: 8 }
  if (raw.type === 'manual') {
    const ids = Array.isArray(raw.productIds)
      ? (raw.productIds
          .map((id) => (typeof id === 'string' ? id.trim() : ''))
          .filter((id) => id.length > 0) as string[])
      : []
    return { type: 'manual', productIds: ids }
  }
  const brandSlug =
    typeof raw.brandSlug === 'string' && raw.brandSlug.trim() !== ''
      ? raw.brandSlug.trim()
      : ''
  return {
    type: 'brand',
    brandSlug,
    limit: asNumber(raw.limit, 8, 2, 24),
  }
}

function parseFeaturedTab(raw: unknown): FeaturedProductsTab | null {
  if (!isRecord(raw)) return null
  const label = typeof raw.label === 'string' ? raw.label.trim() : ''
  if (!label) return null
  const viewAllHref =
    typeof raw.viewAllHref === 'string' && raw.viewAllHref.trim() !== ''
      ? raw.viewAllHref.trim()
      : '/shop'
  const viewAllLabel =
    typeof raw.viewAllLabel === 'string' && raw.viewAllLabel.trim() !== ''
      ? raw.viewAllLabel.trim()
      : 'View all'
  return {
    label,
    viewAllLabel,
    viewAllHref,
    source: parseFeaturedSource(raw.source),
  }
}

export function parseFeaturedProductsConfig(raw: unknown): FeaturedProductsConfig {
  if (!isRecord(raw)) return FEATURED_PRODUCTS_DEFAULTS
  const tabs = Array.isArray(raw.tabs)
    ? (raw.tabs.map(parseFeaturedTab).filter(Boolean) as FeaturedProductsTab[])
    : []
  return { tabs }
}

export function getFeaturedProductsSection() {
  return getHomepageSection(
    HOMEPAGE_SECTION_KEYS.featuredProducts,
    parseFeaturedProductsConfig,
    FEATURED_PRODUCTS_DEFAULTS
  )
}

/**
 * Resolve the products for a single featured-products tab, honoring the
 * admin-chosen source. Manual selections preserve their order. Brand-sourced
 * tabs fall back to the global featured list when empty so the carousel
 * never disappears.
 */
export async function resolveFeaturedTabProducts(
  tab: FeaturedProductsTab
): Promise<Product[]> {
  if (tab.source.type === 'manual') {
    if (tab.source.productIds.length === 0) {
      const fallback = await getStorefrontProducts()
      return fallback.slice(0, 8)
    }
    const all = await getStorefrontProducts()
    const byId = new Map(all.map((p) => [p.id, p]))
    const ordered = tab.source.productIds
      .map((id) => byId.get(id))
      .filter((p): p is Product => Boolean(p))
    return ordered
  }
  if (tab.source.brandSlug) {
    const byBrand = await getStorefrontProductsByBrand(
      tab.source.brandSlug,
      tab.source.limit
    )
    if (byBrand.length > 0) return byBrand
  }
  const fallback = await getStorefrontProducts()
  return fallback.slice(0, tab.source.limit ?? 8)
}
