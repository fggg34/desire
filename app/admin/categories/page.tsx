import { CategoriesTable } from '@/components/admin/categories/categories-table'
import { prisma } from '@/lib/prisma'
import { categoryProductCounts } from '@/lib/catalog'
import { categoriesWithPathLabels } from '@/lib/category-path'

export const dynamic = 'force-dynamic'

export default async function CategoriesPage() {
  const [rows, counts] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    categoryProductCounts(),
  ])
  const categories = categoriesWithPathLabels(rows, counts)

  return <CategoriesTable categories={categories} />
}
