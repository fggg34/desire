import type { GiftCardPdpContent } from './gift-card-pdp'

export type ProductVariant = {
  id: string
  label: string
  /** Final unit price after product-level % promotion (if any). */
  price: number
  /** Original unit price before product % off (for strikethrough). */
  compareAtPrice?: number
  /** When false, the storefront disables this option and blocks add-to-cart. */
  inStock: boolean
}

export type Product = {
  id: string
  slug: string
  brand: string
  /** Canonical brand URL slug from the database (`/brand/[slug]`). */
  brandSlug?: string
  /** Prisma Brand id when the product is linked to a brand (used for coupon rules). */
  brandId?: string
  name: string
  shortDescription: string
  description: string
  howToUse: string
  /** Fragrance pyramid — optional; shown when at least one note is set */
  topNotes?: string
  middleNotes?: string
  baseNotes?: string
  /** When true, PDP shows ingredients instead of fragrance notes */
  showIngredients?: boolean
  ingredients?: string
  priceRange: string
  /** Strikethrough range when product % promo is active */
  comparePriceRange?: string
  /** Raw product-level promo % from DB (0 = none). */
  discountPercentage?: number
  variants: ProductVariant[]
  images: string[]
  category: string
  /** Map of attribute slug/name -> list of term values (for dynamic filters). */
  productAttrs?: Record<string, string[]>
  tags: string[]
  isNew?: boolean
  isBestseller?: boolean
  /** When true, PDP shows digital gift UI and hides shipping reassurance */
  isGiftCard?: boolean
  /** Gift card hero + ritual copy (from admin when isGiftCard); merged with defaults in catalog */
  giftCardPdp?: GiftCardPdpContent
}

