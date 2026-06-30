'use client'

import { useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type SliderItem = {
  imageSrc: string
  imageAlt: string
  category: string
  description: string
  ctaLabel: string
  ctaHref: string
}

export function AboutMetiersSlider({ items }: { items: SliderItem[] }) {
  const railRef = useRef<HTMLDivElement | null>(null)

  function slide(direction: 'left' | 'right') {
    const rail = railRef.current
    if (!rail) return
    const firstCard = rail.querySelector<HTMLElement>('[data-slider-card]')
    const delta = (firstCard?.offsetWidth ?? 320) + 24
    rail.scrollBy({ left: direction === 'left' ? -delta : delta, behavior: 'smooth' })
  }

  return (
    <div className="relative mt-10">
      <button
        type="button"
        onClick={() => slide('left')}
        aria-label="Previous category"
        className="hidden md:flex absolute left-0 top-[38%] -translate-y-1/2 z-10 h-10 w-10 items-center justify-center text-[#1a1a1a]/40 transition-colors hover:text-[#1a1a1a]"
      >
        <ChevronLeft size={22} />
      </button>

      <div
        ref={railRef}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:px-12"
      >
        {items.map((item) => (
          <article
            key={`${item.category}-${item.ctaLabel}`}
            data-slider-card
            className="w-[86%] shrink-0 snap-start sm:w-[56%] lg:w-[32%]"
          >
            <div className="relative aspect-[5/5.1] w-full overflow-hidden bg-[#f5f5f5]">
              <Image
                src={item.imageSrc}
                alt={item.imageAlt}
                fill
                className="object-cover object-center"
                sizes="(min-width: 1024px) 32vw, (min-width: 640px) 56vw, 86vw"
              />
            </div>

            <div className="px-3 pb-2 pt-5 text-center">
              <h3 className="font-sans text-[19px] font-semibold uppercase tracking-[0.13em] text-[#1a1a1a]">
                {item.category}
              </h3>
              <p className="mx-auto mt-3 max-w-xs text-[14px] leading-[1.65] text-[#1a1a1a]/80">
                {item.description}
              </p>
              <Link
                href={item.ctaHref}
                className="mt-4 inline-block text-[12px] font-semibold text-[#1a1a1a] underline decoration-[#1a1a1a] underline-offset-[8px] transition-opacity hover:opacity-60"
              >
                {item.ctaLabel}
              </Link>
            </div>
          </article>
        ))}
      </div>

      <button
        type="button"
        onClick={() => slide('right')}
        aria-label="Next category"
        className="hidden md:flex absolute right-0 top-[38%] -translate-y-1/2 z-10 h-10 w-10 items-center justify-center text-[#1a1a1a]/40 transition-colors hover:text-[#1a1a1a]"
      >
        <ChevronRight size={22} />
      </button>
    </div>
  )
}

