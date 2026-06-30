'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/** Category art is 1000×1100. */
const categoryTileFrameClass =
  'relative aspect-[10/11] w-full overflow-hidden bg-[#f7f7f5]'

export type CategoryShowcaseItem = {
  label: string
  href: string
  image: string
  /** Optional alt text override. Defaults to label. */
  alt?: string
  /** Optional CTA text override. Defaults to "Discover". */
  ctaLabel?: string
}

const DEFAULT_ITEMS: CategoryShowcaseItem[] = [
  {
    label: 'For Her',
    href: '/category/for-her',
    image:
      'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1600&q=88',
  },
  {
    label: 'For Him',
    href: '/category/for-him',
    image:
      'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1600&q=88',
  },
  {
    label: 'Little Luxuries',
    href: '/category/little-luxuries',
    image:
      'https://images.unsplash.com/photo-1585399000684-d2f72660f092?auto=format&fit=crop&w=1600&q=88',
  },
  {
    label: 'Body Line',
    href: '/category/body-line',
    image:
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1600&q=88',
  },
]

function CategoryShowcaseDesktopImage({
  item,
}: {
  item: CategoryShowcaseItem
}) {
  return (
    <div className={categoryTileFrameClass}>
      <Image
        src={item.image}
        alt={item.alt ?? item.label}
        fill
        sizes="(min-width: 768px) 26vw, 100vw"
        quality={88}
        className="object-cover object-center transition-[filter] duration-500 ease-out group-hover:brightness-[1.12]"
      />
    </div>
  )
}

export function CategoryShowcase({
  items = DEFAULT_ITEMS,
}: {
  items?: CategoryShowcaseItem[]
}) {
  if (items.length === 0) return null

  const mobileRailRef = useRef<HTMLDivElement | null>(null)

  const scrollMobile = (dir: 'prev' | 'next') => {
    const rail = mobileRailRef.current
    if (!rail) return
    const amount = Math.round(rail.clientWidth * 0.85)
    rail.scrollBy({
      left: dir === 'next' ? amount : -amount,
      behavior: 'smooth',
    })
  }

  return (
    <section aria-label="Shop by category" className="w-full py-10 pl-4 pr-0 md:px-10 md:py-14 lg:px-14 lg:py-16">
      <div
        ref={mobileRailRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-visible pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:hidden"
      >
        {items.map((item, idx) => (
          <Link
            key={`${item.label}-${idx}`}
            href={item.href}
            className="group block w-[calc((100%-0.9rem)/1.3)] shrink-0 snap-start focus:outline-none"
            aria-label={`Discover ${item.label}`}
          >
            <div className={categoryTileFrameClass}>
              <Image
                src={item.image}
                alt={item.alt ?? item.label}
                fill
                sizes="(max-width: 767px) 80vw, 100vw"
                quality={88}
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            </div>

            <div className="flex items-center justify-between px-1 pt-4 md:pt-5">
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-black md:text-[12px] md:tracking-[0.22em]">
                {item.label}
              </span>
              <span className="relative inline-flex min-h-[20px] items-center text-[10px] font-semibold uppercase tracking-[0.22em] text-black after:absolute after:-bottom-[1px] after:left-0 after:right-0 after:h-px after:bg-black after:content-[''] md:after:-bottom-1.5 md:text-[11px] md:tracking-[0.28em]">
                {item.ctaLabel ?? 'Discover'}
              </span>
            </div>
          </Link>
        ))}
        {/* Scroll padding after last card so the final slide can sit 18px from the screen edge */}
        <div aria-hidden className="w-[5px] shrink-0" />
      </div>
      <div
        className="mt-4 flex items-center justify-center gap-2 pr-[18px] md:hidden"
        aria-label="Category slider controls"
      >
        <button
          type="button"
          onClick={() => scrollMobile('prev')}
          aria-label="Previous categories"
          className="flex h-9 w-9 items-center justify-center border border-border/60 bg-background text-foreground transition-colors hover:bg-muted"
        >
          <ChevronLeft size={13} strokeWidth={1.6} />
        </button>
        <button
          type="button"
          onClick={() => scrollMobile('next')}
          aria-label="Next categories"
          className="flex h-9 w-9 items-center justify-center border border-border/60 bg-background text-foreground transition-colors hover:bg-muted"
        >
          <ChevronRight size={13} strokeWidth={1.6} />
        </button>
      </div>
      <div className="hidden md:grid md:grid-cols-4 md:gap-x-6 md:gap-y-10">
        {items.map((item, idx) => (
          <Link
            key={`${item.label}-${idx}`}
            href={item.href}
            className="group block focus:outline-none"
            aria-label={`Discover ${item.label}`}
          >
            <CategoryShowcaseDesktopImage item={item} />

            <div className="flex items-center justify-between px-1 pt-4 md:pt-5">
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-black md:text-[12px] md:tracking-[0.22em]">
                {item.label}
              </span>
              <span className="relative inline-flex min-h-[20px] items-center text-[10px] font-semibold uppercase tracking-[0.22em] text-black after:absolute after:-bottom-[1px] after:left-0 after:right-0 after:h-px after:bg-black after:content-[''] md:after:-bottom-1.5 md:text-[11px] md:tracking-[0.28em]">
                {item.ctaLabel ?? 'Discover'}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
