import { prisma } from '@/lib/prisma'
import { ReviewsTable } from '@/components/admin/reviews/reviews-table'
import type { AdminReviewRow } from '@/components/admin/reviews/types'
import { reviewAuthorName } from '@/lib/review-author'

export const dynamic = 'force-dynamic'

export default async function AdminReviewsPage() {
  let rows: AdminReviewRow[] = []
  let loadError: string | null = null

  try {
    const list = await prisma.productReview.findMany({
      orderBy: { createdAt: 'desc' },
      take: 300,
      include: {
        product: { select: { id: true, name: true, slug: true } },
        user: { select: { email: true, name: true } },
      },
    })
    rows = list.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      approved: r.approved,
      createdAt: r.createdAt.toISOString(),
      authorName: reviewAuthorName(r),
      product: r.product,
      user: r.user,
    }))
  } catch (e) {
    console.error('[admin/reviews]', e)
    loadError =
      'Could not load reviews. If you recently deployed, apply the ProductReview migration on the database, run `npx prisma generate`, and restart the app.'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight">Product reviews</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Customer reviews and admin-added reviews for product pages. Add curated reviews for
          specific products or delete entries you do not want visible.
        </p>
      </div>

      {loadError ? (
        <p className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {loadError}
        </p>
      ) : (
        <ReviewsTable reviews={rows} />
      )}
    </div>
  )
}
