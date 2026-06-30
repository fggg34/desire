import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PromotionDeleteButton } from '@/components/admin/promotions/promotion-delete-button'

export const dynamic = 'force-dynamic'

function fmtDate(iso: string | null) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return '—'
  }
}

export default async function AdminPromotionsPage() {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-light">Promotions</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Include by specific products, categories, and/or brands. Exclude categories or brands to
            block the discount where needed.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/promotions/new">New promotion</Link>
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="w-24">%</TableHead>
              <TableHead className="w-24">Active</TableHead>
              <TableHead className="text-right text-xs font-medium">Incl. prod</TableHead>
              <TableHead className="text-right text-xs font-medium">Incl. cat</TableHead>
              <TableHead className="text-right text-xs font-medium">Incl. brand</TableHead>
              <TableHead className="text-right text-xs font-medium">Excl. cat</TableHead>
              <TableHead className="text-right text-xs font-medium">Excl. brand</TableHead>
              <TableHead>Window</TableHead>
              <TableHead className="w-40 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="text-center text-muted-foreground py-10">
                  No promotions yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell>{r.discountPercent}</TableCell>
                  <TableCell>{r.isActive ? 'Yes' : 'No'}</TableCell>
                  <TableCell className="text-right">{r._count.includedProducts}</TableCell>
                  <TableCell className="text-right">{r._count.includedCategories}</TableCell>
                  <TableCell className="text-right">{r._count.includedBrands}</TableCell>
                  <TableCell className="text-right">{r._count.excludedCategories}</TableCell>
                  <TableCell className="text-right">{r._count.excludedBrands}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-[220px]">
                    {r.validFrom || r.validUntil ? (
                      <>
                        {fmtDate(r.validFrom?.toISOString() ?? null)}
                        {' → '}
                        {fmtDate(r.validUntil?.toISOString() ?? null)}
                      </>
                    ) : (
                      'Any time'
                    )}
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/promotions/${r.id}`}>Edit</Link>
                    </Button>
                    <PromotionDeleteButton id={r.id} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
