'use client'

import useEmblaCarousel from 'embla-carousel-react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import type { Product } from '@/lib/data'
import { ProductCard } from './product-card'

type ProductCarouselProps = {
  title: string
  subtitle?: string
  products: Product[]
  viewAllHref?: string
}

export function ProductCarousel({ title, subtitle, products, viewAllHref }: ProductCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    slidesToScroll: 1,
    containScroll: 'trimSnaps',
  })

  return (
    <section className="py-16 px-6 md:px-10" aria-label={title}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-end justify-between mb-10">
          <div>
            {subtitle && (
              <p className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-2">{subtitle}</p>
            )}
            <h2 className="font-serif text-4xl font-light">{title}</h2>
          </div>
          <div className="flex items-center gap-4">
            {viewAllHref && (
              <Link
                href={viewAllHref}
                className="text-xs tracking-widest uppercase underline underline-offset-4 hover:text-muted-foreground transition-colors hidden md:block"
              >
                View All
              </Link>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => emblaApi?.scrollPrev()}
                aria-label="Previous products"
                className="w-9 h-9 border border-border flex items-center justify-center hover:bg-muted transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => emblaApi?.scrollNext()}
                aria-label="Next products"
                className="w-9 h-9 border border-border flex items-center justify-center hover:bg-muted transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Carousel */}
        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex gap-4 md:gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex-none w-[calc(50%-8px)] md:w-[calc(25%-18px)]"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
