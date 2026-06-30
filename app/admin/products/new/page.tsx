import { ProductForm } from '@/components/admin/products/product-form'
import { prisma } from '@/lib/prisma'
import { attributeToAdmin, categoryProductCounts } from '@/lib/catalog'
import { categoriesWithPathLabels } from '@/lib/category-path'

export const dynamic = 'force-dynamic'

export default async function NewProductPage() {
  const [rawCategories, counts, attributes, brands] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    categoryProductCounts(),
    prisma.attribute.findMany({
      orderBy: { name: 'asc' },
      include: { terms: { orderBy: { name: 'asc' } } },
    }),
    prisma.brand.findMany({ orderBy: { name: 'asc' } }),
  ])

  const categories = categoriesWithPathLabels(rawCategories, counts)

  return (
    <ProductForm
      categories={categories}
      brands={brands.map((b) => ({ id: b.id, name: b.name }))}
      attributes={attributes.map(attributeToAdmin)}
    />
  )
}
