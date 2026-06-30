import type { Product } from '@/lib/data'
import { buildExpertSummaryText } from '@/lib/seo/product-seo-copy'

/** Citable snippet for AI/search — rendered above the PDP chrome. */
export function ProductExpertSummary({ product }: { product: Product }) {
  return (
    <div id="product-expert-summary" className="sr-only">
      <p>
        <span>Expert summary: </span>
        {buildExpertSummaryText(product)}
      </p>
    </div>
  )
}
