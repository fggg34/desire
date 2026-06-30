import type { Product as StorefrontProduct, ProductVariant } from '@/lib/data'
import { parseGiftCardPdp } from '@/lib/gift-card-pdp'
import type { Product as AdminProduct, Variation, ProductAttribute } from '@/lib/admin/types'
import { formatPrice } from '@/lib/admin/types'
import { baseUnitPriceFromValues, unitAfterProductDiscount, variationIsSellable } from '@/lib/pricing'
import type { Attribute, Brand, Category, Product, ProductVariation } from '@prisma/client'
import { loadActivePromotionRules, maxPromotionDiscountPercent } from '@/lib/promotions'
import { normalizePlainText } from '@/lib/normalize-plain-text'

export type ProductWithRelations = Product & {
  brand: Brand | null
  categories: Category[]
  variations: ProductVariation[]
}

function visibleOnStorefront(p: StorefrontProduct): boolean {
  return p.variants.some((v) => v.inStock)
}

/** Slug for the configurable Discovery Set PDP (`/discovery-set`); kept out of grids and search. */
const DISCOVERY_SET_CATALOG_SLUG = 'discovery-set'

/** Gift cards and the Discovery Set product: direct URLs and dedicated pages still work. */
function excludedFromShopArchivesAndSearch(p: Pick<StorefrontProduct, 'slug' | 'isGiftCard'>): boolean {
  return p.isGiftCard === true || p.slug === DISCOVERY_SET_CATALOG_SLUG
}

function parseJsonArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((x): x is string => typeof x === 'string')
  return []
}

function parseProductAttrs(value: unknown): Record<string, string[]> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const out: Record<string, string[]> = {}
    for (const [k, v] of Object.entries(value)) {
      if (Array.isArray(v)) {
        out[k] = v.filter((x): x is string => typeof x === 'string')
      } else if (typeof v === 'string' && v.trim()) {
        out[k] = [v.trim()]
      }
    }
    return out
  }
  return {}
}

function parseVariationAttrs(value: unknown): Record<string, string> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(value)) {
      if (typeof v === 'string') out[k] = v
    }
    return out
  }
  return {}
}

/** Display label for a DB variation row (aligned with storefront variant labels). */
export function variationLabelFromRow(v: Pick<ProductVariation, 'label' | 'attributes'>): string {
  return (
    v.label ||
    Object.values(parseVariationAttrs(v.attributes)).join(' · ') ||
    'Variant'
  )
}

/** Best label for a simple product's single "variant" (e.g. 100 ml) from productAttrs. */
function simpleProductCapacityLabel(attrs: Record<string, string[]>): string | null {
  if (!attrs || !Object.keys(attrs).length) return null
  const hints = [
    'volume',
    'size',
    'format',
    'capacity',
    'ml',
    'oz',
    'liter',
    'litre',
    'gram',
    'weight',
  ]
  for (const hint of hints) {
    for (const [key, vals] of Object.entries(attrs)) {
      const k = key.toLowerCase()
      if (k.includes(hint)) {
        const v = vals.map((x) => String(x).trim()).filter(Boolean)
        if (v.length) return v.join(' · ')
      }
    }
  }
  return null
}

