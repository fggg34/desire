import { NextResponse } from 'next/server'
import { formatPrice } from '@/lib/admin/types'
import {
  deriveSearchSuggestionsFromHits,
  searchMatchingPages,
  searchStorefrontProductsWithCategories,
} from '@/lib/catalog'
import { jsonError } from '@/lib/api-helpers'

/** For search cards: prefer a variant with a real display price (skip OOS placeholders at 0). */
function pickSearchResultVariant(product: {
  variants: { price: number; compareAtPrice?: number }[]
}) {
  const { variants } = product
  if (!variants.length) return { price: 0, compareAtPrice: undefined as number | undefined }
  const priced = variants.filter((v) => v.price > 0)
  const pool = priced.length > 0 ? priced : variants
  return pool.reduce((a, b) => (a.price <= b.price ? a : b))
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q')?.trim() ?? ''
  if (q.length < 3) {
    return NextResponse.json({
      suggestions: [] as string[],
      pages: [] as { title: string; href: string }[],
      products: [] as Array<{
        id: string
        slug: string
        name: string
        brand: string
        categoryName: string
        image: string
        price: string
        compareAtPrice: string | null
        onSale: boolean
      }>,
    })
  }
  try {
    const [hits, pages] = await Promise.all([
      searchStorefrontProductsWithCategories(q, 4),
      searchMatchingPages(q, 5),
    ])
    const suggestions = deriveSearchSuggestionsFromHits(q, hits, 6)

    const products = hits.map(({ product, categoryName }) => {
      const v = pickSearchResultVariant(product)
      const onSale = v.compareAtPrice != null && v.compareAtPrice > v.price
      return {
        id: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        categoryName,
        image: product.images[0] ?? '/images/product-1.jpg',
        price: formatPrice(v.price),
        compareAtPrice: onSale ? formatPrice(v.compareAtPrice!) : null,
        onSale,
      }
    })

    return NextResponse.json({
      suggestions,
      pages: pages.map((p) => ({ title: p.title, href: `/${p.slug}` })),
      products,
    })
  } catch (e) {
    console.error(e)
    return jsonError('Search failed', 500)
  }
}
