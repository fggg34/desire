import { brands as fallbackBrands } from '@/lib/data'

type BrandTickerProps = {
  brands?: string[]
}

export function BrandTicker({ brands: brandsProp }: BrandTickerProps) {
  const source = brandsProp && brandsProp.length > 0 ? brandsProp : fallbackBrands
  const allBrands = [...source, ...source]

  return (
    <section className="py-12 border-y border-border overflow-hidden" aria-label="Featured brands">
      <div className="mb-6 text-center">
        <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground">As Seen In Our Shelves</p>
      </div>
      <div className="relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />

        <div className="flex ticker-track whitespace-nowrap" aria-hidden="true">
          {allBrands.map((brand, i) => (
            <span
              key={`${brand}-${i}`}
              className="inline-flex items-center px-10 font-serif text-xl font-light text-muted-foreground hover:text-foreground transition-colors cursor-default"
            >
              {brand}
              <span className="ml-10 text-beige-dark font-sans text-xs">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
