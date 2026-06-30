'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import useEmblaCarousel from 'embla-carousel-react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Product } from '@/lib/data'
import { ProductCard } from '@/components/product-card'
import { cn } from '@/lib/utils'

export type ProductTab = {
  label: string
  products: Product[]
  viewAllLabel: string
  viewAllHref: string
}

export function TabbedProductSection({ tabs }: { tabs: ProductTab[] }) {
  const [active, setActive] = useState(0)
  const activeTab = tabs[active] ?? tabs[0]
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(false)

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    slidesToScroll: 1,
    containScroll: 'trimSnaps',
  })

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi])
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi])

  const updateScrollState = useCallback(() => {
    if (!emblaApi) return
    setCanScrollPrev(emblaApi.canScrollPrev())
    setCanScrollNext(emblaApi.canScrollNext())
  }, [emblaApi])

  const carouselProducts = activeTab.products.slice(0, 8)

  useEffect(() => {
    emblaApi?.reInit()
  }, [emblaApi, active])

  useEffect(() => {
    if (!emblaApi) return
    updateScrollState()
    emblaApi.on('reInit', updateScrollState)
    emblaApi.on('select', updateScrollState)
    return () => {
      emblaApi.off('reInit', updateScrollState)
      emblaApi.off('select', updateScrollState)
    }
  }, [emblaApi, updateScrollState])

  const desktopCarouselControls = (
    <div
      className="flex shrink-0 items-center justify-end gap-1 md:gap-3"
      role="group"
      aria-label="Product carousel controls"
    >
      <Link
        href={activeTab.viewAllHref}
        className="hidden min-h-[44px] items-center text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors hover:text-muted-foreground md:inline-flex"
      >
        {activeTab.viewAllLabel}
      </Link>
      <div className="flex gap-1">
        <button
          type="button"
          onClick={scrollPrev}
          disabled={!canScrollPrev}
          aria-label="Previous products"
          className="flex h-8 w-8 items-center justify-center border border-border/60 bg-background transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35 md:h-10 md:w-10"
        >
          <ChevronLeft size={12} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          onClick={scrollNext}
          disabled={!canScrollNext}
          aria-label="Next products"
          className="flex h-8 w-8 items-center justify-center border border-border/60 bg-background transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35 md:h-10 md:w-10"
        >
          <ChevronRight size={12} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )

  return (
    <section className="overflow-x-hidden py-10 md:py-14 lg:py-16" aria-label="Featured products">
      <div className="min-w-0 px-0 md:px-10 lg:px-14">
        {/* Mobile: tabs only. Desktop: tabs + view all + arrows */}
        <div className="mb-4 flex flex-col gap-0 px-[18px] pb-1 sm:mb-5 md:flex-row md:items-end md:justify-between md:gap-2 md:px-0 md:pb-3">
          <nav className="flex min-w-0 flex-nowrap justify-between gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:justify-start md:flex-wrap md:gap-7 md:overflow-visible md:pr-0">
            {tabs.map((t, i) => (
              <button
                key={`${i}-${t.label}`}
                type="button"
                onClick={() => setActive(i)}
                className={cn(
                  'min-h-[26px] whitespace-nowrap border-b-[1.5px] pb-0 text-[11px] uppercase tracking-[0.18em] transition-colors md:min-h-[44px] md:-mb-[13.5px] md:text-[12px]',
                  i === active
                    ? 'border-foreground font-semibold text-foreground'
                    : 'border-transparent font-medium text-muted-foreground hover:text-foreground'
                )}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <div className="hidden md:block">{desktopCarouselControls}</div>
        </div>

        <div className="overflow-hidden px-4 md:px-0" ref={emblaRef}>
          {/* Slide widths + gaps mirror `CatalogView` product grid so image tiles match archive height */}
          <div className="flex gap-x-4 md:gap-x-6 lg:gap-x-8">
            {carouselProducts.map((p) => (
              <div
                key={p.id}
                className={cn(
                  '@container min-w-0 shrink-0',
                  /* Mobile: exactly 2 product cards per view (one flex gap between them) */
                  'w-[calc((100%-1rem)/2)] md:w-[calc((100%-3rem)/3)]',
                  'lg:w-[calc((100%-6rem)/4)]'
                )}
              >
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </div>

        {/* Mobile: view all + both arrows (tighter top margin) */}
        <div className="mt-3 flex items-center justify-between gap-2 px-[18px] md:hidden">
          <Link
            href={activeTab.viewAllHref}
            className="inline-flex min-h-10 min-w-0 flex-1 items-center text-left text-[11px] font-semibold uppercase tracking-[0.15em] underline underline-offset-4"
          >
            {activeTab.viewAllLabel}
          </Link>
          <div className="flex shrink-0 gap-1" role="group" aria-label="Product carousel controls">
            <button
              type="button"
              onClick={scrollPrev}
              disabled={!canScrollPrev}
              aria-label="Previous products"
              className="flex h-8 w-8 items-center justify-center border border-border/60 bg-background transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35"
            >
              <ChevronLeft size={12} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              disabled={!canScrollNext}
              aria-label="Next products"
              className="flex h-8 w-8 items-center justify-center border border-border/60 bg-background transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35"
            >
              <ChevronRight size={12} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
