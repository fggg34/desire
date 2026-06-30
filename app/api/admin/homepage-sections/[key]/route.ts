import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import {
  CATEGORY_SHOWCASE_DEFAULTS,
  EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS,
  FEATURED_PRODUCTS_DEFAULTS,
  FRAGRANCES_FOR_HER_DEFAULTS,
  FRAGRANCES_FOR_HIM_DEFAULTS,
  HOMEPAGE_SEO_DEFAULTS,
  HOMEPAGE_SECTION_KEYS,
  SIGNATURE_PROMO_DEFAULTS,
  UNIQUE_SCENTS_DEFAULTS,
  UNIQUE_SCENTS_SECONDARY_DEFAULTS,
  parseCategoryShowcaseConfig,
  parseExclusiveBrandsCarouselConfig,
  parseFeaturedProductsConfig,
  parseFragrancesForHerConfig,
  parseFragrancesForHimConfig,
  parseHomepageSeoConfig,
  parseSignaturePromoConfig,
  parseUniqueScentsConfig,
  type HomepageSectionKey,
} from '@/lib/homepage-sections'

/**
 * Registry of allowed section keys and how to sanitize their JSON payloads.
 * Add new homepage sections here.
 */
const SECTION_REGISTRY: Record<
  HomepageSectionKey,
  { defaults: unknown; parse: (raw: unknown) => unknown }
> = {
  [HOMEPAGE_SECTION_KEYS.homepageSeo]: {
    defaults: HOMEPAGE_SEO_DEFAULTS,
    parse: parseHomepageSeoConfig,
  },
  [HOMEPAGE_SECTION_KEYS.featuredProducts]: {
    defaults: FEATURED_PRODUCTS_DEFAULTS,
    parse: parseFeaturedProductsConfig,
  },
  [HOMEPAGE_SECTION_KEYS.uniqueScents]: {
    defaults: UNIQUE_SCENTS_DEFAULTS,
    parse: parseUniqueScentsConfig,
  },
  [HOMEPAGE_SECTION_KEYS.uniqueScentsSecondary]: {
    defaults: UNIQUE_SCENTS_SECONDARY_DEFAULTS,
    parse: parseUniqueScentsConfig,
  },
  [HOMEPAGE_SECTION_KEYS.categoryShowcase]: {
    defaults: CATEGORY_SHOWCASE_DEFAULTS,
    parse: parseCategoryShowcaseConfig,
  },
  [HOMEPAGE_SECTION_KEYS.exclusiveBrandsCarousel]: {
    defaults: EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS,
    parse: parseExclusiveBrandsCarouselConfig,
  },
  [HOMEPAGE_SECTION_KEYS.fragrancesForHer]: {
    defaults: FRAGRANCES_FOR_HER_DEFAULTS,
    parse: parseFragrancesForHerConfig,
  },
  [HOMEPAGE_SECTION_KEYS.fragrancesForHim]: {
    defaults: FRAGRANCES_FOR_HIM_DEFAULTS,
    parse: parseFragrancesForHimConfig,
  },
  [HOMEPAGE_SECTION_KEYS.signaturePromotions]: {
    defaults: SIGNATURE_PROMO_DEFAULTS,
    parse: parseSignaturePromoConfig,
  },
}

function resolveKey(raw: string): HomepageSectionKey | null {
  return (Object.values(HOMEPAGE_SECTION_KEYS) as string[]).includes(raw)
    ? (raw as HomepageSectionKey)
    : null
}

type Params = { params: Promise<{ key: string }> }

export async function GET(_req: Request, { params }: Params) {
  const { key: rawKey } = await params
  const key = resolveKey(rawKey)
  if (!key) return jsonError('Unknown section key', 404)
  const entry = SECTION_REGISTRY[key]

  const row = await prisma.homepageSectionConfig.findUnique({ where: { key } })
  if (!row) {
    return NextResponse.json({ key, enabled: true, data: entry.defaults })
  }
  return NextResponse.json({
    key: row.key,
    enabled: row.enabled,
    data: entry.parse(row.data),
  })
}

export async function PUT(req: Request, { params }: Params) {
  const { key: rawKey } = await params
  const key = resolveKey(rawKey)
  if (!key) return jsonError('Unknown section key', 404)
  const entry = SECTION_REGISTRY[key]

  const body = (await req.json().catch(() => null)) as
    | { enabled?: unknown; data?: unknown }
    | null
  if (!body) return jsonError('Invalid JSON body')

  const enabled = typeof body.enabled === 'boolean' ? body.enabled : true
  const data = entry.parse(body.data)

  const saved = await prisma.homepageSectionConfig.upsert({
    where: { key },
    create: {
      key,
      enabled,
      data: data as object,
    },
    update: {
      enabled,
      data: data as object,
    },
  })

  revalidatePath('/')
  revalidatePath('/admin/homepage')

  return NextResponse.json({
    key: saved.key,
    enabled: saved.enabled,
    data: entry.parse(saved.data),
  })
}
