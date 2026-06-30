import type { Product } from '@/lib/data'
import { prisma } from '@/lib/prisma'
import type { BreadcrumbItem, ProductReviewForSchema, ProductSeoContext } from '@/lib/seo/schemas'
import { reviewAuthorName } from '@/lib/review-author'
import {
  productDescriptionAudienceSentence,
  productDescriptionFirstSentence,
  productDescriptionPlain,
} from '@/lib/seo/product-seo-copy'
import { getCategoryBySlug } from '@/lib/catalog'
import { normalizePlainText } from '@/lib/normalize-plain-text'

const FAQ_ANSWER_MAX = 2000
const FAQ_MAX_ITEMS = 10

function stripHtmlToPlain(html: string): string {
  return normalizePlainText(html)
}

/** Pull Q&A pairs from admin description HTML (headings, bold leads, or paragraphs). */
function extractFaqsFromDescription(html: string): Array<{ question: string; answer: string }> {
  const input = html?.trim()
  if (!input) return []

  const faqs: Array<{ question: string; answer: string }> = []

  const headingRe = /<h([2-4])[^>]*>([\s\S]*?)<\/h\1>/gi
  const headings = [...input.matchAll(headingRe)]
  if (headings.length > 0) {
    for (let i = 0; i < headings.length; i++) {
      const question = stripHtmlToPlain(headings[i][2] ?? '')
      if (!question) continue
      const start = (headings[i].index ?? 0) + headings[i][0].length
      const end =
        i + 1 < headings.length ? (headings[i + 1].index ?? input.length) : input.length
      const answer = stripHtmlToPlain(input.slice(start, end))
      if (answer) faqs.push({ question, answer: answer.slice(0, FAQ_ANSWER_MAX) })
    }
    return faqs
  }

  const paragraphRe = /<p[^>]*>([\s\S]*?)<\/p>/gi
  for (const match of input.matchAll(paragraphRe)) {
    const inner = match[1] ?? ''
    const strongLead = inner.match(
      /^<(strong|b)[^>]*>([\s\S]*?)<\/\1>\s*(?:[,:–—-]\s*)?([\s\S]*)$/i
    )
    if (strongLead) {
      const question = stripHtmlToPlain(strongLead[2] ?? '')
      const answer = stripHtmlToPlain(strongLead[3] ?? '')
      if (question && answer.length > 20) {
        faqs.push({ question, answer: answer.slice(0, FAQ_ANSWER_MAX) })
        continue
      }
    }

    const plain = stripHtmlToPlain(inner)
    if (plain.length < 40) continue

    const qMark = plain.indexOf('?')
    if (qMark > 8 && qMark < 140) {
      const question = plain.slice(0, qMark + 1).trim()
      const answer = plain.slice(qMark + 1).trim()
      faqs.push({
        question,
        answer: (answer || plain).slice(0, FAQ_ANSWER_MAX),
      })
      continue
    }

    faqs.push({
      question: plain.split(/[.!?]/)[0]?.trim().slice(0, 120) || plain.slice(0, 80),
      answer: plain.slice(0, FAQ_ANSWER_MAX),
    })
  }

  return faqs
}

/**
 * FAQ schema + sr-only block content derived from the product description (and
 * short description / how-to-use when they add real copy), not generic templates.
 */
export function buildProductFaqs(product: Product): Array<{ question: string; answer: string }> {
  const faqs = extractFaqsFromDescription(product.description)

  const howTo = normalizePlainText(product.howToUse)
  if (howTo.length > 20) {
    faqs.push({
      question: howTo.split(/[.!?]/)[0]?.trim().slice(0, 120) || howTo.slice(0, 80),
      answer: howTo.slice(0, FAQ_ANSWER_MAX),
    })
  }

  if (faqs.length === 0) {
    const combined = [normalizePlainText(product.shortDescription), normalizePlainText(product.description)]
      .filter(Boolean)
      .join(' ')
      .trim()
    if (combined.length > 20) {
      faqs.push({
        question: product.name,
        answer: combined.slice(0, FAQ_ANSWER_MAX),
      })
    }
  }

  return faqs.slice(0, FAQ_MAX_ITEMS)
}

