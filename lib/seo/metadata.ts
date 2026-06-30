import type { Metadata } from 'next'
import {
  SEO_DEFAULT_DESCRIPTION,
  SEO_DEFAULT_OG_IMAGE_PATH,
  SEO_DEFAULT_TITLE,
  SEO_STORE_NAME,
} from '@/lib/seo/constants'
import { normalizePlainText } from '@/lib/normalize-plain-text'
import { absoluteStorefrontPath, getMetadataBase, toAbsoluteImageUrl } from '@/lib/seo/site-url'

const ROBOTS_INDEX_FOLLOW: Metadata['robots'] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
}

export function buildRootMetadata(opts?: {
  faviconUrl?: string | null
  defaultOgImage?: string
  title?: string
  description?: string
}): Metadata {
  const title = opts?.title?.trim() || SEO_DEFAULT_TITLE
  const description = opts?.description?.trim() || SEO_DEFAULT_DESCRIPTION
  const ogImage = toAbsoluteImageUrl(opts?.defaultOgImage ?? SEO_DEFAULT_OG_IMAGE_PATH)
  return {
    metadataBase: getMetadataBase(),
    title: {
      default: title,
      template: `%s | ${SEO_STORE_NAME}`,
    },
    description,
    robots: ROBOTS_INDEX_FOLLOW,
    openGraph: {
      type: 'website',
      locale: 'sq_AL',
      alternateLocale: ['en_US'],
      siteName: SEO_STORE_NAME,
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: SEO_STORE_NAME }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
    ...(opts?.faviconUrl
      ? {
          icons: {
            icon: opts.faviconUrl,
            shortcut: opts.faviconUrl,
          },
        }
      : {}),
  }
}

export function truncateMetaDescription(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return `${clean.slice(0, max - 1).trim()}…`
}

export function buildProductMetadata(opts: {
  title: string
  description: string
  slug: string
  image?: string
}): Metadata {
  const title = opts.title.trim()
  const description = truncateMetaDescription(opts.description.trim())
  const canonical = absoluteStorefrontPath(`/products/${opts.slug}`)
  const ogImage = toAbsoluteImageUrl(opts.image ?? SEO_DEFAULT_OG_IMAGE_PATH)

  return {
    title,
    description,
    alternates: { canonical },
    robots: ROBOTS_INDEX_FOLLOW,
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  }
}

/** Meta description for PDP: short description, then plain full description, then name + brand. */
export function productMetaDescription(product: {
  name: string
  brand: string
  shortDescription?: string
  description?: string
}): string {
  const short = normalizePlainText(product.shortDescription)
  if (short) return short
  const plain = normalizePlainText(product.description)
  if (plain) return plain
  return `${product.name} by ${product.brand}`
}

export function buildCategoryMetadata(opts: {
  title: string
  description: string
  slug: string
  image?: string | null
  page?: number
}): Metadata {
  const page = opts.page && opts.page > 1 ? opts.page : undefined
  const title = page ? `${opts.title} – Page ${page}` : opts.title
  const description = truncateMetaDescription(opts.description.trim() || opts.title)
  const path = page ? `/category/${opts.slug}?page=${page}` : `/category/${opts.slug}`
  const canonical = absoluteStorefrontPath(path)
  const ogImage = opts.image ? toAbsoluteImageUrl(opts.image) : undefined

  const metadata: Metadata = {
    title,
    description,
    alternates: { canonical },
    robots: ROBOTS_INDEX_FOLLOW,
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      ...(ogImage ? { images: [{ url: ogImage, width: 1200, height: 630, alt: opts.title }] } : {}),
    },
    twitter: {
      card: ogImage ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  }

  if (page && page > 1) {
    metadata.other = {
      ...(page > 2
        ? { prev: absoluteStorefrontPath(`/category/${opts.slug}?page=${page - 1}`) }
        : { prev: absoluteStorefrontPath(`/category/${opts.slug}`) }),
      next: absoluteStorefrontPath(`/category/${opts.slug}?page=${page + 1}`),
    }
  }

  return metadata
}

export function buildBrandMetadata(opts: {
  title: string
  description: string
  slug: string
  image?: string | null
}): Metadata {
  const title = opts.title.trim()
  const description = truncateMetaDescription(opts.description.trim() || title)
  const canonical = absoluteStorefrontPath(`/brand/${opts.slug}`)
  const ogImage = opts.image ? toAbsoluteImageUrl(opts.image) : undefined

  return {
    title,
    description,
    alternates: { canonical },
    robots: ROBOTS_INDEX_FOLLOW,
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      ...(ogImage ? { images: [{ url: ogImage, width: 1200, height: 630, alt: title }] } : {}),
    },
    twitter: {
      card: ogImage ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  }
}
