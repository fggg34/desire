import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { getStorefrontUserId } from '@/lib/storefront-session'
import {
  getProductReviewsPayload,
  reviewSaveErrorMessage,
} from '@/lib/product-reviews-payload'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ slug: string }> }

export async function GET(_req: Request, { params }: Params) {
  try {
    const { slug } = await params
    const payload = await getProductReviewsPayload(slug)
    if (!payload) return jsonError('Product not found', 404)
    return NextResponse.json(payload)
  } catch (e) {
    console.error('[reviews] GET', e)
    return jsonError('Could not load reviews.', 500)
  }
}

export async function POST(req: Request, { params }: Params) {
  try {
    const userId = await getStorefrontUserId()
    if (!userId) {
      return jsonError('You must be signed in to leave a review.', 401)
    }

    const { slug } = await params
    const product = await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    })
    if (!product) return jsonError('Product not found', 404)

    const body = (await req.json().catch(() => null)) as
      | { rating?: unknown; title?: unknown; body?: unknown }
      | null
    if (!body) return jsonError('Invalid body')

    const ratingNum = Number(body.rating)
    if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return jsonError('Rating must be between 1 and 5')
    }
    const rating = Math.round(ratingNum)

    const title =
      typeof body.title === 'string' && body.title.trim() !== ''
        ? body.title.trim().slice(0, 120)
        : null
    const bodyText =
      typeof body.body === 'string' && body.body.trim() !== ''
        ? body.body.trim().slice(0, 4000)
        : null

    try {
      await prisma.productReview.upsert({
        where: {
          productId_userId: {
            productId: product.id,
            userId,
          },
        },
        update: { rating, title, body: bodyText },
        create: {
          productId: product.id,
          userId,
          rating,
          title,
          body: bodyText,
        },
      })
    } catch (e) {
      console.error('[reviews] POST upsert', e)
      return jsonError(reviewSaveErrorMessage(e), 500)
    }

    const payload = await getProductReviewsPayload(slug)
    if (!payload) return jsonError('Product not found', 404)
    return NextResponse.json(payload)
  } catch (e) {
    console.error('[reviews] POST', e)
    return jsonError('Could not save your review.', 500)
  }
}
