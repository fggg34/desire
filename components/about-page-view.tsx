import Image from 'next/image'
import Link from 'next/link'
import { BrandsCarousel } from '@/components/brands-carousel'
import { cn } from '@/lib/utils'
import type { AboutSplitSection, AboutStructured } from '@/lib/cms-structured-pages'
import type { StorefrontBrandListItem } from '@/lib/catalog'

function AboutSplitBand({ section }: { section: AboutSplitSection }) {
  const imageLeftDesktop = section.imageColumn === 'first'

  const imageBlock = (
    <div
      className={cn(
        'flex w-full items-center justify-center px-0 py-8 md:justify-center md:py-12',
        !imageLeftDesktop && 'order-1 md:order-2'
      )}
    >
      {section.imageSrc.trim() ? (
        <Image
          src={section.imageSrc.trim()}
          alt={section.imageAlt}
          width={1920}
          height={1080}
          className="h-auto max-h-[650px] w-full object-cover object-center"
          sizes="(min-width: 768px) 50vw, 100vw"
        />
      ) : (
        <div className="flex h-[220px] w-full max-w-xl items-center justify-center border border-dashed border-foreground/15 bg-muted/30 text-sm text-muted-foreground md:h-[380px]">
          Image URL missing
        </div>
      )}
    </div>
  )

  const textBlock = (
    <div
      className={cn(
        'order-2 flex flex-col items-center justify-center px-0 py-[20px] text-center md:px-14 md:py-20 lg:px-20 lg:py-24',
        imageLeftDesktop ? 'md:order-2' : 'md:order-1'
      )}
    >
      <h2
        id={section.headingId}
        className="max-w-md font-sans text-[15px] font-bold uppercase leading-snug tracking-[0.14em] text-[#1a1a1a] sm:text-base md:max-w-lg md:text-[17px] md:leading-[1.45] md:tracking-[0.12em]"
      >
        {section.heading}
      </h2>
      <p className="mx-auto mt-8 max-w-lg text-[14px] font-normal leading-[1.75] text-[#1a1a1a] sm:text-[15px] md:mt-10">
        {section.body}
      </p>
      {section.ctaLabel.trim() ? (
        <Link
          href={section.ctaHref.trim() || '#'}
          className="mt-10 inline-block font-sans text-[13px] font-semibold text-[#1a1a1a] underline decoration-[#1a1a1a] underline-offset-[10px] transition-opacity hover:opacity-60 sm:text-sm"
        >
          {section.ctaLabel.trim()}
        </Link>
      ) : null}
    </div>
  )

  return (
    <section className="bg-white" aria-labelledby={section.headingId}>
      <div className="mx-auto grid max-w-[1600px] md:grid-cols-2 md:items-center">
        {imageLeftDesktop ? (
          <>
            {imageBlock}
            {textBlock}
          </>
        ) : (
          <>
            {textBlock}
            {imageBlock}
          </>
        )}
      </div>
    </section>
  )
}

export function AboutPageView({
  data,
  brands,
  brandsCarousel,
}: {
  data: AboutStructured
  brands: StorefrontBrandListItem[]
  brandsCarousel: {
    enabled: boolean
    title: string
    viewAllHref: string
    viewAllLabel: string
  }
}) {
  const aboveMetiers = data.splits.slice(0, 2)
  const belowMetiers = data.splits.slice(2)

  return (
    <article className="bg-white text-[#1a1a1a]">
      {data.heroImageSrc.trim() ? (
        <section
          className="grid h-[64dvh] min-h-[64dvh] max-h-[64dvh] grid-rows-[1fr_auto] overflow-hidden md:h-[90dvh] md:min-h-[90dvh] md:max-h-[90dvh]"
          aria-label={data.heroAriaLabel}
        >
          <div className="relative min-h-0 w-full">
            <Image
              src={data.heroImageSrc.trim()}
              alt={data.heroImageAlt}
              fill
              priority
              className="object-cover object-center"
              sizes="100vw"
            />
          </div>

          <div className="flex flex-col items-center justify-center px-6 py-10 text-center sm:py-12 md:py-14">
            <p className="text-[10px] font-medium uppercase tracking-[0.42em] text-[#1a1a1a]/55 sm:text-[11px]">
              {data.heroEyebrow}
            </p>
            <h1 className="mt-4 max-w-4xl font-sans text-[22px] font-semibold uppercase leading-[1.15] tracking-[0.06em] text-[#1a1a1a] sm:text-3xl md:text-[34px] lg:text-[38px]">
              {data.heroTitle}
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-[14px] font-light leading-relaxed text-[#3a3a3a] sm:text-[15px] md:leading-[1.75]">
              {data.heroLead}
            </p>
          </div>
        </section>
      ) : null}

      {aboveMetiers.map((section) => (
        <AboutSplitBand key={section.headingId} section={section} />
      ))}

      {brandsCarousel.enabled && brands.length > 0 ? (
        <BrandsCarousel
          brands={brands}
          title={brandsCarousel.title}
          viewAllHref={brandsCarousel.viewAllHref}
          viewAllLabel={brandsCarousel.viewAllLabel}
        />
      ) : null}

      {belowMetiers.map((section, i) => (
        <AboutSplitBand key={`${section.headingId}-${i + aboveMetiers.length}`} section={section} />
      ))}
    </article>
  )
}