export const products: Product[] = [
  {
    id: '1',
    slug: 'noir-absolu',
    brand: 'Maison Soleil',
    name: 'Noir Absolu',
    shortDescription: 'A smoky, resinous oriental built around Cambodian oud and dark benzoin with a luminous iris heart.',
    description: 'Noir Absolu is an ode to the night — deep, resinous, and infinitely complex. Cambodian oud intertwines with benzoin and labdanum in a composition that evolves beautifully on skin over hours.',
    howToUse: 'Apply to pulse points — wrists, neck, and behind the ears. For longer wear, layer over an unscented moisturiser.',
    topNotes: 'Oud, Benzoin, Iris',
    priceRange: '18 – 245 Lek',
    variants: [
      { id: 'v1-2ml', label: '2ml Sample', price: 18, inStock: true },
      { id: 'v1-50ml', label: '50ml', price: 145, inStock: true },
      { id: 'v1-100ml', label: '100ml', price: 245, inStock: false },
    ],
    images: ['/images/product-1.jpg', '/images/product-2.jpg', '/images/product-4.jpg'],
    category: 'perfumes',
    tags: ['woody', 'oud', 'oriental'],
    isNew: true,
    isBestseller: false,
  },
  {
    id: '2',
    slug: 'eau-de-lumiere',
    brand: 'Atelier Blanc',
    name: 'Eau de Lumière',
    shortDescription: 'A radiant citrus-floral built on Calabrian bergamot, white peony, and a warm musk drydown.',
    description: 'Eau de Lumière opens like morning light — effervescent bergamot and neroli give way to a soft white peony heart before settling into clean musks and a whisper of cedarwood.',
    howToUse: 'Spray generously on skin and hair. Reapply throughout the day for a lasting luminous trail.',
    topNotes: 'Bergamot, Neroli, Peony',
    priceRange: '12 – 195 Lek',
    variants: [
      { id: 'v2-2ml', label: '2ml Sample', price: 12, inStock: true },
      { id: 'v2-50ml', label: '50ml', price: 115, inStock: true },
      { id: 'v2-100ml', label: '100ml', price: 195, inStock: true },
    ],
    images: ['/images/product-3.jpg', '/images/product-1.jpg', '/images/product-2.jpg'],
    category: 'perfumes',
    tags: ['citrus', 'floral', 'fresh'],
    isNew: false,
    isBestseller: true,
  },
  {
    id: '3',
    slug: 'velvet-oud',
    brand: 'Hûsn',
    name: 'Velvet Oud',
    shortDescription: 'Rich Hindi oud swathed in Turkish rose absolute and creamy sandalwood — a timeless luxury.',
    description: 'Velvet Oud is a classic of niche perfumery. Hindi oud at the core is softened by Bulgarian rose and Mysore sandalwood in a composition of extraordinary depth and sillage.',
    howToUse: 'Best applied to warm skin. A single spray on the chest or wrist will project beautifully for 10–12 hours.',
    topNotes: 'Rose, Oud, Sandalwood',
    priceRange: '22 – 310 Lek',
    variants: [
      { id: 'v3-2ml', label: '2ml Sample', price: 22, inStock: true },
      { id: 'v3-50ml', label: '50ml', price: 185, inStock: false },
      { id: 'v3-100ml', label: '100ml', price: 310, inStock: true },
    ],
    images: ['/images/product-2.jpg', '/images/product-4.jpg', '/images/product-3.jpg'],
    category: 'perfumes',
    tags: ['woody', 'oud', 'floral', 'oriental'],
    isNew: false,
    isBestseller: true,
  },
  {
    id: '4',
    slug: 'forêt-blanche',
    brand: 'Sylvaine Delacour',
    name: 'Forêt Blanche',
    shortDescription: 'A misty forest walk in a bottle — fir balsam, cool birch, and pale musks over a vetiver base.',
    description: 'Forêt Blanche evokes early morning in a Nordic forest. Fir balsam and birch leaf accord create an unmistakably green freshness, grounded by grey vetiver and cool white musks.',
    howToUse: 'Spray onto clothes and skin. Works especially well in cooler weather.',
    topNotes: 'Fir Balsam, Birch, Vetiver',
    priceRange: '15 – 220 Lek',
    variants: [
      { id: 'v4-2ml', label: '2ml Sample', price: 15, inStock: true },
      { id: 'v4-50ml', label: '50ml', price: 130, inStock: true },
      { id: 'v4-100ml', label: '100ml', price: 220, inStock: true },
    ],
    images: ['/images/product-4.jpg', '/images/product-3.jpg', '/images/product-1.jpg'],
    category: 'perfumes',
    tags: ['woody', 'green', 'fresh'],
    isNew: true,
    isBestseller: false,
  },
  {
    id: '5',
    slug: 'lumiere-serum',
    brand: 'La Mer Blanc',
    name: 'Radiance Serum',
    shortDescription: 'A concentrated vitamin-C serum that visibly brightens and evens skin tone within 4 weeks.',
    description: 'This lightweight serum delivers stabilised 15% L-ascorbic acid alongside hyaluronic acid and niacinamide for a visibly brighter, more even complexion.',
    howToUse: 'Apply 3–4 drops to cleansed face each morning before moisturiser and SPF.',
    topNotes: 'Vitamin C, Hyaluronic, Niacinamide',
    priceRange: '65 – 120 Lek',
    variants: [
      { id: 'v5-30ml', label: '30ml', price: 65, inStock: true },
      { id: 'v5-50ml', label: '50ml', price: 95, inStock: true },
      { id: 'v5-75ml', label: '75ml', price: 120, inStock: true },
    ],
    images: ['/images/product-5.jpg', '/images/product-6.jpg'],
    category: 'skincare',
    tags: ['face', 'serum', 'brightening'],
    isNew: false,
    isBestseller: true,
  },
  {
    id: '6',
    slug: 'peau-douce-cream',
    brand: 'Céleste',
    name: 'Peau Douce Cream',
    shortDescription: 'A rich peptide moisturiser with bakuchiol and ceramides that plumps and firms skin overnight.',
    description: 'Peau Douce is a luxurious night cream that works while you sleep. Bakuchiol, a natural retinol alternative, combines with ceramides and tripeptide complex for visible results.',
    howToUse: 'Apply to clean face and neck every evening. Can be layered over serum.',
    topNotes: 'Bakuchiol, Ceramides, Peptides',
    priceRange: '55 – 95 Lek',
    variants: [
      { id: 'v6-30ml', label: '30ml', price: 55, inStock: true },
      { id: 'v6-50ml', label: '50ml', price: 75, inStock: true },
      { id: 'v6-100ml', label: '100ml', price: 95, inStock: true },
    ],
    images: ['/images/product-6.jpg', '/images/product-5.jpg'],
    category: 'skincare',
    tags: ['face', 'moisturiser', 'anti-aging'],
    isNew: true,
    isBestseller: false,
  },
]

export const newArrivals = products.filter((p) => p.isNew)
export const bestsellers = products.filter((p) => p.isBestseller)

export const brands = [
  'Maison Soleil',
  'Atelier Blanc',
  'Hûsn',
  'Sylvaine Delacour',
  'La Mer Blanc',
  'Céleste',
  'Fueguia 1833',
  'Stora Skuggan',
  'Orto Parisi',
  'Nishane',
]