export async function getProductSeoContextBySlug(slug: string): Promise<ProductSeoContext | null> {
  try {
    const row = await prisma.product.findFirst({
      where: { slug, status: 'published' },
      select: {
        sku: true,
        updatedAt: true,
        categories: { select: { slug: true, name: true }, orderBy: { name: 'asc' } },
        brand: {
          select: {
            name: true,
            slug: true,
            description: true,
            website: true,
          },
        },
      },
    })
    if (!row) return null

    const primary = row.categories[0]
    const categoryBreadcrumbs: BreadcrumbItem[] = [{ name: 'Home', path: '/' }]
    if (primary) {
      const cat = await getCategoryBySlug(primary.slug)
      if (cat) {
        for (const a of cat.ancestors) {
          categoryBreadcrumbs.push({ name: a.name, path: `/category/${a.slug}` })
        }
        categoryBreadcrumbs.push({ name: cat.name, path: `/category/${cat.slug}` })
      }
    }

    return {
      sku: row.sku,
      updatedAt: row.updatedAt,
      categoryBreadcrumbs,
      brandName: row.brand?.name ?? null,
      brandDescription: row.brand?.description ?? null,
      brandSlug: row.brand?.slug ?? null,
      brandWebsite: row.brand?.website ?? null,
    }
  } catch {
    return null
  }
}

export async function getProductReviewsForSchema(slug: string): Promise<{
  average: number | null
  count: number
  items: ProductReviewForSchema[]
}> {
  try {
    const product = await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    })
    if (!product) return { average: null, count: 0, items: [] }

    const reviews = await prisma.productReview.findMany({
      where: { productId: product.id, approved: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { user: { select: { name: true, email: true } } },
    })

    const items: ProductReviewForSchema[] = reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      authorName: reviewAuthorName(r),
      createdAt: r.createdAt.toISOString(),
    }))

    const count = items.length
    const average =
      count > 0
        ? Math.round((items.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10
        : null

    return { average, count, items }
  } catch {
    return { average: null, count: 0, items: [] }
  }
}

export function buildProductBreadcrumbs(
  product: Product,
  ctx: ProductSeoContext | null
): BreadcrumbItem[] {
  const crumbs = ctx?.categoryBreadcrumbs ?? [{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }]
  return [...crumbs, { name: product.name, path: `/products/${product.slug}` }]
}

export function productKeyFeatures(product: Product): string[] {
  const features: string[] = []
  const firstSentence = productDescriptionFirstSentence(product)
  if (firstSentence) features.push(firstSentence)

  if (product.showIngredients && product.ingredients) {
    features.push(`Formula highlights: ${product.ingredients.split(/[,;]+/).slice(0, 4).join(', ')}`)
  } else if (product.topNotes) {
    features.push(`Notat kryesore: ${normalizePlainText(product.topNotes)}`)
  }
  if (product.middleNotes) {
    features.push(`Notat e mesme: ${normalizePlainText(product.middleNotes)}`)
  }
  if (product.baseNotes) {
    features.push(`Notat bazë: ${normalizePlainText(product.baseNotes)}`)
  }
  if (product.isNew) features.push('New arrival')
  if (product.isBestseller) features.push('Bestseller')
  features.push(`Price from ${product.priceRange}`)
  features.push(`Brand: ${product.brand}`)
  return features.filter(Boolean).slice(0, 6)
}

export function productAudienceLine(product: Product): string {
  return productDescriptionAudienceSentence(product) || productDescriptionPlain(product)
}

export type SitemapEntry = {
  url: string
  lastModified?: Date
  changeFrequency?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'
  priority?: number
}

export async function getSitemapEntries(): Promise<SitemapEntry[]> {
  const origin = (await import('@/lib/seo/site-url')).getStorefrontOrigin()
  const base = origin.replace(/\/+$/, '')
  const staticPages: SitemapEntry[] = [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/shop`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/about`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/contact`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/faq`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/blog`, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${base}/brands`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${base}/shipping`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/stores`, changeFrequency: 'monthly', priority: 0.5 },
  ]

  const [products, categories, posts] = await Promise.all([
    prisma.product.findMany({
      where: { status: 'published', isGiftCard: false, slug: { not: 'discovery-set' } },
      select: { slug: true, updatedAt: true },
    }),
    prisma.category.findMany({ select: { slug: true, updatedAt: true } }),
    prisma.blogPost.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true, publishedAt: true },
    }),
  ])

  const productEntries: SitemapEntry[] = products.map((p) => ({
    url: `${base}/products/${encodeURIComponent(p.slug)}`,
    lastModified: p.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  const categoryEntries: SitemapEntry[] = categories.map((c) => ({
    url: `${base}/category/${encodeURIComponent(c.slug)}`,
    lastModified: c.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  const blogEntries: SitemapEntry[] = posts.map((p) => ({
    url: `${base}/blog/${encodeURIComponent(p.slug)}`,
    lastModified: p.publishedAt ?? p.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.6,
  }))

  return [...staticPages, ...categoryEntries, ...productEntries, ...blogEntries]
}
