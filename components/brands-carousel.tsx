'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import useEmblaCarousel from 'embla-carousel-react'
import Autoplay from 'embla-carousel-autoplay'
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react'
import type { StorefrontBrandListItem } from '@/lib/catalog'
import { cn } from '@/lib/utils'

type BrandsCarouselProps = {
  brands: StorefrontBrandListItem[]
  title?: string
  viewAllHref?: string
  viewAllLabel?: string
}

/**
 * Soft, calm brand strip for the homepage.
 *
 * - Beige panel breaks up the surrounding white sections.
 * - Embla auto-scrolls slowly; user can take over with arrows or swipe.
 * - Logos sit on small white tiles with a subtle "rise" on hover.
 * - Each tile links to /brand/[slug] so the storefront stays navigable.
 */
export function BrandsCarousel({
  brands,
  title = 'Our brands',
  viewAllHref = '/brands',
  viewAllLabel = 'Discover all brands',
}: BrandsCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      align: 'start',
      loop: true,
      dragFree: true,
      containScroll: 'trimSnaps',
    },
    [
      Autoplay({
        delay: 3500,
        stopOnInteraction: false,
        stopOnMouseEnter: true,
      }),
    ]
  )

  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi])
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    const onSelect = () => {
      setCanPrev(emblaApi.canScrollPrev())
      setCanNext(emblaApi.canScrollNext())
    }
    onSelect()
    emblaApi.on('select', onSelect)
    emblaApi.on('reInit', onSelect)
    return () => {
      emblaApi.off('select', onSelect)
      emblaApi.off('reInit', onSelect)
    }
  }, [emblaApi])

  if (!brands || brands.length === 0) return null

  return (
    <section
      aria-label="Brands we carry"
      className="bg-[#490004] py-12 md:py-16 lg:py-20"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 md:px-10 lg:px-14">
        {/* Header */}
        <div className="flex flex-row items-start justify-between gap-3 md:items-end md:justify-between md:gap-6">
          <h2 className="min-w-0 flex-1 pr-2 font-serif text-2xl leading-tight tracking-[0.06em] text-white sm:text-3xl md:pr-0 md:text-[40px]">
            {title}
          </h2>

          <div className="flex shrink-0 items-center gap-4 md:self-end">
            <Link
              href={viewAllHref}
              className="group inline-flex min-h-[44px] items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white md:tracking-[0.26em]"
            >
              <span className="relative pb-1 after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-right after:scale-x-100 after:bg-white after:transition-transform after:duration-500 group-hover:after:origin-left">
                {viewAllLabel}
              </span>
              <ArrowUpRight
                size={14}
                strokeWidth={1.4}
                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>

            <div className="hidden items-center gap-2 md:flex">
              <CarouselButton
                ariaLabel="Previous brands"
                onClick={scrollPrev}
                disabled={!canPrev}
              >
                <ChevronLeft size={16} strokeWidth={1.4} />
              </CarouselButton>
              <CarouselButton
                ariaLabel="Next brands"
                onClick={scrollNext}
                disabled={!canNext}
              >
                <ChevronRight size={16} strokeWidth={1.4} />
              </CarouselButton>
            </div>
          </div>
        </div>

        {/* Carousel */}
        <div className="relative mt-6 md:mt-10">
          {/* edge fades so logos seem to flow in/out of the panel */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-10 bg-gradient-to-r from-[#490004] to-transparent md:w-16" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-10 bg-gradient-to-l from-[#490004] to-transparent md:w-16" />

          <div className="overflow-hidden py-2" ref={emblaRef}>
            <div className="-ml-4 flex md:-ml-5">
              {brands.map((brand) => (
                <div
                  key={brand.id}
                  className={cn(
                    'pl-4 md:pl-5',
                    // 2 / 3 / 4 / 5 / 6 brands per view at responsive breakpoints
                    'shrink-0 basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 xl:basis-1/6'
                  )}
                >
                  <BrandTile brand={brand} />
                </div>
              ))}
            </div>
          </div>

          {/* Mobile arrows under the carousel */}
          <div className="mt-6 flex items-center justify-center gap-3 md:hidden">
            <CarouselButton
              ariaLabel="Previous brands"
              onClick={scrollPrev}
              disabled={!canPrev}
            >
              <ChevronLeft size={16} strokeWidth={1.4} />
            </CarouselButton>
            <CarouselButton
              ariaLabel="Next brands"
              onClick={scrollNext}
              disabled={!canNext}
            >
              <ChevronRight size={16} strokeWidth={1.4} />
            </CarouselButton>
          </div>
        </div>
      </div>
    </section>
  )
}

function CarouselButton({
  children,
  onClick,
  ariaLabel,
  disabled,
}: {
  children: React.ReactNode
  onClick: () => void
  ariaLabel: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cn(
        'flex h-9 w-9 items-center justify-center border border-white/30 bg-transparent text-white transition-colors md:h-10 md:w-10',
        disabled
          ? 'cursor-not-allowed opacity-40'
          : 'hover:border-white hover:bg-white hover:text-[#490004]'
      )}
    >
      {children}
    </button>
  )
}

function BrandTile({ brand }: { brand: StorefrontBrandListItem }) {
  const href = `/brand/${brand.slug}`
  const label = brand.name

  return (
    <Link
      href={href}
      aria-label={`Shop ${label}`}
      className="group relative z-[1] block h-full w-full min-h-0"
    >
      <div className="relative flex h-[120px] items-center justify-center overflow-hidden border border-foreground/10 bg-background px-4 transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:border-foreground/35 md:h-[140px] md:px-7">
        {brand.image ? (
          // Logos are usually transparent SVG/PNG, render with <img> for safe SVG support.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={brand.image}
            alt={label}
            loading="lazy"
            className="max-h-[60%] max-w-[80%] object-contain object-center opacity-80 transition-all duration-500 ease-out group-hover:opacity-100 group-hover:scale-[1.04]"
          />
        ) : (
          <span className="text-center font-serif text-base italic leading-tight tracking-[0.02em] text-foreground/65 transition-colors group-hover:text-foreground md:text-lg">
            {label}
          </span>
        )}
      </div>
      <p className="mt-3 text-center text-[10px] font-medium uppercase tracking-[0.26em] text-white/80 transition-colors group-hover:text-white">
        {label}
      </p>
    </Link>
  )
}
