import type { Product } from '@/lib/data'
import { normalizePlainText } from '@/lib/normalize-plain-text'
import { SEO_ORGANIZATION, SEO_PRICE_CURRENCY, SEO_STORE_NAME } from '@/lib/seo/constants'
import { absoluteStorefrontPath, getStorefrontOrigin, toAbsoluteImageUrl } from '@/lib/seo/site-url'

export type BreadcrumbItem = { name: string; path: string }

export type ProductReviewForSchema = {
  id: string
  rating: number
  title: string | null
  body: string | null
  authorName: string
  createdAt: string
}

export type ProductSeoContext = {
  sku?: string | null
  updatedAt: Date
  categoryBreadcrumbs: BreadcrumbItem[]
  brandName?: string | null
  brandDescription?: string | null
  brandSlug?: string | null
  brandWebsite?: string | null
  storeName?: string
}

function availabilityFromProduct(product: Product): string {
  const inStock = product.variants.some((v) => v.inStock)
  return inStock
    ? 'https://schema.org/InStock'
    : 'https://schema.org/OutOfStock'
}

function minOfferPrice(product: Product): number {
  const prices = product.variants.filter((v) => v.inStock).map((v) => v.price)
  if (prices.length) return Math.min(...prices)
  const all = product.variants.map((v) => v.price).filter((p) => Number.isFinite(p))
  return all.length ? Math.min(...all) : 0
}

function productSchemaDescription(product: Product): string {
  const short = normalizePlainText(product.shortDescription)
  if (short) return short
  const long = normalizePlainText(product.description)
  if (long) return long.slice(0, 500)
  return `${product.name} by ${product.brand}`
}

export function buildOrganizationSchema(opts: {
  name: string
  description: string
  logoUrl?: string | null
  contactEmail?: string
  contactPhone?: string
  sameAs?: string[]
}) {
  const url = getStorefrontOrigin()
  const logo = opts.logoUrl ? toAbsoluteImageUrl(opts.logoUrl) : absoluteStorefrontPath('/favicon.ico')
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: opts.name,
    legalName: SEO_ORGANIZATION.legalName,
    url,
    logo,
    description: opts.description,
    foundingDate: SEO_ORGANIZATION.foundingDate,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: opts.contactEmail ?? SEO_ORGANIZATION.contactEmail,
      telephone: opts.contactPhone ?? SEO_ORGANIZATION.contactPhone,
      areaServed: 'AL',
      availableLanguage: ['Albanian', 'English'],
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: SEO_ORGANIZATION.addressLocality,
      addressCountry: SEO_ORGANIZATION.addressCountry,
    },
    ...(opts.sameAs?.length ? { sameAs: opts.sameAs } : {}),
  }
}

export function buildWebSiteSchema(opts: { name: string; description: string }) {
  const url = getStorefrontOrigin()
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: opts.name,
    url,
    description: opts.description,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${url}/shop?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  const origin = getStorefrontOrigin()
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${origin}${item.path.startsWith('/') ? item.path : `/${item.path}`}`,
    })),
  }
}

export function buildProductSchema(
  product: Product,
  ctx: ProductSeoContext,
  reviews: { average: number | null; count: number; items: ProductReviewForSchema[] }
) {
  const url = absoluteStorefrontPath(`/products/${product.slug}`)
  const price = minOfferPrice(product)
  const priceValidUntil = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)

  const brandName = ctx.brandName?.trim() || product.brand
  const brandSchema: Record<string, unknown> = {
    '@type': 'Brand',
    name: brandName,
  }
  const brandDescription = ctx.brandDescription?.trim()
  if (brandDescription) brandSchema.description = brandDescription
  if (ctx.brandSlug) {
    brandSchema.url = absoluteStorefrontPath(`/brand/${ctx.brandSlug}`)
  }
  if (ctx.brandWebsite?.trim()) {
    brandSchema.sameAs = [ctx.brandWebsite.trim()]
  }

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: productSchemaDescription(product),
    image: product.images.map(toAbsoluteImageUrl),
    sku: ctx.sku || product.id,
    brand: brandSchema,
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: SEO_PRICE_CURRENCY,
      price: price.toFixed(2),
      availability: availabilityFromProduct(product),
      priceValidUntil,
      seller: {
        '@type': 'Organization',
        name: ctx.storeName ?? SEO_STORE_NAME,
      },
    },
  }

  if (reviews.count > 0 && reviews.average != null) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: reviews.average,
      reviewCount: reviews.count,
      bestRating: 5,
      worstRating: 1,
    }
  }

  if (reviews.items.length > 0) {
    schema.review = reviews.items.slice(0, 10).map((r) => ({
      '@type': 'Review',
      reviewRating: {
        '@type': 'Rating',
        ratingValue: r.rating,
        bestRating: 5,
        worstRating: 1,
      },
      author: { '@type': 'Person', name: r.authorName },
      datePublished: r.createdAt.slice(0, 10),
      ...(r.body ? { reviewBody: r.body } : {}),
      ...(r.title ? { name: r.title } : {}),
    }))
  }

  return schema
}

export function buildProductFaqSchema(product: Product, faqs: Array<{ question: string; answer: string }>) {
  if (!faqs.length) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  }
}

export function buildBrandSchema(opts: {
  name: string
  description: string
  url: string
  logo?: string | null
  website?: string | null
}) {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Brand',
    name: opts.name,
    description: opts.description,
    url: opts.url,
  }
  if (opts.logo) schema.logo = toAbsoluteImageUrl(opts.logo)
  if (opts.website?.trim()) schema.sameAs = [opts.website.trim()]
  return schema
}

export function buildCollectionPageSchema(opts: {
  name: string
  description: string
  url: string
  items: Array<{ position: number; name: string; url: string; image: string }>
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.name,
    description: opts.description,
    url: opts.url,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: opts.items.map((item) => ({
        '@type': 'ListItem',
        position: item.position,
        item: {
          '@type': 'Product',
          name: item.name,
          url: item.url,
          image: item.image,
        },
      })),
    },
  }
}

export function buildFaqPageSchema(faqs: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  }
}

export function buildArticleSchema(opts: {
  title: string
  description: string
  url: string
  image?: string
  datePublished: string
  dateModified: string
  authorName?: string
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.title,
    description: opts.description,
    image: opts.image ? [opts.image] : undefined,
    datePublished: opts.datePublished,
    dateModified: opts.dateModified,
    author: {
      '@type': 'Organization',
      name: opts.authorName ?? SEO_STORE_NAME,
    },
    publisher: {
      '@type': 'Organization',
      name: SEO_STORE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: absoluteStorefrontPath('/favicon.ico'),
      },
    },
    mainEntityOfPage: opts.url,
  }
}

export function buildSpeakableWebPageSchema(cssSelectors: string[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: cssSelectors,
    },
  }
}