export function toStorefrontProduct(p: ProductWithRelations, promoPct: number): StorefrontProduct {
  const effectivePromoPct = p.isGiftCard ? 0 : promoPct
  const gallery = parseJsonArray(p.gallery)
  const images = [p.image, ...gallery].filter(Boolean)
  const tags = parseJsonArray(p.tags)
  const productAttrs = parseProductAttrs(p.productAttrs)

  let variants: ProductVariant[]
  if (p.type === 'variable' && p.variations.length > 0) {
    variants = p.variations.map((v) => {
      const base = baseUnitPriceFromValues(v.price, v.salePrice)
      const { unit, compareAt } = unitAfterProductDiscount(base, effectivePromoPct)
      return {
        id: v.id,
        label: v.label || Object.values(parseVariationAttrs(v.attributes)).join(' · ') || 'Variant',
        price: unit,
        compareAtPrice: compareAt,
        inStock: v.stock > 0 && variationIsSellable(v.price, v.salePrice),
      }
    })
  } else {
    const base = baseUnitPriceFromValues(p.price, p.salePrice)
    const { unit, compareAt } = unitAfterProductDiscount(base, effectivePromoPct)
    const sizeLabel = simpleProductCapacityLabel(productAttrs)
    variants = [
      {
        id: `${p.id}-default`,
        label: sizeLabel ?? 'Default',
        price: unit,
        compareAtPrice: compareAt,
        inStock: p.stock > 0 && variationIsSellable(p.price, p.salePrice),
      },
    ]
  }

  const prices = variants.map((v) => v.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const priceRange =
    min === max ? formatPrice(min) : `${formatPrice(min)} – ${formatPrice(max)}`

  let comparePriceRange: string | undefined
  if (effectivePromoPct > 0 && variants.some((v) => v.compareAtPrice != null)) {
    const cmp = variants.map((v) => v.compareAtPrice ?? v.price)
    const cmin = Math.min(...cmp)
    const cmax = Math.max(...cmp)
    comparePriceRange = cmin === cmax ? formatPrice(cmin) : `${formatPrice(cmin)} – ${formatPrice(cmax)}`
  }

  return {
    id: p.id,
    slug: p.slug,
    brand: p.brand?.name ?? 'Unbranded',
    brandSlug: p.brand?.slug ?? undefined,
    brandId: p.brandId ?? undefined,
    name: p.name,
    shortDescription: normalizePlainText(p.shortDescription),
    description: p.description,
    howToUse: normalizePlainText(p.howToUse ?? ''),
    topNotes: p.topNotes ? normalizePlainText(p.topNotes) : undefined,
    middleNotes: p.middleNotes ? normalizePlainText(p.middleNotes) : undefined,
    baseNotes: p.baseNotes ? normalizePlainText(p.baseNotes) : undefined,
    showIngredients: p.showIngredients === true,
    ingredients: p.showIngredients && p.ingredients?.trim() ? p.ingredients.trim() : undefined,
    priceRange,
    comparePriceRange,
    discountPercentage: effectivePromoPct > 0 ? effectivePromoPct : undefined,
    variants,
    images: images.length ? images : ['/images/product-1.jpg'],
    category:
      [...p.categories].sort((a, b) => a.slug.localeCompare(b.slug))[0]?.slug ?? 'uncategorized',
    productAttrs: Object.keys(productAttrs).length ? productAttrs : undefined,
    tags: tags.length ? tags : ['general'],
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    isGiftCard: p.isGiftCard,
    ...(p.isGiftCard ? { giftCardPdp: parseGiftCardPdp(p.giftCardPdp) } : {}),
  }
}

export function toAdminProduct(p: ProductWithRelations): AdminProduct {
  const productAttrs = parseProductAttrs(p.productAttrs)
  const variations: Variation[] =
    p.type === 'variable'
      ? p.variations.map((v) => ({
          id: v.id,
          attributes: parseVariationAttrs(v.attributes),
          sku: v.sku ?? null,
          price: v.price,
          salePrice: v.salePrice ?? undefined,
          stock: v.stock,
        }))
      : []

  const sortedCats = [...p.categories].sort((a, b) => a.name.localeCompare(b.name))
  const categoryLabel =
    sortedCats.length > 0 ? sortedCats.map((c) => c.name).join(', ') : 'Uncategorized'

  return {
    id: p.id,
    name: p.name,
    description: p.description,
    shortDescription: p.shortDescription,
    sku: p.sku ?? null,
    type: p.type as AdminProduct['type'],
    price: p.price,
    salePrice: p.salePrice ?? undefined,
    category: categoryLabel,
    brand: p.brand?.name ?? 'Unassigned',
    categoryIds: sortedCats.map((c) => c.id),
    brandId: p.brandId ?? undefined,
    slug: p.slug,
    stock: p.stock,
    manageStock: p.manageStock,
    backorders: p.backorders as AdminProduct['backorders'],
    attributes: productAttrs,
    variations: variations.length ? variations : undefined,
    image: p.image,
    gallery: parseJsonArray(p.gallery),
    howToUse: p.howToUse ?? undefined,
    topNotes: p.topNotes ?? undefined,
    middleNotes: p.middleNotes ?? undefined,
    baseNotes: p.baseNotes ?? undefined,
    showIngredients: p.showIngredients === true,
    ingredients: p.ingredients?.trim() ? p.ingredients.trim() : undefined,
    tags: parseJsonArray(p.tags),
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    isGiftCard: p.isGiftCard,
    ...(p.isGiftCard ? { giftCardPdp: parseGiftCardPdp(p.giftCardPdp) } : {}),
    status: p.status === 'draft' ? 'draft' : 'published',
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }
}

export function attributeToAdmin(attr: Attribute & { terms: { id: string; name: string; slug: string }[] }): ProductAttribute {
  return {
    id: attr.id,
    name: attr.name,
    slug: attr.slug,
    type: attr.type as ProductAttribute['type'],
    terms: attr.terms.map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      count: 0,
    })),
  }
}

