import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { slugify } from '@/lib/slug'
import { jsonError } from '@/lib/api-helpers'
import { toAdminProduct } from '@/lib/catalog'
import { parseCategoryIdsFromBody } from '@/lib/product-category-payload'
import { variationIsSellable, variationPriceFromBody } from '@/lib/pricing'
import { Prisma } from '@prisma/client'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const product = await prisma.product.findUnique({
    where: { id },
    include: { brand: true, categories: true, variations: true },
  })
  if (!product) return jsonError('Product not found', 404)
  return NextResponse.json(toAdminProduct(product))
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const existing = await prisma.product.findUnique({
    where: { id },
    include: { variations: true },
  })
  if (!existing) return jsonError('Product not found', 404)

  const type =
    body.type === 'variable' ? 'variable' : body.type === 'simple' ? 'simple' : existing.type

  const name = typeof body.name === 'string' ? body.name.trim() : existing.name
  const slug =
    typeof body.slug === 'string' && body.slug.trim() ? slugify(body.slug) : existing.slug
  const sku =
    body.sku !== undefined
      ? typeof body.sku === 'string' && body.sku.trim()
        ? body.sku.trim()
        : null
      : existing.sku

  const price = body.price != null ? Number(body.price) : existing.price
  const salePrice =
    body.salePrice !== undefined
      ? body.salePrice != null && body.salePrice !== ''
        ? Number(body.salePrice)
        : null
      : existing.salePrice

  /** Admin UI manages in/out stock; dashboard and alerts use this flag. */
  const manageStock = true
  const backorders = 'disallow'

  /** Product-level stock: used for simple products only (binary in/out); variable rows use ProductVariation.stock. */
  let productStock = 0
  if (type === 'simple') {
    if (!variationIsSellable(price, salePrice)) {
      productStock = 0
    } else if (body.stock !== undefined) {
      const raw = Number(body.stock)
      productStock = Number.isFinite(raw) && raw > 0 ? 1 : 0
    } else {
      productStock = Math.max(0, Math.floor(Number(existing.stock)) || 0)
    }
  }
  const status =
    body.status === 'published'
      ? 'published'
      : body.status === 'draft'
        ? 'draft'
        : existing.status

  const categoryIdsUpdate = parseCategoryIdsFromBody(body as Record<string, unknown>)
  const brandId =
    body.brandId === null || body.brandId === ''
      ? null
      : typeof body.brandId === 'string'
        ? body.brandId
        : existing.brandId

  const productAttrs = (body.productAttrs ?? body.attributes) as Record<string, string[]> | undefined
  const gallery = Array.isArray(body.gallery)
    ? body.gallery.filter((x: unknown) => typeof x === 'string')
    : undefined
  const tags = Array.isArray(body.tags)
    ? body.tags.filter((x: unknown) => typeof x === 'string')
    : undefined

  const variationsInput = Array.isArray(body.variations) ? body.variations : null

  const productAttrsValue =
    productAttrs !== undefined
      ? Object.keys(productAttrs).length > 0
        ? (productAttrs as Prisma.InputJsonValue)
        : Prisma.JsonNull
      : undefined

  let giftCardPdpUpdate: Prisma.InputJsonValue | typeof Prisma.JsonNull | undefined
  if (body.isGiftCard === false) {
    giftCardPdpUpdate = Prisma.JsonNull
  } else if (body.giftCardPdp !== undefined) {
    if (body.giftCardPdp === null) giftCardPdpUpdate = Prisma.JsonNull
    else if (typeof body.giftCardPdp === 'object' && !Array.isArray(body.giftCardPdp)) {
      giftCardPdpUpdate = body.giftCardPdp as Prisma.InputJsonValue
    }
  }

  const baseData: Prisma.ProductUpdateInput = {
    slug,
    name,
    description: body.description != null ? String(body.description) : undefined,
    shortDescription: body.shortDescription != null ? String(body.shortDescription) : undefined,
    sku,
    type,
    price,
    salePrice,
    stock: productStock,
    manageStock,
    backorders,
    brand: brandId ? { connect: { id: brandId } } : { disconnect: true },
    productAttrs: productAttrsValue,
    image: body.image != null ? String(body.image) : undefined,
    gallery: gallery !== undefined ? gallery : undefined,
    howToUse: body.howToUse !== undefined ? (body.howToUse ? String(body.howToUse) : null) : undefined,
    topNotes:
      body.topNotes !== undefined
        ? typeof body.topNotes === 'string' && body.topNotes.trim()
          ? body.topNotes.trim()
          : null
        : undefined,
    middleNotes:
      body.middleNotes !== undefined
        ? typeof body.middleNotes === 'string' && body.middleNotes.trim()
          ? body.middleNotes.trim()
          : null
        : undefined,
    baseNotes:
      body.baseNotes !== undefined
        ? typeof body.baseNotes === 'string' && body.baseNotes.trim()
          ? body.baseNotes.trim()
          : null
        : undefined,
    showIngredients:
      body.showIngredients !== undefined ? Boolean(body.showIngredients) : undefined,
    ingredients:
      body.ingredients !== undefined
        ? Boolean(body.showIngredients) &&
          typeof body.ingredients === 'string' &&
          body.ingredients.trim()
          ? body.ingredients.trim()
          : null
        : body.showIngredients !== undefined && !body.showIngredients
          ? null
          : undefined,
    tags: tags !== undefined ? tags : undefined,
    isNew: body.isNew !== undefined ? Boolean(body.isNew) : undefined,
    isBestseller: body.isBestseller !== undefined ? Boolean(body.isBestseller) : undefined,
    isGiftCard: body.isGiftCard !== undefined ? Boolean(body.isGiftCard) : undefined,
    ...(giftCardPdpUpdate !== undefined ? { giftCardPdp: giftCardPdpUpdate } : {}),
    status,
    ...(categoryIdsUpdate !== undefined
      ? {
          categories: { set: categoryIdsUpdate.map((cid) => ({ id: cid })) },
        }
      : {}),
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (type === 'variable' && variationsInput) {
        await tx.productVariation.deleteMany({ where: { productId: id } })
        const creates: Prisma.ProductVariationCreateWithoutProductInput[] = variationsInput.map(
          (v: {
            sku?: string
            price?: number
            stock?: number
            salePrice?: number
            attributes?: Record<string, string>
          }) => ({
            sku:
              typeof v.sku === 'string' && v.sku.trim() ? v.sku.trim() : null,
            label: v.attributes ? Object.values(v.attributes).join(' · ') : undefined,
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
        await tx.product.update({
          where: { id },
          data: {
            ...baseData,
            stock: productStock,
            variations: creates.length ? { create: creates } : undefined,
          },
        })
      } else if (type === 'simple') {
        await tx.productVariation.deleteMany({ where: { productId: id } })
        await tx.product.update({
          where: { id },
          data: {
            ...baseData,
            type: 'simple',
            stock: productStock,
          },
        })
      } else {
        await tx.product.update({
          where: { id },
          data: baseData,
        })
      }
    })
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2002') return jsonError('SKU or slug already exists', 409)
    console.error(e)
    return jsonError('Could not update product', 500)
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  try {
    await prisma.product.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2025') return jsonError('Product not found', 404)
    return jsonError('Could not delete product', 500)
  }
}
