import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { categoryProductCounts } from '@/lib/catalog'
import { categoriesWithPathLabels } from '@/lib/category-path'
import { PromotionForm, type PromotionFormInitial } from '@/components/admin/promotions/promotion-form'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

export default async function EditPromotionPage({ params }: Props) {
  const { id } = await params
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
  if (!p) notFound()

  const initial: PromotionFormInitial = {
    id: p.id,
    name: p.name,
    discountPercent: p.discountPercent,
    isActive: p.isActive,
    validFrom: p.validFrom?.toISOString() ?? null,
    validUntil: p.validUntil?.toISOString() ?? null,
    includedProductIds: p.includedProducts.map((x) => x.productId),
    includedCategoryIds: p.includedCategories.map((x) => x.categoryId),
    includedBrandIds: p.includedBrands.map((x) => x.brandId),
    excludedCategoryIds: p.excludedCategories.map((x) => x.categoryId),
    excludedBrandIds: p.excludedBrands.map((x) => x.brandId),
  }

  const [rawCategories, products, brandRows] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    prisma.product.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, sku: true, isGiftCard: true },
    }),
    prisma.brand.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
  ])
  const counts = await categoryProductCounts()
  const categories = categoriesWithPathLabels(rawCategories, counts)
  const brands = brandRows.map((b) => ({ id: b.id, name: b.name }))

  return <PromotionForm promotion={initial} categories={categories} brands={brands} products={products} />
}
