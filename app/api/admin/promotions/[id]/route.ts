import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { filterPromotionExplicitProductIds } from '@/lib/promotions'

type Ctx = { params: Promise<{ id: string }> }

function parseIdArray(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  return v
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .map((x) => x.trim())
}

function parseOptionalDate(v: unknown): Date | null {
  if (v === null || v === undefined || v === '') return null
  const d = new Date(String(v))
  return Number.isNaN(d.getTime()) ? null : d
}

function revalidatePromotionsAndStorefront() {
  revalidatePath('/admin/promotions')
  revalidatePath('/', 'layout')
  revalidatePath('/shop')
}

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const p = await prisma.promotion.findUnique({
    where: { id },
    include: {
      includedProducts: { select: { productId: true } },
      includedCategories: { select: { categoryId: true } },
      includedBrands: { select: { brandId: true } },
      excludedCategories: { select: { categoryId: true } },
      excludedBrands: { select: { brandId: true } },
    },
  })
  if (!p) return jsonError('Promotion not found', 404)
  return NextResponse.json({
    id: p.id,
    name: p.name,
    discountPercent: p.discountPercent,
    isActive: p.isActive,
    validFrom: p.validFrom?.toISOString() ?? null,
    validUntil: p.validUntil?.toISOString() ?? null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    includedProductIds: p.includedProducts.map((x) => x.productId),
    includedCategoryIds: p.includedCategories.map((x) => x.categoryId),
    includedBrandIds: p.includedBrands.map((x) => x.brandId),
    excludedCategoryIds: p.excludedCategories.map((x) => x.categoryId),
    excludedBrandIds: p.excludedBrands.map((x) => x.brandId),
  })
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const existing = await prisma.promotion.findUnique({ where: { id } })
  if (!existing) return jsonError('Promotion not found', 404)

  const name =
    typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name

  const discountPercent =
    body.discountPercent !== undefined && body.discountPercent !== null
      ? Math.min(100, Math.max(0, Number(body.discountPercent)))
      : existing.discountPercent
  if (Number.isNaN(discountPercent)) return jsonError('Valid discount percent is required')

  const isActive =
    body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive

  let validFrom = existing.validFrom
  let validUntil = existing.validUntil
  if ('validFrom' in body) validFrom = parseOptionalDate(body.validFrom)
  if ('validUntil' in body) validUntil = parseOptionalDate(body.validUntil)

  const includedProductIds =
    body.includedProductIds !== undefined
      ? await filterPromotionExplicitProductIds(parseIdArray(body.includedProductIds))
      : null
  const includedCategoryIds =
    body.includedCategoryIds !== undefined ? parseIdArray(body.includedCategoryIds) : null
  const includedBrandIds =
    body.includedBrandIds !== undefined ? parseIdArray(body.includedBrandIds) : null
  const excludedCategoryIds =
    body.excludedCategoryIds !== undefined ? parseIdArray(body.excludedCategoryIds) : null
  const excludedBrandIds =
    body.excludedBrandIds !== undefined ? parseIdArray(body.excludedBrandIds) : null

  try {
    await prisma.$transaction(async (tx) => {
      if (includedProductIds !== null) {
        await tx.promotionProduct.deleteMany({ where: { promotionId: id } })
      }
      if (includedCategoryIds !== null) {
        await tx.promotionIncludedCategory.deleteMany({ where: { promotionId: id } })
      }
      if (includedBrandIds !== null) {
        await tx.promotionIncludedBrand.deleteMany({ where: { promotionId: id } })
      }
      if (excludedCategoryIds !== null) {
        await tx.promotionExcludedCategory.deleteMany({ where: { promotionId: id } })
      }
      if (excludedBrandIds !== null) {
        await tx.promotionExcludedBrand.deleteMany({ where: { promotionId: id } })
      }

      await tx.promotion.update({
        where: { id },
        data: {
          name,
          discountPercent,
          isActive,
          validFrom,
          validUntil,
          ...(includedProductIds !== null && includedProductIds.length > 0
            ? {
                includedProducts: {
                  create: includedProductIds.map((productId) => ({ productId })),
                },
              }
            : {}),
          ...(includedCategoryIds !== null && includedCategoryIds.length > 0
            ? {
                includedCategories: {
                  create: includedCategoryIds.map((categoryId) => ({ categoryId })),
                },
              }
            : {}),
          ...(includedBrandIds !== null && includedBrandIds.length > 0
            ? {
                includedBrands: {
                  create: includedBrandIds.map((brandId) => ({ brandId })),
                },
              }
            : {}),
          ...(excludedCategoryIds !== null && excludedCategoryIds.length > 0
            ? {
                excludedCategories: {
                  create: excludedCategoryIds.map((categoryId) => ({ categoryId })),
                },
              }
            : {}),
          ...(excludedBrandIds !== null && excludedBrandIds.length > 0
            ? {
                excludedBrands: {
                  create: excludedBrandIds.map((brandId) => ({ brandId })),
                },
              }
            : {}),
        },
      })
    })
    revalidatePromotionsAndStorefront()
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2003') return jsonError('Invalid product, category, or brand id', 400)
    console.error(e)
    return jsonError('Could not update promotion', 500)
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  try {
    await prisma.promotion.delete({ where: { id } })
    revalidatePromotionsAndStorefront()
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2025') return jsonError('Promotion not found', 404)
    return jsonError('Could not delete promotion', 500)
  }
}
