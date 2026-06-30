import type { Product } from '@/lib/data'
import { slugify } from '@/lib/slug'

/** Canonical `/brand/[slug]` segment for a storefront product. */
export function productBrandSlug(product: Pick<Product, 'brand' | 'brandSlug'>): string {
  const fromDb = product.brandSlug?.trim()
  if (fromDb) return fromDb
  const name = product.brand?.trim()
  return name ? slugify(name) : ''
}
