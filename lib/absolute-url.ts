import { headers } from 'next/headers'

/**
 * Absolute URL for share links and OG-style references.
 * Prefers NEXT_PUBLIC_SITE_URL, then Vercel URL, then the incoming request Host.
 */
export async function resolveStorefrontAbsoluteUrl(path: string): Promise<string> {
  const p = path.startsWith('/') ? path : `/${path}`
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '')
  if (explicit) return `${explicit}${p}`
  const vercel = process.env.VERCEL_URL?.trim()
  if (vercel) return `https://${vercel.replace(/\/+$/, '')}${p}`
  const h = await headers()
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? '').split(',')[0]?.trim()
  const proto = (h.get('x-forwarded-proto') ?? 'https').split(',')[0]?.trim() ?? 'https'
  if (host) return `${proto}://${host}${p}`
  return p
}
