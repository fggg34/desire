'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import useEmblaCarousel from 'embla-carousel-react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Product } from '@/lib/data'
import { ProductCard } from '@/components/product-card'

type UniqueScentsSectionProps = {
  products: Product[]
  title?: string
  description?: string
  shopAllHref?: string
  ctaLabel?: string
  mediaType?: 'image' | 'video'
  image?: string
  imageAlt?: string
  videoUrl?: string
  reverseLayout?: boolean
}

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1200&q=80'

export function UniqueScentsSection({
  products,
  title = 'Unique Scents',
  description = 'Rooted in heritage yet unmistakably modern, each fragrance takes center stage to tell its own story and reveal its distinct character.',
  shopAllHref = '/shop',
  ctaLabel = 'Shop Now',
  mediaType = 'image',
  image = DEFAULT_IMAGE,
  imageAlt = 'Signature fragrance collection',
  videoUrl = '',
  reverseLayout = false,
}: UniqueScentsSectionProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    slidesToScroll: 1,
    containScroll: 'trimSnaps',
  })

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

  if (products.length === 0) return null

  const hasArrows = products.length > 2
  const hasVideo = mediaType === 'video' && videoUrl.trim() !== ''
  const poster = image.trim() || undefined

  return (
    <section
      aria-label={title}
      className="px-4 py-10 md:px-10 md:py-12 lg:px-14"
    >
      <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 items-stretch gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
        {/* Left/Right: image column (reversible on desktop) */}
        <div
          className={`relative aspect-[4/3] md:aspect-auto md:h-full w-full overflow-hidden bg-[#1f2b25] ${
            reverseLayout ? 'md:order-2' : ''
          }`}
        >
          {hasVideo ? (
            <>
              <video
                className="absolute inset-0 h-full w-full object-cover object-center"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                poster={poster}
                aria-hidden
              >
                <source src={videoUrl.trim()} />
              </video>
              <span className="sr-only">{imageAlt || title}</span>
            </>
          ) : (
            <Image
              src={image}
              alt={imageAlt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-center"
              priority={false}
              unoptimized={image.startsWith('http') || image.startsWith('/uploads')}
            />
          )}
        </div>

        {/* Left/Right: content + product slider column (reversible on desktop) */}
          <div className={`flex flex-col ${reverseLayout ? 'md:order-1' : ''}`}>
          <div className="mb-6 text-center md:mb-8">
            <h2 className="font-serif text-lg font-light uppercase tracking-[0.1em] text-black sm:text-xl md:text-2xl lg:text-[26px] lg:tracking-[0.14em]">
              {title}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[13px] leading-relaxed text-black/70 md:mt-4 md:text-sm">
              {description}
            </p>
            <Link
              href={shopAllHref}
              className="relative mt-5 inline-flex min-h-[20px] items-center text-[11px] font-semibold uppercase tracking-[0.22em] text-black after:absolute after:-bottom-1 after:left-0 after:right-0 after:h-px after:bg-black after:content-[''] md:tracking-[0.28em]"
            >
              {ctaLabel}
            </Link>
          </div>

          <div className="relative mx-auto w-full">
            {hasArrows && (
              <>
                <button
                  type="button"
                  onClick={scrollPrev}
                  aria-label="Previous products"
                  disabled={!canPrev}
                  className="absolute -left-2 top-[32%] z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-black/15 bg-white/95 text-black backdrop-blur-sm transition-all duration-200 hover:-translate-y-[52%] hover:border-black/25 hover:bg-[#490004] hover:text-white hover:shadow-[0_8px_20px_-12px_rgba(0,0,0,0.45)] disabled:pointer-events-none disabled:opacity-35 md:-left-7 md:h-10 md:w-10"
                >
                  <ChevronLeft size={14} strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={scrollNext}
                  aria-label="Next products"
                  disabled={!canNext}
                  className="absolute -right-2 top-[32%] z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-black/15 bg-white/95 text-black backdrop-blur-sm transition-all duration-200 hover:-translate-y-[52%] hover:border-black/25 hover:bg-[#490004] hover:text-white hover:shadow-[0_8px_20px_-12px_rgba(0,0,0,0.45)] disabled:pointer-events-none disabled:opacity-35 md:-right-7 md:h-10 md:w-10"
                >
                  <ChevronRight size={14} strokeWidth={1.6} />
                </button>
              </>
            )}

            <div className="overflow-hidden -mx-1 px-1 py-1" ref={emblaRef}>
              <div className="flex snap-x snap-mandatory gap-3 md:gap-5">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="min-w-0 w-[calc(50%-6px)] shrink-0 snap-start md:w-[calc(50%-10px)]"
                  >
                    <ProductCard
                      product={p}
                      imageMaxHeightClass="md:!aspect-auto md:h-[280px] md:max-h-[280px]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
