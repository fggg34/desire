import type { Attribute, AttributeTerm } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'

export type AttributeWithTerms = Attribute & { terms: AttributeTerm[] }

export type AttributeResolutionContext = {
  bySlug: Map<string, AttributeWithTerms>
  byNameLower: Map<string, AttributeWithTerms>
}

export async function loadAttributeResolutionContext(): Promise<AttributeResolutionContext> {
  const attrs = await prisma.attribute.findMany({
    include: { terms: true },
    orderBy: { name: 'asc' },
  })
  const bySlug = new Map<string, AttributeWithTerms>()
  const byNameLower = new Map<string, AttributeWithTerms>()
  for (const a of attrs) {
    bySlug.set(a.slug, a)
    byNameLower.set(a.name.toLowerCase().trim(), a)
  }
  return { bySlug, byNameLower }
}

/** Map a WooCommerce / CSV attribute label to an existing Attribute row. */
export function resolveAttributeFromRawKey(
  ctx: AttributeResolutionContext,
  rawKey: string
): AttributeWithTerms | null {
  const k = rawKey.trim()
  if (!k) return null
  const lower = k.toLowerCase()
  if (ctx.byNameLower.has(lower)) return ctx.byNameLower.get(lower)!
  const slug = slugify(k)
  if (ctx.bySlug.has(slug)) return ctx.bySlug.get(slug)!
  // Woo "pa_size" / "pa_attribute-name"
  const cleaned = k
    .replace(/^pa[_-]/i, '')
    .replace(/_/g, ' ')
    .trim()
  if (cleaned) {
    const cl = cleaned.toLowerCase()
    if (ctx.byNameLower.has(cl)) return ctx.byNameLower.get(cl)!
    const cs = slugify(cleaned)
    if (ctx.bySlug.has(cs)) return ctx.bySlug.get(cs)!
  }
  return null
}

/** Map a CSV value to an existing term's display name (admin uses Attribute.name as key + term names). */
export function resolveTermDisplayName(attr: AttributeWithTerms, rawVal: string): string | null {
  const v = rawVal.trim()
  if (!v) return null
  const lower = v.toLowerCase()
  for (const t of attr.terms) {
    if (t.name.toLowerCase() === lower) return t.name
    if (t.slug === slugify(v)) return t.name
    if (t.slug === v) return t.name
    if (slugify(t.name) === slugify(v)) return t.name
  }
  return null
}

export type BrandResolutionMaps = {
  bySlug: Map<string, string>
  byNameLower: Map<string, string>
}

export async function loadBrandResolutionMaps(): Promise<BrandResolutionMaps> {
  const brands = await prisma.brand.findMany({ select: { id: true, name: true, slug: true } })
  const bySlug = new Map<string, string>()
  const byNameLower = new Map<string, string>()
  for (const b of brands) {
    bySlug.set(b.slug, b.id)
    byNameLower.set(b.name.toLowerCase().trim(), b.id)
  }
  return { bySlug, byNameLower }
}

export function resolveBrandIdFromMaps(maps: BrandResolutionMaps, raw: string): string | null {
  const n = raw.trim()
  if (!n) return null
  const first = n.split('|').map((s) => s.trim()).filter(Boolean)[0]
  if (!first) return null
  if (maps.byNameLower.has(first.toLowerCase())) return maps.byNameLower.get(first.toLowerCase())!
  const s = slugify(first)
  if (maps.bySlug.has(s)) return maps.bySlug.get(s)!
  return null
}
