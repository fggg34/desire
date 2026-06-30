/**
 * Edge-safe storefront URL helpers (no Node fs/path).
 * Used by SEO, metadata, emails, and OG routes.
 */

export function normalizeStorefrontOrigin(raw: string): string {
  let s = raw.trim().replace(/\/+$/, '')
  if (!s) return ''
  if (!/^https?:\/\//i.test(s)) {
    s = `https://${s.replace(/^\/+/, '')}`
  }
  try {
    return new URL(s).origin
  } catch {
    return ''
  }
}

export function publicSiteBaseUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.SITE_URL,
    process.env.APP_URL,
    process.env.SMTP_PUBLIC_SITE_URL,
  ]
  for (const c of candidates) {
    const n = normalizeStorefrontOrigin(c ?? '')
    if (n) return n
  }
  const vercel = process.env.VERCEL_URL?.trim()
  if (vercel) {
    return normalizeStorefrontOrigin(`https://${vercel.replace(/\/+$/, '')}`)
  }
  return ''
}

export function absoluteUrl(siteBase: string, pathOrUrl: string): string {
  const p = pathOrUrl.trim()
  if (!p) return ''
  if (/^https?:\/\//i.test(p)) return p
  const base = siteBase.replace(/\/+$/, '')
  if (!base) return p
  return p.startsWith('/') ? `${base}${p}` : `${base}/${p}`
}
