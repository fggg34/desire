import { SITE_NAME } from '@/lib/site'

export const SEO_STORE_NAME = SITE_NAME
export const SEO_DEFAULT_TITLE = `${SITE_NAME} — Niche Perfumery & Luxury Skincare`
export const SEO_DEFAULT_DESCRIPTION =
  'Shop niche perfumes, luxury skincare, and premium beauty at Dimo Center in Albania. Authentic brands, expert curation, and fast delivery across Tirana and nationwide.'

/** Default OG image path (under /public or uploads). Overridden when homepage SEO image is set. */
export const SEO_DEFAULT_OG_IMAGE_PATH = '/images/product-1.jpg'

export const SEO_ORGANIZATION = {
  name: SITE_NAME,
  legalName: 'Dimo Center',
  description:
    'Dimo Center is an Albanian niche perfumery and luxury skincare retailer offering authentic fragrances, skincare, and beauty from curated international houses.',
  foundingDate: '2015',
  /** Customer service — update in admin/contact if needed */
  contactEmail: 'info@dimocenter.al',
  contactPhone: '+355',
  addressLocality: 'Tirana',
  addressCountry: 'AL',
} as const

export const SEO_PRICE_CURRENCY = 'ALL'
