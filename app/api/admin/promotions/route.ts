import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { filterPromotionExplicitProductIds } from '@/lib/promotions'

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

export async function GET() {
  const rows = await prisma.promotion.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      _count: {
        select: {
          includedProducts: true,
          includedCategories: true,
          includedBrands: true,
          excludedCategories: true,
          excludedBrands: true,
        },
      },
    },
  })
  return NextResponse.json(
    rows.map((r) => ({
      id: r.id,
      name: r.name,
      discountPercent: r.discountPercent,
      isActive: r.isActive,
      validFrom: r.validFrom?.toISOString() ?? null,
      validUntil: r.validUntil?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      includedProductCount: r._count.includedProducts,
      includedCategoryCount: r._count.includedCategories,
      includedBrandCount: r._count.includedBrands,
      excludedCategoryCount: r._count.excludedCategories,
      excludedBrandCount: r._count.excludedBrands,
    }))
  )
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name) return jsonError('Name is required')

  const discountPercent = Math.min(100, Math.max(0, Number(body.discountPercent)))
  if (Number.isNaN(discountPercent)) return jsonError('Valid discount percent is required')

  const isActive = body.isActive !== false
  const validFrom = parseOptionalDate(body.validFrom)
  const validUntil = parseOptionalDate(body.validUntil)
  const includedProductIds = await filterPromotionExplicitProductIds(parseIdArray(body.includedProductIds))
  const includedCategoryIds = parseIdArray(body.includedCategoryIds)
  const includedBrandIds = parseIdArray(body.includedBrandIds)
  const excludedCategoryIds = parseIdArray(body.excludedCategoryIds)
  const excludedBrandIds = parseIdArray(body.excludedBrandIds)

  try {
    const p = await prisma.promotion.create({
      data: {
        name,
        discountPercent,
        isActive,
        validFrom,
        validUntil,
        includedProducts:
          includedProductIds.length > 0
            ? { create: includedProductIds.map((productId) => ({ productId })) }
            : undefined,
        includedCategories:
          includedCategoryIds.length > 0
            ? { create: includedCategoryIds.map((categoryId) => ({ categoryId })) }
            : undefined,
        includedBrands:
          includedBrandIds.length > 0
            ? { create: includedBrandIds.map((brandId) => ({ brandId })) }
            : undefined,
        excludedCategories:
          excludedCategoryIds.length > 0
            ? { create: excludedCategoryIds.map((categoryId) => ({ categoryId })) }
            : undefined,
        excludedBrands:
          excludedBrandIds.length > 0
            ? { create: excludedBrandIds.map((brandId) => ({ brandId })) }
            : undefined,
      },
    })
    revalidatePromotionsAndStorefront()
    return NextResponse.json(p)
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
    if (code === 'P2003') return jsonError('Invalid product, category, or brand id', 400)
    console.error(e)
    return jsonError('Could not create promotion', 500)
  }
}
