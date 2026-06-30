import { prisma } from '@/lib/prisma'
import { CouponsManager, type CouponRow } from '@/components/admin/coupons/coupons-manager'

export const dynamic = 'force-dynamic'

export default async function AdminCouponsPage() {
  const rows = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } })
  const initial: CouponRow[] = rows.map((c) => ({
    id: c.id,
    code: c.code,
    discountPercent: c.discountPercent,
    isActive: c.isActive,
    expiryDate: c.expiryDate.toISOString(),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    includedBrandIds: c.includedBrandIds,
    excludedBrandIds: c.excludedBrandIds,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-light">Coupon manager</h2>
        <p className="text-sm text-muted-foreground mt-1">Create and manage checkout discount codes.</p>
      </div>
      <CouponsManager initial={initial} />
    </div>
  )
}
