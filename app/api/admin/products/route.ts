import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import { toAdminProduct } from '@/lib/catalog'
import { parseCategoryIdsFromBody } from '@/lib/product-category-payload'
import { variationIsSellable, variationPriceFromBody } from '@/lib/pricing'
import type { Prisma } from '@prisma/client'

export async function GET() {
  const products = await prisma.product.findMany({
    orderBy: { updatedAt: 'desc' },
    include: { brand: true, categories: true, variations: true },
  })
  return NextResponse.json(products.map(toAdminProduct))
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name) return jsonError('Name is required')
  const sku =
    typeof body.sku === 'string' && body.sku.trim() ? body.sku.trim() : null
  const categoryIds = parseCategoryIdsFromBody(body as Record<string, unknown>) ?? []
  const brandId =
    typeof body.brandId === 'string' && body.brandId.trim() ? body.brandId : null

  const slug =
    typeof body.slug === 'string' && body.slug.trim() ? slugify(body.slug) : slugify(name)
  const type = body.type === 'variable' ? 'variable' : 'simple'
  const price = Number(body.price)
  if (Number.isNaN(price)) return jsonError('Valid price is required')

  const salePrice =
    body.salePrice != null && body.salePrice !== '' ? Number(body.salePrice) : null
  /** Admin UI uses stock status; keep true so dashboard OOS widget includes these products. */
  const manageStock = true
  const backorders = 'disallow'

  const salePriceResolved = salePrice != null && !Number.isNaN(salePrice) ? salePrice : null
  let productStock = 0
  if (type === 'simple') {
    if (!variationIsSellable(price, salePriceResolved)) {
      productStock = 0
    } else if (body.stock !== undefined) {
      const raw = Number(body.stock)
      productStock = Number.isFinite(raw) && raw > 0 ? 1 : 0
    } else {
      productStock = 1
    }
  }
  const status = body.status === 'published' ? 'published' : 'draft'

  const productAttrs = (body.productAttrs ?? body.attributes) as Record<string, string[]> | null
  const gallery = Array.isArray(body.gallery) ? body.gallery.filter((x: unknown) => typeof x === 'string') : []
  const tags = Array.isArray(body.tags) ? body.tags.filter((x: unknown) => typeof x === 'string') : []

  const image = typeof body.image === 'string' && body.image.trim() ? body.image.trim() : '/images/product-1.jpg'
  const variationsInput = Array.isArray(body.variations) ? body.variations : []

  try {
    const id = await prisma.$transaction(async (tx) => {
      const variationCreates: Prisma.ProductVariationCreateWithoutProductInput[] =
        type === 'variable'
          ? variationsInput.map(
              (v: {
                sku?: string
                price?: number
                stock?: number
                salePrice?: number
                attributes?: Record<string, string>
                id?: string
              }) => ({
                sku:
                  typeof v.sku === 'string' && v.sku.trim()
                    ? v.sku.trim()
                    : null,
                label: v.attributes
                  ? Object.values(v.attributes).join(' · ')
                  : undefined,
                price: variationPriceFromBody(v.price, price),
                salePrice:
                  v.salePrice != null && String(v.salePrice).trim() !== ''
                    ? Number(v.salePrice)
                    : null,
                stock: (() => {
                  const vPrice = variationPriceFromBody(v.price, price)
                  const vSale =
                    v.salePrice != null && String(v.salePrice).trim() !== ''
                      ? Number(v.salePrice)
                      : null
                  if (!variationIsSellable(vPrice, vSale)) return 0
                  const n = Number(v.stock)
                  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0
                })(),
                attributes: (v.attributes ?? {}) as object,
              })
            )
          : []

      const product = await tx.product.create({
        data: {
          slug,
          name,
          description: String(body.description ?? ''),
          shortDescription: String(body.shortDescription ?? ''),
          sku,
          type,
          price,
          salePrice: salePriceResolved,
          stock: productStock,
          manageStock,
          backorders,
          brandId,
          categories: categoryIds.length
            ? { connect: categoryIds.map((cid) => ({ id: cid })) }
            : undefined,
          productAttrs: productAttrs && Object.keys(productAttrs).length ? productAttrs : undefined,
          image,
          gallery,
          howToUse: body.howToUse ? String(body.howToUse) : null,
          topNotes:
            typeof body.topNotes === 'string' && body.topNotes.trim()
              ? body.topNotes.trim()
              : null,
          middleNotes:
            typeof body.middleNotes === 'string' && body.middleNotes.trim()
              ? body.middleNotes.trim()
              : null,
          baseNotes:
            typeof body.baseNotes === 'string' && body.baseNotes.trim()
              ? body.baseNotes.trim()
              : null,
          showIngredients: Boolean(body.showIngredients),
          ingredients:
            Boolean(body.showIngredients) &&
            typeof body.ingredients === 'string' &&
            body.ingredients.trim()
              ? body.ingredients.trim()
              : null,
          tags,
          isNew: Boolean(body.isNew),
          isBestseller: Boolean(body.isBestseller),
          isGiftCard: Boolean(body.isGiftCard),
          giftCardPdp:
            Boolean(body.isGiftCard) &&
            body.giftCardPdp &&
            typeof body.giftCardPdp === 'object' &&
            !Array.isArray(body.giftCardPdp)
              ? (body.giftCardPdp as Prisma.InputJsonValue)
              : undefined,
          status,
          variations:
            variationCreates.length > 0
              ? { create: variationCreates }
              : undefined,
        },
      })
      return product.id
    })
    return NextResponse.json({ id })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('SKU or slug already exists', 409)
    if (code === 'P2003') return jsonError('Invalid category or brand', 400)
    console.error(e)
    return jsonError('Could not create product', 500)
  }
}
