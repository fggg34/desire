/**
 * Import WooCommerce CSV export (WP All Export Pro + WooCommerce add-on) into Prisma.
 * Skips images (placeholder only). Uses Parent Product ID for variable product variations.
 * Does not import categories or stock; SKU is optional (null when missing in CSV).
 * Brands: only links to existing Brand rows (by name/slug); never creates brands.
 * Attributes: maps CSV labels to existing Attribute / AttributeTerm records; keys stored as Attribute.name.
 *
 * Usage:
 *   npx tsx prisma/import-woocommerce-products.ts [path/to/export.csv]
 * Env:
 *   WOOCOMMERCE_IMPORT_CLEAR=1 — delete existing products and variations first (brands/categories untouched)
 */

import fs from 'node:fs'
import path from 'node:path'
import { parse } from 'csv-parse/sync'
import { PrismaClient, Prisma } from '@prisma/client'
import { slugify } from '../lib/slug'
import {
  loadAttributeResolutionContext,
  loadBrandResolutionMaps,
  resolveAttributeFromRawKey,
  resolveBrandIdFromMaps,
  resolveTermDisplayName,
  type AttributeResolutionContext,
} from '../lib/woo-attribute-map'

const prisma = new PrismaClient()

const PLACEHOLDER_IMAGE = '/placeholder.svg'

const IDX = {
  wcId: 0,
  title: 1,
  content: 2,
  shortDescription: 3,
  parentProductId: 7,
  sku: 8,
  price: 9,
  regularPrice: 10,
  salePrice: 11,
  productType: 91,
  productTags: 92,
  brands: 102,
  status: 105,
  slug: 111,
} as const

const ATTR_GROUPS = 14
const ATTR_BASE = 16
const ATTR_STEP = 5

function cell(row: string[], i: number): string {
  return (row[i] ?? '').trim()
}

function parseWcId(row: string[]): number {
  const n = parseInt(cell(row, IDX.wcId), 10)
  return Number.isFinite(n) ? n : -1
}

function parseParentId(row: string[]): number {
  const raw = cell(row, IDX.parentProductId)
  if (!raw) return 0
  const n = parseInt(raw, 10)
  return Number.isFinite(n) && n > 0 ? n : 0
}

function parseFloatPrice(s: string): number {
  const t = s.replace(/,/g, '.').replace(/[^\d.-]/g, '')
  const n = parseFloat(t)
  return Number.isFinite(n) ? n : 0
}

function optionalSku(s: string): string | null {
  const t = s.trim()
  return t ? t : null
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

type AttrGroup = { nameIdx: number; valueIdx: number; inVarIdx: number }

function attrGroups(): AttrGroup[] {
  const g: AttrGroup[] = []
  for (let i = 0; i < ATTR_GROUPS; i++) {
    const base = ATTR_BASE + i * ATTR_STEP
    g.push({ nameIdx: base, valueIdx: base + 1, inVarIdx: base + 2 })
  }
  return g
}

function extractVariationAttributes(row: string[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const { nameIdx, valueIdx, inVarIdx } of attrGroups()) {
    if (cell(row, inVarIdx).toLowerCase() !== 'yes') continue
    const val = cell(row, valueIdx)
    if (!val) continue
    const key = cell(row, nameIdx) || `attr-${nameIdx}`
    out[key] = val
  }
  return out
}

function extractParentProductAttrs(row: string[]): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {}
  for (const { nameIdx, valueIdx, inVarIdx } of attrGroups()) {
    if (cell(row, inVarIdx).toLowerCase() !== 'yes') continue
    const raw = cell(row, valueIdx)
    if (!raw) continue
    const key = cell(row, nameIdx) || `attr-${nameIdx}`
    if (raw.includes('|')) {
      const parts = raw
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean)
      if (parts.length) out[key] = parts
    } else {
      out[key] = raw.trim()
    }
  }
  return out
}

function parseTags(s: string): string[] {
  if (!s) return []
  return s
    .split('|')
    .map((t) => t.trim())
    .filter(Boolean)
}

