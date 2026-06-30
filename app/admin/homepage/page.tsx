import { prisma } from '@/lib/prisma'
import { HeroSlidesForm } from '@/components/admin/homepage/hero-slides-form'
import { FeaturedProductsForm } from '@/components/admin/homepage/featured-products-form'
import { UniqueScentsForm } from '@/components/admin/homepage/unique-scents-form'
import { CategoryShowcaseForm } from '@/components/admin/homepage/category-showcase-form'
import { ExclusiveBrandsCarouselForm } from '@/components/admin/homepage/exclusive-brands-carousel-form'
import { EditorialBannerForm } from '@/components/admin/homepage/editorial-banner-form'
import { SignaturePromoForm } from '@/components/admin/homepage/signature-promo-form'
import { HomepageSeoForm } from '@/components/admin/homepage/homepage-seo-form'
import {
  CATEGORY_SHOWCASE_DEFAULTS,
  EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS,
  FEATURED_PRODUCTS_DEFAULTS,
  FRAGRANCES_FOR_HER_DEFAULTS,
  FRAGRANCES_FOR_HIM_DEFAULTS,
  HOMEPAGE_SEO_DEFAULTS,
  HOMEPAGE_SECTION_KEYS,
  SIGNATURE_PROMO_DEFAULTS,
  UNIQUE_SCENTS_DEFAULTS,
  UNIQUE_SCENTS_SECONDARY_DEFAULTS,
  parseCategoryShowcaseConfig,
  parseExclusiveBrandsCarouselConfig,
  parseFeaturedProductsConfig,
  parseFragrancesForHerConfig,
  parseFragrancesForHimConfig,
  parseHomepageSeoConfig,
  parseSignaturePromoConfig,
  parseUniqueScentsConfig,
} from '@/lib/homepage-sections'

export const dynamic = 'force-dynamic'

