import Link from 'next/link'

type FragrancesForHerSectionProps = {
  title?: string
  description?: string
  ctaLabel?: string
  ctaHref?: string
  image?: string
  imageAlt?: string
  /** Optional image below `md`; falls back to `image`. */
  mobileImage?: string
  mobileImageAlt?: string
}

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=1800&q=85'

/** Desktop banner art is 1920×500 — keep `md:aspect-[1920/500]` on the row in sync. */

export function FragrancesForHerSection({
  title = 'Fragrances For Her',
  description = 'Discover scented creations that capture her uniqueness.',
  ctaLabel = 'Shop Now',
  ctaHref = '/shop',
  image = DEFAULT_IMAGE,
  imageAlt = 'Fragrances for her',
  mobileImage,
  mobileImageAlt,
}: FragrancesForHerSectionProps) {
  const mobileSrc = mobileImage?.trim() ? mobileImage.trim() : image
  const srImageDescription =
    mobileImage?.trim() !== ''
      ? mobileImageAlt?.trim() || imageAlt
      : imageAlt

  return (
    <section aria-label={title} className="relative w-full overflow-hidden">
      {/* Mobile: full-width image, then copy below */}
      <div className="md:hidden">
        <div className="relative h-[320px] w-full overflow-hidden">
          <img
            src={mobileSrc}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
            style={{ objectPosition: 'right center' }}
          />
        </div>
        <div className="bg-background px-4 pb-10 pt-8">
          <div className="max-w-md">
            <h2 className="font-serif text-lg uppercase tracking-[0.14em] text-black sm:text-xl">
              {title}
            </h2>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-black/75">
              {description}
            </p>
            <Link
              href={ctaHref}
              className="relative mt-5 inline-flex min-h-[20px] items-center text-[11px] font-semibold uppercase tracking-[0.22em] text-black after:absolute after:-bottom-1 after:left-0 after:right-0 after:h-px after:bg-black after:content-['']"
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </div>

      {/* md+: full-width image + copy overlaid on the left */}
      <div className="relative mx-auto hidden w-full md:block md:aspect-[1920/500] md:min-h-0">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <img
            src={image}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover object-right"
          />
        </div>

        <div className="relative z-10 flex h-full items-center">
          <div className="max-w-md px-4 md:px-14 lg:px-20">
            <h2 className="font-serif text-lg uppercase tracking-[0.14em] text-white sm:text-xl md:text-2xl lg:text-[26px] lg:tracking-[0.22em]">
              {title}
            </h2>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-white/80 md:mt-5 md:text-sm">
              {description}
            </p>
            <Link
              href={ctaHref}
              className="relative mt-5 inline-flex min-h-[20px] items-center text-[11px] font-semibold uppercase tracking-[0.22em] text-white after:absolute after:-bottom-1 after:left-0 after:right-0 after:h-px after:bg-white after:content-[''] md:mt-7 md:tracking-[0.28em]"
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </div>

      <span className="sr-only">{srImageDescription}</span>
    </section>
  )
}