function normalizeParentProductAttrs(
  ctx: AttributeResolutionContext,
  raw: Record<string, string | string[]>
): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const [rawKey, rawVal] of Object.entries(raw)) {
    const attr = resolveAttributeFromRawKey(ctx, rawKey)
    if (!attr) {
      console.warn(`[import] Unknown attribute "${rawKey}" on product — skipped (create it in Admin → Attributes).`)
      continue
    }
    const key = attr.name
    const values: string[] = Array.isArray(rawVal) ? rawVal : [rawVal]
    const mapped: string[] = []
    const seen = new Set<string>()
    for (const part of values) {
      const termName = resolveTermDisplayName(attr, String(part))
      if (!termName) {
        console.warn(
          `[import] Unknown term "${String(part).trim()}" for attribute "${attr.name}" — skipped.`
        )
        continue
      }
      if (!seen.has(termName)) {
        seen.add(termName)
        mapped.push(termName)
      }
    }
    if (mapped.length) out[key] = mapped
  }
  return out
}

function normalizeVariationAttributes(
  ctx: AttributeResolutionContext,
  raw: Record<string, string>
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [rawKey, rawVal] of Object.entries(raw)) {
    const attr = resolveAttributeFromRawKey(ctx, rawKey)
    if (!attr) {
      console.warn(`[import] Unknown attribute "${rawKey}" on variation — skipped.`)
      continue
    }
    const termName = resolveTermDisplayName(attr, rawVal)
    if (!termName) {
      console.warn(`[import] Unknown term "${rawVal}" for attribute "${attr.name}" on variation — skipped.`)
      continue
    }
    out[attr.name] = termName
  }
  return out
}

