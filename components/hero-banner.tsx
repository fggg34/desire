'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import useEmblaCarousel from 'embla-carousel-react'
import Autoplay from 'embla-carousel-autoplay'
import { cn } from '@/lib/utils'
import type { HeroSlide } from '@/lib/hero-slides'

export type { HeroSlide }

const AUTOPLAY_DELAY_MS = 6000

/** Mobile hero art is 2688×2563 — `aspect-[2688/2563]` below must stay in sync. */
const defaultSlides: HeroSlide[] = [
  {
    image: '/images/hero.jpg',
    alt: 'Luxury fragrance editorial',
    title: 'A Glowing Aura',
    subtitle: 'Discover Athénaïs',
    href: '/shop',
  },
  {
    image: '/images/hero-2.jpg',
    alt: 'Spring collection',
    title: 'New Horizons',
    subtitle: 'Spring 2026 Collection',
    href: '/shop?sort=newest',
  },
]

function imageUnoptimized(src: string) {
  return src.startsWith('http') || src.startsWith('/uploads')
}

/** Below md: mobileVideo, else mobileImage (overrides desktop video), else desktop media. */
function HeroSlideMedia({
  slide,
  variant,
  imagePriority,
}: {
  slide: HeroSlide
  variant: 'mobile' | 'desktop'
  imagePriority: boolean
}) {
  const deskVid = slide.videoUrl?.trim() ?? ''
  const deskImg = slide.image?.trim() ?? ''
  const mobVid = slide.mobileVideoUrl?.trim() ?? ''
  const mobImg = slide.mobileImage?.trim() ?? ''

  let video = ''
  let poster = ''
  let imageSrc = ''

  if (variant === 'mobile') {
    if (mobVid) {
      video = mobVid
      poster = mobImg || deskImg
    } else if (mobImg) {
      imageSrc = mobImg
    } else if (deskVid) {
      video = deskVid
      poster = deskImg
    } else {
      imageSrc = deskImg
    }
  } else {
    if (deskVid) {
      video = deskVid
      poster = deskImg
    } else {
      imageSrc = deskImg
    }
  }

  const mediaCls = 'absolute inset-0 h-full w-full object-cover object-center'

  if (video) {
    return (
      <>
        <video
          key={`${variant}-${video}`}
          className={mediaCls}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={poster || undefined}
          aria-hidden
        >
          <source src={video} />
        </video>
        <span className="sr-only">{slide.alt || slide.title || 'Hero slide'}</span>
      </>
    )
  }

  if (imageSrc) {
    return (
      <Image
        src={imageSrc}
        alt={slide.alt}
        fill
        priority={imagePriority}
        className="object-cover object-center"
        sizes="100vw"
        unoptimized={imageUnoptimized(imageSrc)}
      />
    )
  }

  return null
}

interface HeroBannerProps {
  slides?: HeroSlide[]
}

export function HeroBanner({ slides = defaultSlides }: HeroBannerProps) {
  const visibleSlides = slides.length > 0 ? slides : defaultSlides
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [
    Autoplay({ delay: AUTOPLAY_DELAY_MS, stopOnInteraction: false }),
  ])
  const [activeIndex, setActiveIndex] = useState(0)
  const [tick, setTick] = useState(0)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setActiveIndex(emblaApi.selectedScrollSnap())
    setTick((t) => t + 1)
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on('select', onSelect)
    return () => {
      emblaApi.off('select', onSelect)
    }
  }, [emblaApi, onSelect])

  const scrollTo = useCallback(
    (i: number) => {
      emblaApi?.scrollTo(i)
      const autoplay = emblaApi?.plugins()?.autoplay as
        | { reset?: () => void }
        | undefined
      autoplay?.reset?.()
      setTick((t) => t + 1)
    },
    [emblaApi],
  )

  return (
    <section className="relative w-full" aria-label="Hero">
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {visibleSlides.map((slide, i) => (
            <div key={i} className="min-w-0 shrink-0 grow-0 basis-full">
              <Link
                href={slide.href}
                className={cn(
                  'relative block w-full cursor-pointer',
                  // Matches mobile slide art 2688×2563 (width × height)
                  'aspect-[2688/2563]',
                  'md:aspect-[1920/750] md:max-h-[750px] md:min-h-0',
                )}
              >
                <div className="absolute inset-0">
                  <div className="absolute inset-0 md:hidden">
                    <HeroSlideMedia
                      slide={slide}
                      variant="mobile"
                      imagePriority={i === 0}
                    />
                  </div>
                  <div className="absolute inset-0 hidden md:block">
                    <HeroSlideMedia
                      slide={slide}
                      variant="desktop"
                      imagePriority={i === 0}
                    />
                  </div>
                </div>

                {(slide.title || slide.subtitle) && (
                  <div className="absolute inset-0 flex flex-col items-start justify-start p-4 sm:p-6 md:p-14 lg:p-20">
                    {slide.title && (
                      <h2 className="font-serif text-2xl font-medium uppercase leading-[1.1] tracking-tight text-foreground sm:text-3xl md:text-5xl lg:text-[3.5rem]">
                        {slide.title}
                      </h2>
                    )}
                    {slide.subtitle && (
                      <p className="mt-2 font-sans text-[10px] uppercase tracking-[0.2em] text-foreground/70 sm:text-xs md:mt-4 md:tracking-[0.25em]">
                        {slide.subtitle}
                      </p>
                    )}
                  </div>
                )}
              </Link>
            </div>
          ))}
        </div>
      </div>

      {visibleSlides.length > 1 && (
        <div
          className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2 md:bottom-6 md:gap-3"
          role="tablist"
          aria-label="Hero slides"
        >
          {visibleSlides.map((_, i) => {
            const isActive = i === activeIndex
            return (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => scrollTo(i)}
                className="group relative h-11 w-12 px-0 py-1.5 md:w-14 focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span
                  className={cn(
                    'block h-[2px] w-full rounded-full transition-colors duration-300',
                    isActive
                      ? 'bg-white/20'
                      : 'bg-white/20 group-hover:bg-white/35',
                  )}
                  aria-hidden
                />
                {isActive && (
                  <span
                    key={`fill-${i}-${tick}`}
                    aria-hidden
                    className="pointer-events-none absolute left-0 top-1/2 block h-[2px] w-full origin-left -translate-y-1/2 rounded-full bg-white"
                    style={{
                      animation: `hero-progress ${AUTOPLAY_DELAY_MS}ms linear forwards`,
                    }}
                  />
                )}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
