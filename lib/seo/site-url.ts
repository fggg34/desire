import { headers } from 'next/headers'
import { absoluteUrl, publicSiteBaseUrl } from '@/lib/storefront-url'

/** Canonical storefront origin for metadataBase, sitemaps, and JSON-LD. */
export function getStorefrontOrigin(): string {
  return publicSiteBaseUrl() || 'https://dimocenter.al'
}

export function getMetadataBase(): URL {
  const origin = getStorefrontOrigin()
  try {
    return new URL(origin.endsWith('/') ? origin : `${origin}/`)
  } catch {
    return new URL('https://dimocenter.al/')
  }
}

/** Build absolute URL from a path (sync; uses env / Vercel, not request headers). */
export function absoluteStorefrontPath(path: string): string {
  const base = getStorefrontOrigin()
  return absoluteUrl(base, path)
}

/** Request-aware absolute URL (OG canonical in edge cases without env). */
export async function resolveAbsoluteStorefrontPath(path: string): Promise<string> {
  const explicit = publicSiteBaseUrl()
  if (explicit) return absoluteUrl(explicit, path)
  const p = path.startsWith('/') ? path : `/${path}`
  const h = await headers()
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? '').split(',')[0]?.trim()
  const proto = (h.get('x-forwarded-proto') ?? 'https').split(',')[0]?.trim() ?? 'https'
  if (host) return `${proto}://${host}${p}`
  return absoluteStorefrontPath(path)
}

export function toAbsoluteImageUrl(image: string): string {
  const trimmed = image.trim()
  if (!trimmed) return absoluteStorefrontPath('/images/product-1.jpg')
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return absoluteStorefrontPath(trimmed.startsWith('/') ? trimmed : `/${trimmed}`)
}
