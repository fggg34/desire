import { prisma } from '@/lib/prisma'
import { categoryProductCounts } from '@/lib/catalog'
import { categoriesWithPathLabels } from '@/lib/category-path'
import { PromotionForm } from '@/components/admin/promotions/promotion-form'

export const dynamic = 'force-dynamic'

export default async function NewPromotionPage() {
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

  return <PromotionForm categories={categories} brands={brands} products={products} />
}
