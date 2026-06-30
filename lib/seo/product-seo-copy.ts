import { cache } from 'react'
import type { Product } from '@/lib/data'
import { normalizePlainText } from '@/lib/normalize-plain-text'
import { getAboutStructuredPage } from '@/lib/get-storefront-structured-page'
import { getGlobalSchemaContext } from '@/lib/seo/global-schema-context'

export type ProductSeoCopyContext = {
  siteName: string
  siteDescription: string
  /** Short “about the store” blurb for PDP footers and fallbacks. */
  aboutBlurb: string
}

export const getProductSeoCopyContext = cache(async (): Promise<ProductSeoCopyContext> => {
  const [global, aboutPage] = await Promise.all([
    getGlobalSchemaContext(),
    getAboutStructuredPage(),
  ])

  const aboutBlurb =
    aboutPage.metaDescription?.trim() ||
    aboutPage.data.heroLead?.trim() ||
    global.siteDescription

  return {
    siteName: global.siteName,
    siteDescription: global.siteDescription,
    aboutBlurb,
  }
})

export function productDescriptionPlain(product: Pick<Product, 'description' | 'shortDescription'>): string {
  return normalizePlainText(product.description) || normalizePlainText(product.shortDescription)
}

function descriptionSentences(product: Pick<Product, 'description' | 'shortDescription'>): string[] {
  const plain = productDescriptionPlain(product)
  if (!plain) return []
  return plain
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10)
}

export function productDescriptionFirstSentence(product: Product): string {
  const plain = productDescriptionPlain(product)
  if (!plain) return ''
  return plain.split(/[.!?]/)[0]?.trim() || plain.slice(0, 200)
}

export function productDescriptionAudienceSentence(product: Product): string {
  const sentences = descriptionSentences(product)
  if (sentences.length >= 2) return sentences[1]
  if (sentences.length === 1) return sentences[0]
  return normalizePlainText(product.shortDescription)
}

/** Expert summary — product fields only. */
export function buildExpertSummaryText(product: Product): string {
  const desc =
    productDescriptionPlain(product) ||
    `${product.name} by ${product.brand}.`

  let text = `${product.name} by ${product.brand}: ${desc.replace(/\.$/, '')}.`

  const topNotes = product.topNotes?.trim()
  if (topNotes) {
    text += ` Notat kryesore: ${normalizePlainText(topNotes)}.`
  }

  text += ` ${product.priceRange}.`
  return text
}
