/**
 * Reconcile `Attribute` / `AttributeTerm` rows with what products actually store
 * in `product.productAttrs` (JSON).
 *
 * Why: storefront filters (`getCatalogFacets`) are built from product JSON keys.
 * If an attribute was deleted from the admin `Attribute` table but products still
 * carry that key (e.g. "Olfactory notes"), filters keep working while the admin
 * product editor cannot offer that attribute or its terms anymore.
 *
 * This script:
 * - Scans every product's `productAttrs`
 * - For each attribute name seen, ensures an `Attribute` exists (match by name
 *   or slugified name)
 * - Creates any missing `AttributeTerm` rows for values used on products
 *
 * Run once after deploy or whenever filters and admin feel out of sync:
 *   npx tsx prisma/sync-attributes-from-product-attrs.ts
 */

import { PrismaClient } from '@prisma/client'
import { slugify } from '../lib/slug'

const prisma = new PrismaClient()

function parseProductAttrs(json: unknown): Record<string, string[]> {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return {}
  const out: Record<string, string[]> = {}
  for (const [rawKey, rawVal] of Object.entries(json as Record<string, unknown>)) {
    const key = rawKey.trim()
    if (!key) continue
    if (!Array.isArray(rawVal)) continue
    const values = rawVal
      .filter((x): x is string => typeof x === 'string')
      .map((s) => s.trim())
      .filter(Boolean)
    if (values.length) out[key] = values
  }
  return out
}

async function main() {
  const products = await prisma.product.findMany({
    select: { id: true, productAttrs: true },
  })

  const attrNameToTerms = new Map<string, Set<string>>()
  for (const p of products) {
    const attrs = parseProductAttrs(p.productAttrs)
    for (const [name, values] of Object.entries(attrs)) {
      let set = attrNameToTerms.get(name)
      if (!set) {
        set = new Set()
        attrNameToTerms.set(name, set)
      }
      for (const v of values) set.add(v)
    }
  }

  if (attrNameToTerms.size === 0) {
    console.log('No productAttrs keys found on any product. Nothing to do.')
    return
  }

  const allDbAttrs = await prisma.attribute.findMany({
    include: { terms: { orderBy: { name: 'asc' } } },
  })
  const bySlug = new Map(allDbAttrs.map((a) => [a.slug, a]))
  const byName = new Map(allDbAttrs.map((a) => [a.name, a]))

  let createdAttrs = 0
  let createdTerms = 0

  for (const [attrName, termSet] of attrNameToTerms) {
    const nameSlug = slugify(attrName)
    let attr =
      byName.get(attrName) ??
      bySlug.get(nameSlug) ??
      null

    if (!attr) {
      try {
        attr = await prisma.attribute.create({
          data: {
            name: attrName.trim(),
            slug: nameSlug,
            type: 'select',
          },
          include: { terms: true },
        })
        byName.set(attr.name, attr)
        bySlug.set(attr.slug, attr)
        createdAttrs += 1
        console.log(`Created attribute "${attr.name}" (slug: ${attr.slug})`)
      } catch (e: unknown) {
        const code =
          e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
        if (code === 'P2002') {
          attr = await prisma.attribute.findFirst({
            where: { OR: [{ slug: nameSlug }, { name: attrName.trim() }] },
            include: { terms: true },
          })
          if (attr) {
            byName.set(attr.name, attr)
            bySlug.set(attr.slug, attr)
            console.log(`Attribute already existed (unique conflict), using "${attr.name}"`)
          }
        }
        if (!attr) {
          console.error(`Could not create or resolve attribute for key "${attrName}"`, e)
          continue
        }
      }
    }

    const termSlugs = new Set(attr.terms.map((t) => t.slug))
    const termNames = new Set(attr.terms.map((t) => t.name))

    for (const termName of termSet) {
      if (termNames.has(termName)) continue
      const tslug = slugify(termName)
      if (termSlugs.has(tslug)) continue

      try {
        await prisma.attributeTerm.create({
          data: {
            attributeId: attr.id,
            name: termName,
            slug: tslug,
          },
        })
        termSlugs.add(tslug)
        termNames.add(termName)
        createdTerms += 1
        console.log(`  + term "${termName}" on "${attr.name}"`)
      } catch (e: unknown) {
        const code =
          e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
        if (code === 'P2002') {
          // Slug collision under same attribute — skip
          continue
        }
        console.error(`  ! failed term "${termName}" on "${attr.name}"`, e)
      }
    }

    const refreshed = await prisma.attribute.findUnique({
      where: { id: attr.id },
      include: { terms: true },
    })
    if (refreshed) {
      byName.set(refreshed.name, refreshed)
      bySlug.set(refreshed.slug, refreshed)
    }
  }

  console.log(
    `Done. Attributes created: ${createdAttrs}, terms created: ${createdTerms}. ` +
      `Reload /admin/attributes and product edit pages.`
  )
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