export default async function AdminHomepagePage() {
  const [
    heroSlides,
    homepageSeoRow,
    featuredProductsRow,
    uniqueScentsRow,
    uniqueScentsSecondaryRow,
    categoryShowcaseRow,
    exclusiveBrandsRow,
    fragrancesForHerRow,
    fragrancesForHimRow,
    signaturePromoRow,
    brandRows,
  ] = await Promise.all([
    prisma.heroSlide.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.homepageSectionConfig.findUnique({
      where: { key: HOMEPAGE_SECTION_KEYS.homepageSeo },
    }),
    prisma.homepageSectionConfig.findUnique({
      where: { key: HOMEPAGE_SECTION_KEYS.featuredProducts },
    }),
    prisma.homepageSectionConfig.findUnique({
      where: { key: HOMEPAGE_SECTION_KEYS.uniqueScents },
    }),
    prisma.homepageSectionConfig.findUnique({
      where: { key: HOMEPAGE_SECTION_KEYS.uniqueScentsSecondary },
    }),
    prisma.homepageSectionConfig.findUnique({
      where: { key: HOMEPAGE_SECTION_KEYS.categoryShowcase },
    }),
    prisma.homepageSectionConfig.findUnique({
      where: { key: HOMEPAGE_SECTION_KEYS.exclusiveBrandsCarousel },
    }),
    prisma.homepageSectionConfig.findUnique({
      where: { key: HOMEPAGE_SECTION_KEYS.fragrancesForHer },
    }),
    prisma.homepageSectionConfig.findUnique({
      where: { key: HOMEPAGE_SECTION_KEYS.fragrancesForHim },
    }),
    prisma.homepageSectionConfig.findUnique({
      where: { key: HOMEPAGE_SECTION_KEYS.signaturePromotions },
    }),
    prisma.brand.findMany({ select: { id: true, slug: true, name: true }, orderBy: { name: 'asc' } }),
  ])

  const featuredProductsConfig = featuredProductsRow
    ? parseFeaturedProductsConfig(featuredProductsRow.data)
    : FEATURED_PRODUCTS_DEFAULTS
  const featuredProductsEnabled = featuredProductsRow?.enabled ?? true

  const uniqueScentsConfig = uniqueScentsRow
    ? parseUniqueScentsConfig(uniqueScentsRow.data)
    : UNIQUE_SCENTS_DEFAULTS
  const uniqueScentsEnabled = uniqueScentsRow?.enabled ?? true

  const uniqueScentsSecondaryConfig = uniqueScentsSecondaryRow
    ? parseUniqueScentsConfig(uniqueScentsSecondaryRow.data)
    : UNIQUE_SCENTS_SECONDARY_DEFAULTS
  const uniqueScentsSecondaryEnabled = uniqueScentsSecondaryRow?.enabled ?? true

  const categoryShowcaseConfig = categoryShowcaseRow
    ? parseCategoryShowcaseConfig(categoryShowcaseRow.data)
    : CATEGORY_SHOWCASE_DEFAULTS
  const categoryShowcaseEnabled = categoryShowcaseRow?.enabled ?? true

  const exclusiveBrandsConfig = exclusiveBrandsRow
    ? parseExclusiveBrandsCarouselConfig(exclusiveBrandsRow.data)
    : EXCLUSIVE_BRANDS_CAROUSEL_DEFAULTS
  const exclusiveBrandsEnabled = exclusiveBrandsRow?.enabled ?? true

  const fragrancesForHerConfig = fragrancesForHerRow
    ? parseFragrancesForHerConfig(fragrancesForHerRow.data)
    : FRAGRANCES_FOR_HER_DEFAULTS
  const fragrancesForHerEnabled = fragrancesForHerRow?.enabled ?? true

  const fragrancesForHimConfig = fragrancesForHimRow
    ? parseFragrancesForHimConfig(fragrancesForHimRow.data)
    : FRAGRANCES_FOR_HIM_DEFAULTS
  const fragrancesForHimEnabled = fragrancesForHimRow?.enabled ?? true

  const signaturePromoConfig = signaturePromoRow
    ? parseSignaturePromoConfig(signaturePromoRow.data)
    : SIGNATURE_PROMO_DEFAULTS
  const signaturePromoEnabled = signaturePromoRow?.enabled ?? true
  const homepageSeoConfig = homepageSeoRow
    ? parseHomepageSeoConfig(homepageSeoRow.data)
    : HOMEPAGE_SEO_DEFAULTS
  const homepageSeoEnabled = homepageSeoRow?.enabled ?? true

  return (
    <div className="max-w-3xl space-y-10">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight">Homepage</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage each homepage section independently. More sections can be added here
          in the future.
        </p>
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Hero slider
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Top-of-page carousel: add slides with image, title, subtitle, and link.
            Title and subtitle are optional.
          </p>
        </div>
        <HeroSlidesForm initialRows={heroSlides} />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            SEO
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure the homepage metadata shown in search engines and social sharing cards.
          </p>
        </div>
        <HomepageSeoForm initialEnabled={homepageSeoEnabled} initialConfig={homepageSeoConfig} />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Featured products
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Tabbed product carousel shown at the top of the homepage. Each tab can auto-fill
            from a brand or contain a hand-picked product list.
          </p>
        </div>
        <FeaturedProductsForm
          initialEnabled={featuredProductsEnabled}
          initialConfig={featuredProductsConfig}
          brands={brandRows}
        />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Content sections
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Editorial sections that appear between product blocks on the homepage, in display order.
          </p>
        </div>
        <CategoryShowcaseForm
          initialEnabled={categoryShowcaseEnabled}
          initialConfig={categoryShowcaseConfig}
        />
        <ExclusiveBrandsCarouselForm
          initialEnabled={exclusiveBrandsEnabled}
          initialConfig={exclusiveBrandsConfig}
          brands={brandRows}
        />
        <UniqueScentsForm
          sectionKey={HOMEPAGE_SECTION_KEYS.uniqueScents}
          initialEnabled={uniqueScentsEnabled}
          initialConfig={uniqueScentsConfig}
          brands={brandRows}
        />
        <EditorialBannerForm
          sectionKey={HOMEPAGE_SECTION_KEYS.fragrancesForHer}
          sectionTitle="Fragrances For Her"
          sectionDescription="Full-width editorial banner with scroll-in image, title, subtitle, and CTA."
          initialEnabled={fragrancesForHerEnabled}
          initialConfig={fragrancesForHerConfig}
        />
        <SignaturePromoForm
          initialEnabled={signaturePromoEnabled}
          initialConfig={signaturePromoConfig}
        />
        <UniqueScentsForm
          sectionKey={HOMEPAGE_SECTION_KEYS.uniqueScentsSecondary}
          sectionTitle="Unique Scents section (Secondary)"
          sectionDescription="Second image + copy + slider block shown before Fragrances For Him."
          idPrefix="us2"
          initialEnabled={uniqueScentsSecondaryEnabled}
          initialConfig={uniqueScentsSecondaryConfig}
          brands={brandRows}
        />
        <EditorialBannerForm
          sectionKey={HOMEPAGE_SECTION_KEYS.fragrancesForHim}
          sectionTitle="Fragrances For Him"
          sectionDescription="Full-width editorial banner with scroll-in image, title, subtitle, and CTA."
          initialEnabled={fragrancesForHimEnabled}
          initialConfig={fragrancesForHimConfig}
        />
      </section>
    </div>
  )
}
