import { notFound } from 'next/navigation'
import { ProductForm } from '@/components/admin/products/product-form'
import { prisma } from '@/lib/prisma'
import { toAdminProduct, attributeToAdmin, categoryProductCounts } from '@/lib/catalog'
import { categoriesWithPathLabels } from '@/lib/category-path'

interface EditProductPageProps {
  params: Promise<{ id: string }>
}

export const dynamic = 'force-dynamic'

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params
  const [product, rawCategories, counts, attributes, brands] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: { brand: true, categories: true, variations: true },
    }),
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    categoryProductCounts(),
    prisma.attribute.findMany({
      orderBy: { name: 'asc' },
      include: { terms: { orderBy: { name: 'asc' } } },
    }),
    prisma.brand.findMany({ orderBy: { name: 'asc' } }),
  ])

  if (!product) {
    notFound()
  }

  const categories = categoriesWithPathLabels(rawCategories, counts)

  return (
    <ProductForm
      product={toAdminProduct(product)}
      categories={categories}
      brands={brands.map((b) => ({ id: b.id, name: b.name }))}
      attributes={attributes.map(attributeToAdmin)}
    />
  )
}
