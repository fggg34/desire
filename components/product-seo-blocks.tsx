import type { Product } from '@/lib/data'
import {
  buildProductFaqs,
  productAudienceLine,
  productKeyFeatures,
} from '@/lib/seo/catalog-seo'
import type { ProductSeoCopyContext } from '@/lib/seo/product-seo-copy'
import { productDescriptionPlain } from '@/lib/seo/product-seo-copy'

type ProductSeoBlocksProps = {
  product: Product
  lastUpdated: Date
  copy: ProductSeoCopyContext
}

function formatUpdatedDate(d: Date) {
  return d.toISOString().slice(0, 10)
}

/**
 * Semantic PDP content for traditional + AI SEO (features, audience, FAQ).
 * Product copy only in main blocks; store blurb kept in the footer aside.
 */
export function ProductSeoBlocks({ product, lastUpdated, copy }: ProductSeoBlocksProps) {
  const faqs = buildProductFaqs(product)
  const features = productKeyFeatures(product)
  const audience = productAudienceLine(product)
  const inStock = product.variants.some((v) => v.inStock)
  const descriptionPlain = productDescriptionPlain(product)

  return (
    <section className="sr-only" aria-label="Product information for search">
      <div className="mx-auto max-w-6xl px-6 py-10 md:px-10 md:py-14">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          <time dateTime={formatUpdatedDate(lastUpdated)} suppressHydrationWarning>
            Last updated: {lastUpdated.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}
          </time>
        </p>

        <div className="mt-6 max-w-3xl">
          <h2 className="font-serif text-xl font-medium tracking-[0.04em] text-foreground">
            What is {product.name}?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-foreground/85">
            {product.name} by {product.brand}: {descriptionPlain || product.name}.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Price: {product.priceRange}
            {product.comparePriceRange ? ` (was ${product.comparePriceRange})` : ''}.{' '}
            Availability: {inStock ? 'In stock online' : 'Currently unavailable'}.
          </p>
        </div>

        <div className="mt-8">
          <h2 className="font-serif text-lg font-medium text-foreground">Key features</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground/85">
            {features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>

        <div className="mt-8 max-w-3xl">
          <h2 className="font-serif text-lg font-medium text-foreground">Who is this for?</h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground/85">{audience}</p>
        </div>

        {product.productAttrs && Object.keys(product.productAttrs).length > 0 && (
          <div className="mt-8 overflow-x-auto">
            <h2 className="font-serif text-lg font-medium text-foreground">Specifications</h2>
            <table className="mt-3 w-full min-w-[280px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-foreground/15">
                  <th scope="col" className="py-2 pr-4 font-medium text-foreground">
                    Attribute
                  </th>
                  <th scope="col" className="py-2 font-medium text-foreground">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(product.productAttrs).map(([key, vals]) => (
                  <tr key={key} className="border-b border-foreground/10">
                    <th scope="row" className="py-2 pr-4 font-normal text-muted-foreground">
                      {key}
                    </th>
                    <td className="py-2 text-foreground/85">
                      {Array.isArray(vals) ? vals.join(', ') : String(vals ?? '')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {faqs.length > 0 && (
          <div className="mt-10" id="product-faq">
            <h2 className="font-serif text-xl font-medium text-foreground">
              Frequently asked questions
            </h2>
            <dl className="mt-4 divide-y divide-foreground/10">
              {faqs.map((faq) => (
                <div key={faq.question} className="py-4">
                  <dt className="text-sm font-medium text-foreground">{faq.question}</dt>
                  <dd className="product-faq-answer mt-2 text-sm leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <aside className="mt-10 rounded border border-foreground/10 bg-background/80 px-5 py-4 text-sm text-muted-foreground">
          <p>
            <strong className="font-medium text-foreground">About {copy.siteName}:</strong>{' '}
            {copy.aboutBlurb} See our{' '}
            <a href="/about" className="underline underline-offset-2 hover:text-foreground">
              about page
            </a>{' '}
            and{' '}
            <a href="/faq" className="underline underline-offset-2 hover:text-foreground">
              shipping &amp; returns
            </a>
            .
          </p>
        </aside>
      </div>
    </section>
  )
}
