import { BrandsTable } from '@/components/admin/brands/brands-table'
import { prisma } from '@/lib/prisma'
import { brandProductCounts } from '@/lib/catalog'

export const dynamic = 'force-dynamic'

export default async function BrandsPage() {
  const [rows, counts] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: 'asc' } }),
    brandProductCounts(),
  ])
  const brands = rows.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    description: b.description ?? undefined,
    image: b.image ?? undefined,
    pageImage: b.pageImage ?? undefined,
    website: b.website ?? undefined,
    productCount: counts.get(b.id) ?? 0,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight">Brands</h1>
        <p className="text-muted-foreground">Manage your product brands</p>
      </div>
      <BrandsTable brands={brands} />
    </div>
  )
}
