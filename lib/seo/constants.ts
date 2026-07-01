import { SITE_NAME } from '@/lib/site'

export const SEO_STORE_NAME = SITE_NAME
export const SEO_DEFAULT_TITLE = `${SITE_NAME} — Fashion & Lifestyle`
export const SEO_DEFAULT_DESCRIPTION =
  'Shop curated fashion and lifestyle at Desire. Discover new collections, exclusive offers, and fast delivery.'

/** Default OG image path (under /public or uploads). Overridden when homepage SEO image is set. */
export const SEO_DEFAULT_OG_IMAGE_PATH = '/images/product-1.jpg'

export const SEO_ORGANIZATION = {
  name: SITE_NAME,
  legalName: SITE_NAME,
  description:
    'Desire is a fashion and lifestyle retailer offering curated collections and a premium shopping experience.',
  foundingDate: '2015',
  /** Customer service — update in admin/contact if needed */
  contactEmail: 'info@desire.al',
  contactPhone: '+355',
  addressLocality: 'Tirana',
  addressCountry: 'AL',
} as const

export const SEO_PRICE_CURRENCY = 'ALL'
