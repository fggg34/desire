import { prisma } from '@/lib/prisma'
import { getStorefrontUserId } from '@/lib/storefront-session'
import { reviewAuthorName } from '@/lib/review-author'

export type PublicProductReview = {
  id: string
  rating: number
  title: string | null
  body: string | null
  authorName: string
  createdAt: string
  isOwn: boolean
}

export type ProductReviewsPayload = {
  reviews: PublicProductReview[]
  count: number
  average: number | null
  canSubmit: boolean
  alreadyReviewed: boolean
  signedIn: boolean
  reviewsUnavailable?: boolean
}

export function isMissingReviewsTableError(e: unknown): boolean {
  const msg =
    e && typeof e === 'object' && 'message' in e
      ? String((e as { message: unknown }).message)
      : ''
  const code =
    e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
  if (code === 'P2021' || code === 'P2010') return true
  if (
    /doesn't exist|does not exist|Unknown table|42S02|relation.*does not exist/i.test(msg)
  ) {
    return true
  }
  return false
}

export function reviewSaveErrorMessage(e: unknown): string {
  if (isMissingReviewsTableError(e)) {
    return (
      'The reviews table is not in the database yet. On the server, apply the migration ' +
      '`20260419160000_product_review` (SQL in prisma/migrations/…/migration.sql), run ' +
      '`npx prisma generate`, then restart the Node app.'
    )
  }
  return 'Could not save your review. Please try again in a moment.'
}

export async function getProductReviewsPayload(
  slug: string
): Promise<ProductReviewsPayload | null> {
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { id: true },
  })
  if (!product) return null

  const userId = await getStorefrontUserId()

  let reviews
  try {
    reviews = await prisma.productReview.findMany({
      where: { productId: product.id, approved: true },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, name: true, email: true } } },
    })
  } catch (e) {
    console.error('[reviews] load findMany', e)
    if (isMissingReviewsTableError(e)) {
      return {
        reviews: [],
        count: 0,
        average: null,
        canSubmit: false,
        alreadyReviewed: false,
        signedIn: Boolean(userId),
        reviewsUnavailable: true,
      }
    }
    throw e
  }

  const mapped: PublicProductReview[] = reviews.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    authorName: reviewAuthorName(r),
    createdAt: r.createdAt.toISOString(),
    isOwn: userId != null && r.userId != null && userId === r.userId,
  }))

  const count = mapped.length
  const average =
    count > 0
      ? Math.round((mapped.reduce((sum, r) => sum + r.rating, 0) / count) * 10) / 10
      : null

  const alreadyReviewed = userId != null && reviews.some((r) => r.userId === userId)

  return {
    reviews: mapped,
    count,
    average,
    canSubmit: Boolean(userId) && !alreadyReviewed,
    alreadyReviewed,
    signedIn: Boolean(userId),
  }
}
