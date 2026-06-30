import { redirect } from 'next/navigation'
import { ProductsTable } from '@/components/admin/products/products-table'
import { prisma } from '@/lib/prisma'
import { toAdminProduct, categoryProductCounts } from '@/lib/catalog'
import { categoriesWithPathLabels } from '@/lib/category-path'
import {
  ADMIN_PRODUCTS_PAGE_SIZE,
  parseAdminProductsListParams,
  adminProductsWhere,
  adminProductsOrderBy,
  serializeProductsListParams,
} from '@/lib/admin-products-list'

export const dynamic = 'force-dynamic'

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const list = parseAdminProductsListParams(sp)

  const where = adminProductsWhere(list)
  const orderBy = adminProductsOrderBy(list)

  const [total, rows, rawCategories, counts] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (list.page - 1) * ADMIN_PRODUCTS_PAGE_SIZE,
      take: ADMIN_PRODUCTS_PAGE_SIZE,
      include: { brand: true, categories: true, variations: true },
    }),
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    categoryProductCounts(),
  ])

  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PRODUCTS_PAGE_SIZE))
  if (list.page > totalPages) {
    redirect(`/admin/products${serializeProductsListParams({ ...list, page: totalPages })}`)
  }

  const categoryOptions = categoriesWithPathLabels(rawCategories, counts).map((c) => ({
    id: c.id,
    label: c.pathLabel ?? c.name,
  }))

  return (
    <ProductsTable
      products={rows.map(toAdminProduct)}
      categoryOptions={categoryOptions}
      listParams={list}
      totalMatching={total}
      page={list.page}
      pageSize={ADMIN_PRODUCTS_PAGE_SIZE}
    />
  )
}
