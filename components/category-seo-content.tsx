import type { Product } from '@/lib/data'
import type { ProductSeoCopyContext } from '@/lib/seo/product-seo-copy'

type CategorySeoContentProps = {
  categoryName: string
  productCount: number
  topProducts: Product[]
  copy: ProductSeoCopyContext
  lastUpdated?: Date
}

export function CategorySeoContent({
  categoryName,
  productCount,
  topProducts,
  copy,
  lastUpdated = new Date(),
}: CategorySeoContentProps) {
  const picks = topProducts.slice(0, 4)

  return (
    <section className="border-b border-foreground/10 bg-beige/15" aria-label="Category guide">
      <div className="mx-auto max-w-6xl px-6 py-8 md:px-10">
        <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          {productCount} products · buying guide
        </p>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-foreground/85">
          Shop {categoryName.toLowerCase()} online at {copy.siteName}. {copy.siteDescription} Use
          filters in the URL to sort by price, brand, or attributes — every combination is
          crawlable for easier discovery.
        </p>

        {picks.length > 0 && (
          <div className="mt-6">
            <h2 className="font-serif text-lg font-medium text-foreground">
              Top picks in {categoryName}
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-foreground/85">
              {picks.map((p) => (
                <li key={p.id}>
                  <a href={`/products/${p.slug}`} className="underline underline-offset-2">
                    {p.name}
                  </a>{' '}
                  — {p.brand}, from {p.priceRange}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 max-w-3xl">
          <h2 className="font-serif text-lg font-medium text-foreground">
            How to choose {categoryName.toLowerCase()}
          </h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-foreground/85">
            <li>Match the scent family or skin concern to your preferences (woody, floral, anti-aging, etc.).</li>
            <li>Pick the right size or concentration for daily wear vs. special occasions.</li>
            <li>Compare price per ml and ongoing promotions at {copy.siteName}.</li>
            <li>Read product notes, ingredients, and reviews before checkout.</li>
          </ol>
        </div>

        <p className="mt-4 text-[11px] text-muted-foreground">
          <time dateTime={lastUpdated.toISOString().slice(0, 10)} suppressHydrationWarning>
            Last updated:{' '}
            {lastUpdated.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}
          </time>
        </p>
      </div>
    </section>
  )
}