export async function categoryProductCounts(): Promise<Map<string, number>> {
  const { prisma } = await import('@/lib/prisma')
  const rows = await prisma.category.findMany({
    select: { id: true, _count: { select: { products: true } } },
  })
  const map = new Map<string, number>()
  for (const r of rows) map.set(r.id, r._count.products)
  return map
}

export type GetStorefrontProductsOptions = {
  /**
   * When true, omits gift-card products and the Discovery Set from the list.
   * Use for `/shop` (and facets); homepage carousels omit this so specials can still appear there.
   */
  omitArchiveExcluded?: boolean
}

export async function getStorefrontProducts(options?: GetStorefrontProductsOptions) {
  const { prisma } = await import('@/lib/prisma')
  const [rows, rules] = await Promise.all([
    prisma.product.findMany({
      where: { status: 'published' },
      orderBy: { updatedAt: 'desc' },
      include: { brand: true, categories: true, variations: true },
    }),
    loadActivePromotionRules(),
  ])
  let list = rows
    .map((r) => {
      const catIds = r.categories.map((c) => c.id)
      const pct = maxPromotionDiscountPercent(r.id, catIds, r.brandId, rules, {
        isGiftCard: r.isGiftCard === true,
      })
      return toStorefrontProduct(r, pct)
    })
    .filter(visibleOnStorefront)
  if (options?.omitArchiveExcluded) {
    list = list.filter((p) => !excludedFromShopArchivesAndSearch(p))
  }
  return list
}

export async function getPublishedStorefrontProductBySlug(slug: string) {
  const { prisma } = await import('@/lib/prisma')
  const [row, rules] = await Promise.all([
    prisma.product.findFirst({
      where: { slug, status: 'published' },
      include: { brand: true, categories: true, variations: true },
    }),
    loadActivePromotionRules(),
  ])
  if (!row) return null
  const pct = maxPromotionDiscountPercent(
    row.id,
    row.categories.map((c) => c.id),
    row.brandId,
    rules,
    { isGiftCard: row.isGiftCard === true }
  )
  return toStorefrontProduct(row, pct)
}

export async function getStorefrontProductBySlug(slug: string) {
  const product = await getPublishedStorefrontProductBySlug(slug)
  if (!product) return null
  return visibleOnStorefront(product) ? product : null
}

export async function getBrandNamesForTicker() {
  const { prisma } = await import('@/lib/prisma')
  const rows = await prisma.brand.findMany({ orderBy: { name: 'asc' }, select: { name: true } })
  return rows.map((r) => r.name)
}

export async function brandProductCounts(): Promise<Map<string, number>> {
  const { prisma } = await import('@/lib/prisma')
  const rows = await prisma.product.groupBy({
    by: ['brandId'],
    _count: { id: true },
  })
  const map = new Map<string, number>()
  for (const r of rows) {
    if (r.brandId) map.set(r.brandId, r._count.id)
  }
  return map
}