async function main() {
  const csvPath = path.resolve(
    process.argv[2] ?? path.join(process.cwd(), 'Products-Export-2026-April-14-1723.csv')
  )
  if (!fs.existsSync(csvPath)) {
    console.error(`File not found: ${csvPath}`)
    process.exit(1)
  }

  const buf = fs.readFileSync(csvPath, 'utf8')
  const rows = parse(buf, {
    relax_column_count: true,
    skip_empty_lines: true,
    bom: true,
  }) as string[][]
  if (rows.length < 2) {
    console.error('CSV has no data rows')
    process.exit(1)
  }
  const dataRows = rows.slice(1)

  const published = dataRows.filter((r) => cell(r, IDX.status).toLowerCase() === 'publish')
  const parents = published.filter((r) => parseParentId(r) === 0)
  const variations = published.filter((r) => parseParentId(r) > 0)

  const variationsByParent = new Map<number, string[][]>()
  for (const row of variations) {
    const pid = parseParentId(row)
    const list = variationsByParent.get(pid) ?? []
    list.push(row)
    variationsByParent.set(pid, list)
  }

  if (process.env.WOOCOMMERCE_IMPORT_CLEAR === '1') {
    await prisma.productVariation.deleteMany()
    await prisma.product.deleteMany()
    console.log('Cleared products and variations.')
  }

  const attrCtx = await loadAttributeResolutionContext()
  const brandMaps = await loadBrandResolutionMaps()
  console.log(
    `[import] Loaded ${attrCtx.bySlug.size} attributes and ${brandMaps.bySlug.size} brands for name matching.`
  )

  let created = 0
  let skipped = 0

  for (const row of parents) {
    const wcId = parseWcId(row)
    if (wcId < 0) {
      skipped++
      continue
    }

    const pType = cell(row, IDX.productType).toLowerCase()
    if (pType === 'pw gift card') {
      skipped++
      continue
    }

    const title = cell(row, IDX.title) || `Product ${wcId}`
    let slug = slugify(cell(row, IDX.slug) || title)
    const existingSlug = await prisma.product.findUnique({ where: { slug } })
    if (existingSlug) slug = `${slug}-wc-${wcId}`

    const description = cell(row, IDX.content) || stripHtml(cell(row, IDX.shortDescription)) || title
    const shortDescription = stripHtml(cell(row, IDX.shortDescription)) || stripHtml(description).slice(0, 500) || title

    const brandId = resolveBrandIdFromMaps(brandMaps, cell(row, IDX.brands))
    if (cell(row, IDX.brands).trim() && !brandId) {
      console.warn(`[import] Brand "${cell(row, IDX.brands)}" not found in database — product has no brand.`)
    }
    const tags = parseTags(cell(row, IDX.productTags))

    const regular = parseFloatPrice(cell(row, IDX.regularPrice))
    const sale = parseFloatPrice(cell(row, IDX.salePrice))
    const priceField = parseFloatPrice(cell(row, IDX.price))
    let price = regular > 0 ? regular : priceField
    let salePrice: number | null = null
    if (sale > 0 && sale < price) {
      salePrice = sale
    } else if (sale > 0 && regular > 0 && sale < regular) {
      salePrice = sale
      price = regular
    }

    const parentSku = optionalSku(cell(row, IDX.sku))

    if (pType === 'variable') {
      const vRows = variationsByParent.get(wcId) ?? []
      const productAttrsJson = normalizeParentProductAttrs(attrCtx, extractParentProductAttrs(row))

      const varCreates: Prisma.ProductVariationCreateWithoutProductInput[] = []
      let minPrice = price > 0 ? price : Number.POSITIVE_INFINITY

      for (const vr of vRows) {
        const vAttrs = normalizeVariationAttributes(attrCtx, extractVariationAttributes(vr))
        const vRegular = parseFloatPrice(cell(vr, IDX.regularPrice))
        const vSale = parseFloatPrice(cell(vr, IDX.salePrice))
        const vPriceField = parseFloatPrice(cell(vr, IDX.price))
        let vPrice = vRegular > 0 ? vRegular : vPriceField
        let vSalePrice: number | null = null
        if (vSale > 0 && vRegular > 0 && vSale < vRegular) {
          vSalePrice = vSale
          vPrice = vRegular
        } else if (vSale > 0 && vSale < vPrice) {
          vSalePrice = vSale
        }

        if (vPrice > 0 && vPrice < minPrice) minPrice = vPrice

        const vSku = optionalSku(cell(vr, IDX.sku))
        const label =
          Object.values(vAttrs).join(' · ') || cell(vr, IDX.title) || 'Variation'

        varCreates.push({
          sku: vSku,
          label,
          price: vPrice,
          salePrice: vSalePrice,
          stock: 0,
          attributes: (Object.keys(vAttrs).length ? vAttrs : {}) as Prisma.InputJsonValue,
        })
      }

      const parentPrice = Number.isFinite(minPrice) ? minPrice : price > 0 ? price : 0

      await prisma.product.create({
        data: {
          slug,
          name: title,
          description,
          shortDescription,
          sku: parentSku,
          type: 'variable',
          price: parentPrice,
          salePrice: null,
          stock: 0,
          manageStock: false,
          backorders: 'disallow',
          brandId,
          image: PLACEHOLDER_IMAGE,
          gallery: [],
          howToUse: null,
          topNotes: null,
          middleNotes: null,
          baseNotes: null,
          tags,
          isNew: false,
          isBestseller: false,
          productAttrs: Object.keys(productAttrsJson).length ? productAttrsJson : {},
          variations: varCreates.length ? { create: varCreates } : undefined,
        },
      })
    } else {
      await prisma.product.create({
        data: {
          slug,
          name: title,
          description,
          shortDescription,
          sku: parentSku,
          type: 'simple',
          price,
          salePrice,
          stock: 0,
          manageStock: false,
          backorders: 'disallow',
          brandId,
          image: PLACEHOLDER_IMAGE,
          gallery: [],
          howToUse: null,
          topNotes: null,
          middleNotes: null,
          baseNotes: null,
          tags,
          isNew: false,
          isBestseller: false,
          productAttrs: {},
        },
      })
    }

    created++
  }

  console.log(`Import finished. Created ${created} parent products. Skipped ${skipped} rows.`)
  console.log(`Variations were attached from CSV for variable products (${variations.length} variation rows in export).`)
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e)
    prisma.$disconnect()
    process.exit(1)
  })
