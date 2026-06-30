import type { Product } from '@/lib/data'
import type { StorefrontBrand } from '@/lib/catalog'
import {
  archiveAudienceSentence,
  archiveDescriptionPlain,
  archiveFirstSentence,
} from '@/lib/seo/archive-seo'
import {
  buildBrandExpertSummaryText,
  type BrandSeoLabels,
} from '@/lib/seo/brand-seo-labels'

type BrandSeoBlocksProps = {
  brand: StorefrontBrand
  products: Product[]
  lastUpdated: Date
  labels: BrandSeoLabels
}

function formatUpdatedDate(d: Date) {
  return d.toISOString().slice(0, 10)
}

export function BrandExpertSummary({
  brand,
  productCount,
  labels,
}: {
  brand: StorefrontBrand
  productCount: number
  labels: BrandSeoLabels
}) {
  const descriptionPlain = archiveDescriptionPlain(brand.description)
  return (
    <div id="brand-expert-summary" className="sr-only">
      <p>{buildBrandExpertSummaryText(brand.name, descriptionPlain, productCount, labels)}</p>
    </div>
  )
}

export function BrandSeoBlocks({ brand, products, lastUpdated, labels }: BrandSeoBlocksProps) {
  const descriptionPlain = archiveDescriptionPlain(brand.description)
  const firstSentence = archiveFirstSentence(descriptionPlain)
  const audience = archiveAudienceSentence(descriptionPlain)
  const topLines = products
    .slice(0, 6)
    .map((p) => labels.topProductLine(p.name, p.brand, p.priceRange))

  return (
    <section className="sr-only" aria-label={labels.sectionAria}>
      <div className="mx-auto max-w-6xl px-6 py-10 md:px-10 md:py-14">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          <time dateTime={formatUpdatedDate(lastUpdated)} suppressHydrationWarning>
            {labels.lastUpdated}{' '}
            {lastUpdated.toLocaleDateString(labels.dateLocale, {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </time>
        </p>

        <div className="mt-6 max-w-3xl">
          <h2 className="font-serif text-xl font-medium text-foreground">
            {labels.about(brand.name)}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-foreground/85">
            {descriptionPlain || brand.name}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{labels.productCount(products.length)}</p>
        </div>

        {firstSentence && (
          <div className="mt-8">
            <h2 className="font-serif text-lg font-medium text-foreground">{labels.overview}</h2>
            <p className="mt-2 text-sm leading-relaxed text-foreground/85">{firstSentence}</p>
          </div>
        )}

        {audience && (
          <div className="mt-8 max-w-3xl">
            <h2 className="font-serif text-lg font-medium text-foreground">{labels.audience}</h2>
            <p className="mt-2 text-sm leading-relaxed text-foreground/85">{audience}</p>
          </div>
        )}

        {topLines.length > 0 && (
          <div className="mt-8">
            <h2 className="font-serif text-lg font-medium text-foreground">
              {labels.collection(brand.name)}
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground/85">
              {topLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