export async function getStorefrontProductsByCategory(
  categorySlug: string,
  limit = 8
): Promise<StorefrontProduct[]> {
  const { prisma } = await import('@/lib/prisma')
  const [rows, rules] = await Promise.all([
    prisma.product.findMany({
      where: {
        status: 'published',
        categories: { some: { slug: categorySlug } },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      include: { brand: true, categories: true, variations: true },
    }),
    loadActivePromotionRules(),
  ])
  return rows
    .map((r) => {
      const catIds = r.categories.map((c) => c.id)
      const pct = maxPromotionDiscountPercent(r.id, catIds, r.brandId, rules, {
        isGiftCard: r.isGiftCard === true,
      })
      return toStorefrontProduct(r, pct)
    })
    .filter(visibleOnStorefront)
    .filter((p) => !excludedFromShopArchivesAndSearch(p))
}

export type StorefrontProductsByBrandOptions = {
  /** When true, omit gift cards and the Discovery Set (use on `/brand/[slug]`). Homepage carousels omit this. */
  omitArchiveExcluded?: boolean
}

export async function getStorefrontProductsByBrand(
  brandSlug: string,
  limit = 8,
  options?: StorefrontProductsByBrandOptions
): Promise<StorefrontProduct[]> {
  const { prisma } = await import('@/lib/prisma')
  const [rows, rules] = await Promise.all([
    prisma.product.findMany({
      where: {
        status: 'published',
        brand: { slug: brandSlug },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      include: { brand: true, categories: true, variations: true },
    }),
    loadActivePromotionRules(),
  ])
  let list = rows
    .map((r) => {
      const catIds = r.categories.map((c) => c.id)
      const pct = maxPromotionDiscountPercent(r.id, catIds, r.brandId, rules, {
        isGiftCard: r.isGiftCard === true,
      })
      return toStorefrontProduct(r, pct)
    })
    .filter(visibleOnStorefront)
  if (options?.omitArchiveExcluded) {
    list = list.filter((p) => !excludedFromShopArchivesAndSearch(p))
  }
  return list
}

export type StorefrontBrand = {
  id: string
  name: string
  slug: string
  description: string | null
  image: string | null
  pageImage: string | null
  website: string | null
  updatedAt: Date
}

export type StorefrontCategory = {
  id: string
  name: string
  slug: string
  description: string | null
  image: string | null
  parentId: string | null
  ancestors: Array<{ slug: string; name: string }>
  updatedAt: Date
}

export async function getBrandBySlug(slug: string): Promise<StorefrontBrand | null> {
  const { prisma } = await import('@/lib/prisma')
  const row = await prisma.brand.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      image: true,
      pageImage: true,
      website: true,
      updatedAt: true,
    },
  })
  return row
}

export type StorefrontBrandListItem = StorefrontBrand & {
  productCount: number
}

/**
 * Returns every brand alphabetised, enriched with how many published products
 * it currently has so the storefront brands directory can show counts and
 * optionally hide empty houses.
 */
export async function getAllBrandsWithCounts(): Promise<StorefrontBrandListItem[]> {
  const { prisma } = await import('@/lib/prisma')
  const [brands, counts] = await Promise.all([
    prisma.brand.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        image: true,
        pageImage: true,
        website: true,
        updatedAt: true,
      },
    }),
    prisma.product.groupBy({
      by: ['brandId'],
      where: { status: 'published' },
      _count: { id: true },
    }),
  ])

  const countMap = new Map<string, number>()
  for (const row of counts) {
    if (row.brandId) countMap.set(row.brandId, row._count.id)
  }

  return brands.map((b) => ({ ...b, productCount: countMap.get(b.id) ?? 0 }))
}

export async function getCategoryBySlug(slug: string): Promise<StorefrontCategory | null> {
  const { prisma } = await import('@/lib/prisma')
  const row = await prisma.category.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      image: true,
      parentId: true,
      updatedAt: true,
    },
  })
  if (!row) return null

  const ancestors: Array<{ slug: string; name: string }> = []
  let cursor: string | null = row.parentId
  const seen = new Set<string>()
  while (cursor && !seen.has(cursor)) {
    seen.add(cursor)
    const parent: { parentId: string | null; name: string; slug: string } | null =
      await prisma.category.findUnique({
        where: { id: cursor },
        select: { parentId: true, name: true, slug: true },
      })
    if (!parent) break
    ancestors.unshift({ slug: parent.slug, name: parent.name })
    cursor = parent.parentId
  }

  return { ...row, ancestors }
}

