'use client'

import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ProductCard } from '@/components/product-card'
import type { Product } from '@/lib/data'

type RelatedProductsProps = {
  products: Product[]
  title?: string
  eyebrow?: string
}

const DEFAULT_RELATED_TITLE = 'You may also like'

/** Matches "You may also …" / "YOU MAY ALSO …" for editorial three-part heading. */
function splitYouMayAlsoTitle(raw: string): { left: string; mid: string; right: string } | null {
  const m = raw.trim().match(/^(you)\s+(may\s+also)\s+(.+)$/i)
  if (!m) return null
  return {
    left: m[1].toUpperCase(),
    mid: m[2].toUpperCase(),
    right: m[3].toUpperCase(),
  }
}

export function RelatedProducts({ products, title }: RelatedProductsProps) {
  const effectiveTitle = title?.trim() || DEFAULT_RELATED_TITLE
  const mobileRailRef = useRef<HTMLDivElement | null>(null)

  const scrollMobile = (dir: 'prev' | 'next') => {
    const rail = mobileRailRef.current
    if (!rail) return
    const step = Math.round(rail.clientWidth * 0.52)
    rail.scrollBy({
      left: dir === 'next' ? step : -step,
      behavior: 'smooth',
    })
  }

  if (!products.length) return null

  const tri = splitYouMayAlsoTitle(effectiveTitle)
  const items = products.slice(0, 4)
  const showMobileArrows = items.length > 1

  return (
    <section
      aria-label="Related products"
      className="border-t border-foreground/10 bg-background"
    >
      <div className="mx-auto max-w-[1440px] px-[15px] py-14 md:px-10 md:py-20 lg:px-14">
        <div className="mb-10 flex flex-col items-center text-center md:mb-14">
          {tri ? (
            <h2 className="mx-auto mt-3 grid w-full max-w-4xl grid-cols-[1fr_auto_1fr] items-center gap-x-2 px-2 md:gap-x-4 lg:max-w-5xl lg:gap-x-6">
              <span className="justify-self-end font-serif text-[clamp(2.25rem,6.5vw,3.75rem)] font-light uppercase leading-[0.95] tracking-[0.02em] text-foreground">
                {tri.left}
              </span>
              <span className="justify-self-center px-1 font-sans text-[20px] font-medium uppercase leading-tight tracking-[0.18em] text-foreground">
                {tri.mid}
              </span>
              <span className="justify-self-start font-serif text-[clamp(2.25rem,6.5vw,3.75rem)] font-light uppercase leading-[0.95] tracking-[0.02em] text-foreground">
                {tri.right}
              </span>
            </h2>
          ) : (
            <h2 className="mt-3 font-serif text-2xl font-light uppercase tracking-[0.14em] text-foreground md:text-[28px]">
              {effectiveTitle}
            </h2>
          )}
        </div>

        {/* Mobile: 2 cards per view + gap; inset follows section padding (no negative margin) */}
        <div className="md:hidden overflow-hidden">
          <div
            ref={mobileRailRef}
            className="flex snap-x snap-mandatory gap-x-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {items.map((p) => (
              <div
                key={p.id}
                className="w-[calc((100%-1rem)/2)] min-w-0 shrink-0 snap-start @container"
              >
                <ProductCard product={p} />
              </div>
            ))}
          </div>
          {showMobileArrows && (
            <div className="mt-4 flex items-center justify-center gap-2" aria-label="Related products slider controls">
              <button
                type="button"
                onClick={() => scrollMobile('prev')}
                aria-label="Previous related products"
                className="flex h-9 w-9 items-center justify-center border border-border/60 bg-background text-foreground transition-colors hover:bg-muted"
              >
                <ChevronLeft size={13} strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={() => scrollMobile('next')}
                aria-label="Next related products"
                className="flex h-9 w-9 items-center justify-center border border-border/60 bg-background text-foreground transition-colors hover:bg-muted"
              >
                <ChevronRight size={13} strokeWidth={1.6} />
              </button>
            </div>
          )}
        </div>

        <div className="hidden md:grid md:grid-cols-4 md:gap-x-6 md:gap-y-12">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  )
}
