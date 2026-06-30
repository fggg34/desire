import Image from 'next/image'
import Link from 'next/link'

const categories = [
  { label: 'Perfumes', href: '/category/perfumes', image: '/images/cat-perfumes.jpg', count: '120+ fragrances' },
  { label: 'Skincare', href: '/category/skincare', image: '/images/cat-skincare.jpg', count: '80+ products' },
  { label: 'Body Care', href: '/category/body', image: '/images/cat-body.jpg', count: '45+ products' },
]

export function FeaturedCategories() {
  return (
    <section className="py-20 px-6 md:px-10" aria-label="Featured categories">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-2">Explore</p>
            <h2 className="font-serif text-4xl font-light">Shop by Category</h2>
          </div>
          <Link
            href="/shop"
            className="text-xs tracking-widest uppercase underline underline-offset-4 hover:text-muted-foreground transition-colors hidden md:block"
          >
            View All
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.label}
              href={cat.href}
              className="group relative overflow-hidden aspect-[3/4]"
            >
              <Image
                src={cat.image}
                alt={cat.label}
                fill
                className="object-contain object-center transition-transform duration-700 group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
              <div className="absolute inset-0 bg-foreground/10 group-hover:bg-foreground/20 transition-colors duration-300" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <div className="bg-background/90 backdrop-blur-sm px-4 py-3">
                  <p className="font-serif text-xl font-light">{cat.label}</p>
                  <p className="text-xs text-muted-foreground tracking-wide mt-0.5">{cat.count}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
