import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { jsonError } from '@/lib/api-helpers'
import { prisma } from '@/lib/prisma'
import { reviewAuthorName } from '@/lib/review-author'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const productId = typeof body.productId === 'string' ? body.productId.trim() : ''
  const authorName = typeof body.authorName === 'string' ? body.authorName.trim() : ''
  if (!productId) return jsonError('Product is required')
  if (!authorName) return jsonError('Author name is required')

  const ratingNum = Number(body.rating)
  if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return jsonError('Rating must be between 1 and 5')
  }
  const rating = Math.round(ratingNum)

  const title =
    typeof body.title === 'string' && body.title.trim() !== ''
      ? body.title.trim().slice(0, 120)
      : null
  const reviewBody =
    typeof body.body === 'string' && body.body.trim() !== ''
      ? body.body.trim().slice(0, 4000)
      : null
  const approved = body.approved !== false

  let createdAt: Date | undefined
  if (typeof body.createdAt === 'string' && body.createdAt.trim()) {
    const parsed = new Date(body.createdAt)
    if (Number.isNaN(parsed.getTime())) return jsonError('Invalid review date')
    createdAt = parsed
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, slug: true },
  })
  if (!product) return jsonError('Product not found', 404)

  try {
    const review = await prisma.productReview.create({
      data: {
        productId: product.id,
        authorName,
        rating,
        title,
        body: reviewBody,
        approved,
        ...(createdAt ? { createdAt } : {}),
      },
      include: {
        product: { select: { id: true, name: true, slug: true } },
        user: { select: { email: true, name: true } },
      },
    })

    revalidatePath('/admin/reviews')
    revalidatePath(`/products/${product.slug}`)

    return NextResponse.json({
      ok: true,
      review: {
        id: review.id,
        rating: review.rating,
        title: review.title,
        body: review.body,
        approved: review.approved,
        createdAt: review.createdAt.toISOString(),
        authorName: reviewAuthorName(review),
        product: review.product,
        user: review.user,
      },
    })
  } catch (e) {
    console.error('[admin/reviews] POST', e)
    return jsonError('Could not create review', 500)
  }
}