export type CatalogFacetTerm = {
  slug: string
  name: string
  count: number
}

export type CatalogFacets = {
  attributes: Array<{ name: string; slug: string; terms: CatalogFacetTerm[] }>
  brands: CatalogFacetTerm[]
  categories: CatalogFacetTerm[]
  priceRange: { min: number; max: number }
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

/**
 * Compute facet summaries for a given set of storefront products. Aggregates
 * attribute terms (from product.productAttrs), brands, categories and price range.
 */
export function getCatalogFacets(products: StorefrontProduct[]): CatalogFacets {
  const attrMap = new Map<string, Map<string, number>>()
  const brandMap = new Map<string, { name: string; count: number }>()
  const catMap = new Map<string, number>()
  let min = Number.POSITIVE_INFINITY
  let max = 0

  for (const p of products) {
    // attributes
    if (p.productAttrs) {
      for (const [name, values] of Object.entries(p.productAttrs)) {
        if (!values.length) continue
        let bucket = attrMap.get(name)
        if (!bucket) {
          bucket = new Map()
          attrMap.set(name, bucket)
        }
        for (const term of values) {
          if (!term) continue
          bucket.set(term, (bucket.get(term) ?? 0) + 1)
        }
      }
    }
    const brandKey = p.brandSlug?.trim() || slugify(p.brand)
    const brandEntry = brandMap.get(brandKey)
    if (brandEntry) brandEntry.count += 1
    else brandMap.set(brandKey, { name: p.brand, count: 1 })
    if (p.category) catMap.set(p.category, (catMap.get(p.category) ?? 0) + 1)
    for (const v of p.variants) {
      if (v.price < min) min = v.price
      if (v.price > max) max = v.price
    }
  }

  const attributes = Array.from(attrMap.entries())
    .map(([name, termBucket]) => ({
      name,
      slug: slugify(name),
      terms: Array.from(termBucket.entries())
        .map(([term, count]) => ({ slug: slugify(term), name: term, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))

  const brands = Array.from(brandMap.entries())
    .map(([slug, { name, count }]) => ({ slug, name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))

  const categories = Array.from(catMap.entries())
    .map(([slug, count]) => ({ slug, name: slug, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))

  return {
    attributes,
    brands,
    categories,
    priceRange: {
      min: Number.isFinite(min) ? Math.floor(min) : 0,
      max: max > 0 ? Math.ceil(max) : 0,
    },
  }
}

/** Catalog filter slugs used for PDP related products (`attr.{slug}` in shop URLs). */
export const RELATED_PRODUCT_ATTR_SLUGS = ['olfactory-notes', 'gjinia'] as const

const RELATED_ATTR_NAME_FALLBACK: Record<(typeof RELATED_PRODUCT_ATTR_SLUGS)[number], string> = {
  'olfactory-notes': 'Olfactory notes',
  gjinia: 'Gjinia',
}

type RelatedAttrFilter = { slug: string; name: string }

function catalogSlugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

function productAttrValues(attrs: Record<string, string[]>, attrName: string): string[] {
  const direct = attrs[attrName]
  if (direct?.length) return direct
  const lower = attrName.toLowerCase()
  for (const [key, values] of Object.entries(attrs)) {
    if (key.toLowerCase() === lower && values.length) return values
  }
  return []
}

function termSlugSet(values: string[]): Set<string> {
  return new Set(values.filter(Boolean).map((v) => catalogSlugify(v)))
}

/** True when candidate shares at least one term with source for every non-empty source dimension. */
function matchesRelatedAttributeFilters(
  sourceAttrs: Record<string, string[]>,
  candidateAttrs: Record<string, string[]>,
  filters: RelatedAttrFilter[]
): boolean {
  let requiredDimensions = 0
  for (const { name } of filters) {
    const sourceTerms = termSlugSet(productAttrValues(sourceAttrs, name))
    if (sourceTerms.size === 0) continue
    requiredDimensions += 1
    const candidateTerms = termSlugSet(productAttrValues(candidateAttrs, name))
    let overlap = false
    for (const t of sourceTerms) {
      if (candidateTerms.has(t)) {
        overlap = true
        break
      }
    }
    if (!overlap) return false
  }
  return requiredDimensions > 0
}

function relatedAttributeOverlapScore(
  sourceAttrs: Record<string, string[]>,
  candidateAttrs: Record<string, string[]>,
  filters: RelatedAttrFilter[]
): number {
  let score = 0
  for (const { name } of filters) {
    const sourceTerms = termSlugSet(productAttrValues(sourceAttrs, name))
    if (sourceTerms.size === 0) continue
    const candidateTerms = termSlugSet(productAttrValues(candidateAttrs, name))
    for (const t of sourceTerms) {
      if (candidateTerms.has(t)) score += 1
    }
  }
  return score
}

async function loadRelatedProductAttributeFilters(): Promise<RelatedAttrFilter[]> {
  const { prisma } = await import('@/lib/prisma')
  const rows = await prisma.attribute.findMany({
    where: { slug: { in: [...RELATED_PRODUCT_ATTR_SLUGS] } },
    select: { slug: true, name: true },
  })
  const bySlug = new Map(rows.map((r) => [r.slug, r.name]))
  return RELATED_PRODUCT_ATTR_SLUGS.map((slug) => ({
    slug,
    name: bySlug.get(slug) ?? RELATED_ATTR_NAME_FALLBACK[slug],
  }))
}

function legacyBrandCategoryMatch(
  candidate: StorefrontProduct,
  product: { brand: string; category: string }
): boolean {
  return candidate.brand === product.brand || candidate.category === product.category
}

/**
 * Related products: same `attr.olfactory-notes` and `attr.gjinia` terms as the current product
 * (AND across dimensions that are set on the source). Falls back to same brand/category when no
 * attribute terms are available or no matches.
 */
export async function getRelatedStorefrontProducts(
  product: {
    slug: string
    brand: string
    category: string
    productAttrs?: Record<string, string[]>
  },
  limit = 4
): Promise<StorefrontProduct[]> {
  const { prisma } = await import('@/lib/prisma')
  const sourceAttrs = product.productAttrs ?? {}
  const attrFilters = await loadRelatedProductAttributeFilters()

  const [rules, rows] = await Promise.all([
    loadActivePromotionRules(),
    prisma.product.findMany({
      where: {
        status: 'published',
        isGiftCard: false,
        slug: { notIn: [product.slug, DISCOVERY_SET_CATALOG_SLUG] },
      },
      include: { brand: true, categories: true, variations: true },
      orderBy: { updatedAt: 'desc' },
      take: 200,
    }),
  ])
  const converted = rows
    .map((r) => {
      const catIds = r.categories.map((c) => c.id)
      const pct = maxPromotionDiscountPercent(r.id, catIds, r.brandId, rules, {
        isGiftCard: r.isGiftCard === true,
      })
      return toStorefrontProduct(r, pct)
    })
    .filter((p) => visibleOnStorefront(p) && !excludedFromShopArchivesAndSearch(p))

  const attrMatched = converted.filter((p) => {
    const candAttrs = p.productAttrs ?? {}
    return matchesRelatedAttributeFilters(sourceAttrs, candAttrs, attrFilters)
  })

  const pool =
    attrMatched.length > 0
      ? attrMatched
      : converted.filter((p) => legacyBrandCategoryMatch(p, product))

  pool.sort((a, b) => {
    const scoreA = relatedAttributeOverlapScore(sourceAttrs, a.productAttrs ?? {}, attrFilters)
    const scoreB = relatedAttributeOverlapScore(sourceAttrs, b.productAttrs ?? {}, attrFilters)
    if (scoreB !== scoreA) return scoreB - scoreA
    const sameBrand = (p: StorefrontProduct) => (p.brand === product.brand ? 0 : 1)
    return sameBrand(a) - sameBrand(b)
  })

  return pool.slice(0, limit)
}

/** Typeahead search for published products (name, slug, short description, brand). */
export async function searchStorefrontProducts(query: string, limit = 5): Promise<StorefrontProduct[]> {
  const q = query.trim()
  if (q.length < 3) return []
  const { prisma } = await import('@/lib/prisma')
  const [rules, rows] = await Promise.all([
    loadActivePromotionRules(),
    prisma.product.findMany({
      where: {
        status: 'published',
        isGiftCard: false,
        slug: { not: DISCOVERY_SET_CATALOG_SLUG },
        OR: [
          { name: { contains: q } },
          { slug: { contains: q } },
          { shortDescription: { contains: q } },
          { brand: { name: { contains: q } } },
        ],
      },
      include: { brand: true, categories: true, variations: true },
      take: limit,
      orderBy: { updatedAt: 'desc' },
    }),
  ])
  return rows
    .map((r) => {
      const catIds = r.categories.map((c) => c.id)
      const pct = maxPromotionDiscountPercent(r.id, catIds, r.brandId, rules, {
        isGiftCard: r.isGiftCard === true,
      })
      return toStorefrontProduct(r, pct)
    })
    .filter(visibleOnStorefront)
    .filter((p) => !excludedFromShopArchivesAndSearch(p))
}

export type StorefrontSearchProductRow = {
  product: StorefrontProduct
  categoryName: string
}

/** Typeahead search with primary category label for rich search UI (header mega-dropdown). */
export async function searchStorefrontProductsWithCategories(
  query: string,
  limit = 12
): Promise<StorefrontSearchProductRow[]> {
  const q = query.trim()
  if (q.length < 3) return []
  const { prisma } = await import('@/lib/prisma')
  const [rules, rows] = await Promise.all([
    loadActivePromotionRules(),
    prisma.product.findMany({
      where: {
        status: 'published',
        isGiftCard: false,
        slug: { not: DISCOVERY_SET_CATALOG_SLUG },
        OR: [
          { name: { contains: q } },
          { slug: { contains: q } },
          { shortDescription: { contains: q } },
          { brand: { name: { contains: q } } },
        ],
      },
      include: { brand: true, categories: true, variations: true },
      take: limit,
      orderBy: { updatedAt: 'desc' },
    }),
  ])
  return rows
    .map((r) => {
      const catIds = r.categories.map((c) => c.id)
      const pct = maxPromotionDiscountPercent(r.id, catIds, r.brandId, rules, {
        isGiftCard: r.isGiftCard === true,
      })
      const product = toStorefrontProduct(r, pct)
      const sortedCats = [...r.categories].sort((a, b) => a.name.localeCompare(b.name))
      const categoryName = sortedCats[0]?.name ?? ''
      return { product, categoryName }
    })
    .filter(({ product }) => visibleOnStorefront(product))
    .filter(({ product }) => !excludedFromShopArchivesAndSearch(product))
}

/** Short phrases for the suggestions column — distinct product titles that match the query. */
export function deriveSearchSuggestionsFromHits(
  query: string,
  hits: StorefrontSearchProductRow[],
  max = 6
): string[] {
  const ql = query.trim().toLowerCase()
  if (!ql) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const { product } of hits) {
    const name = product.name.trim()
    if (!name.toLowerCase().includes(ql)) continue
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(name)
    if (out.length >= max) break
  }
  return out
}

/** CMS pages whose title or slug matches the query (shipping, faq, etc.). */
export async function searchMatchingPages(
  query: string,
  limit = 5
): Promise<{ title: string; slug: string }[]> {
  const q = query.trim()
  if (q.length < 3) return []
  const { prisma } = await import('@/lib/prisma')
  const rows = await prisma.page.findMany({
    where: {
      OR: [{ title: { contains: q } }, { slug: { contains: q } }],
    },
    select: { title: true, slug: true },
    take: limit,
    orderBy: { title: 'asc' },
  })
  return rows
}
