'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Star } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/use-t'
import type { ProductReviewsPayload } from '@/lib/product-reviews-payload'

/** Classic rating gold — filled stars read clearly on light PDP backgrounds. */
const REVIEW_STAR_FILLED = 'fill-amber-400 text-amber-400'
const REVIEW_STAR_EMPTY = 'fill-transparent text-amber-200'
const REVIEW_STAR_HALF = 'fill-amber-400/45 text-amber-400'

type Props = {
  productSlug: string
  /** Server-rendered reviews so the summary and list appear on first paint. */
  initialData?: ProductReviewsPayload
  /** Optional callback so the parent header can refresh its summary when a review is saved. */
  onSummaryChange?: (summary: { average: number | null; count: number }) => void
}

const EMPTY: ProductReviewsPayload = {
  reviews: [],
  count: 0,
  average: null,
  canSubmit: false,
  alreadyReviewed: false,
  signedIn: false,
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

export function ProductReviews({ productSlug, initialData, onSummaryChange }: Props) {
  const t = useT()
  const { status: sessionStatus } = useSession()
  const clientSignedIn = sessionStatus === 'authenticated'
  const sessionInitialized = useRef(false)

  const [data, setData] = useState<ProductReviewsPayload>(initialData ?? EMPTY)
  const [loading, setLoading] = useState(!initialData)
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true)
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(productSlug)}/reviews`, {
          cache: 'no-store',
          credentials: 'include',
        })
        if (!res.ok) throw new Error('Failed to load reviews')
        const json = (await res.json()) as ProductReviewsPayload
        setData(json)
        onSummaryChange?.({ average: json.average, count: json.count })
      } catch {
        if (!opts?.silent) setData(EMPTY)
      } finally {
        if (!opts?.silent) setLoading(false)
      }
    },
    [productSlug, onSummaryChange]
  )

  useEffect(() => {
    if (initialData) return
    void load()
  }, [initialData, load])

  // Re-fetch when auth session changes so the review form appears/disappears.
  useEffect(() => {
    if (sessionStatus === 'loading') return
    if (!sessionInitialized.current) {
      sessionInitialized.current = true
      return
    }
    void load({ silent: Boolean(initialData) })
  }, [sessionStatus, initialData, load])

  // The server response is the source of truth, but fall back to the client
  // session when the cookie didn't reach the API (edge cases behind proxies).
  const effectiveSignedIn = data.signedIn || clientSignedIn
  const effectiveCanSubmit =
    !data.reviewsUnavailable &&
    (data.canSubmit || (clientSignedIn && !data.alreadyReviewed))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    if (rating < 1) {
      setError(t('sf.pdp.reviews_error_select_rating'))
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(productSlug)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ rating, title, body }),
      })
      if (res.status === 401) {
        setError(t('sf.pdp.reviews_error_session'))
        return
      }
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        setError((json && typeof json.error === 'string' && json.error) || t('sf.pdp.reviews_error_save'))
        return
      }
      if (json) {
        setData(json as ProductReviewsPayload)
        onSummaryChange?.({
          average: (json as ProductReviewsPayload).average,
          count: (json as ProductReviewsPayload).count,
        })
      }
      setSuccess(true)
      setTitle('')
      setBody('')
      setRating(0)
    } catch {
      setError(t('sf.pdp.reviews_error_generic'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8 pb-2">
      <ReviewSummary average={data.average} count={data.count} loading={loading} t={t} />

      {data.reviewsUnavailable && (
        <p className="border border-amber-600/30 bg-amber-600/10 px-5 py-4 text-[12px] leading-relaxed text-foreground/90">
          Reviews are not available on this server yet: the database table is missing.
          Apply the Prisma migration{' '}
          <code className="rounded bg-background/80 px-1 py-0.5 text-[11px]">
            20260419160000_product_review
          </code>{' '}
          (SQL in <code className="text-[11px]">prisma/migrations/</code>), then run{' '}
          <code className="text-[11px]">npx prisma generate</code> and restart the app.
        </p>
      )}

      {effectiveSignedIn ? (
        effectiveCanSubmit ? (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 border border-foreground/10 bg-[#faf7f0] p-5 md:p-6"
          >
            <p className="text-[11px] uppercase tracking-[0.28em] font-semibold text-foreground">
              {t('sf.pdp.reviews_leave_heading')}
            </p>

            <div>
              <label className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                {t('sf.pdp.reviews_your_rating')}
              </label>
              <div
                className="mt-2 flex items-center gap-1"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    onMouseEnter={() => setHoverRating(n)}
                    aria-label={t('sf.pdp.reviews_rate_stars_aria').replace('{n}', String(n))}
                    className="p-1"
                  >
                    <Star
                      size={22}
                      strokeWidth={1.3}
                      className={cn(
                        'transition-colors',
                        (hoverRating || rating) >= n ? REVIEW_STAR_FILLED : REVIEW_STAR_EMPTY
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="review-title"
                className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground"
              >
                {t('sf.pdp.reviews_title_optional')}
              </label>
              <input
                id="review-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                className="mt-2 w-full border border-foreground/20 bg-background px-4 py-2.5 text-[13px] outline-none transition-colors focus:border-foreground"
                placeholder={t('sf.pdp.reviews_title_placeholder')}
              />
            </div>

            <div>
              <label
                htmlFor="review-body"
                className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground"
              >
                {t('sf.pdp.reviews_body_label')}
              </label>
              <textarea
                id="review-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                maxLength={4000}
                className="mt-2 w-full resize-y border border-foreground/20 bg-background px-4 py-2.5 text-[13px] leading-relaxed outline-none transition-colors focus:border-foreground"
                placeholder={t('sf.pdp.reviews_body_placeholder')}
              />
            </div>

            {error && (
              <p className="text-[12px] text-red-600">{error}</p>
            )}
            {success && (
              <p className="text-[12px] text-foreground/80">
                {t('sf.pdp.reviews_thank_published')}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center border border-foreground bg-foreground px-6 py-3 text-[11px] uppercase tracking-[0.28em] font-semibold text-background transition-colors hover:bg-background hover:text-foreground disabled:opacity-60"
            >
              {submitting ? t('sf.pdp.reviews_saving') : t('sf.pdp.reviews_publish')}
            </button>
          </form>
        ) : data.alreadyReviewed ? (
          <p className="border border-foreground/10 bg-[#faf7f0] px-5 py-4 text-[12px] text-foreground/70">
            {t('sf.pdp.reviews_already_submitted')}
          </p>
        ) : null
      ) : (
        <p className="border border-foreground/10 bg-[#faf7f0] px-5 py-4 text-[12px] text-foreground/70">
          <Link href="/login" className="underline underline-offset-4 hover:opacity-75">
            {t('sf.auth.sign_in_link')}
          </Link>{' '}
          {t('sf.pdp.reviews_sign_in_hint')}
        </p>
      )}

      <div>
        <p className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
          {data.count === 0
            ? t('sf.pdp.reviews_list_heading_none')
            : `${data.count} ${data.count === 1 ? t('sf.pdp.review_noun_singular') : t('sf.pdp.review_noun_plural')}`}
        </p>

        {data.reviews.length > 0 && (
          <ul className="mt-4 divide-y divide-foreground/10 border-t border-foreground/10">
            {data.reviews.map((r) => (
              <li key={r.id} className="py-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <StarRow
                      rating={r.rating}
                      size={13}
                      ariaLabel={t('sf.pdp.stars_aria_out_of_five').replace(
                        '{rating}',
                        String(r.rating)
                      )}
                    />
                    {r.title?.trim() && (
                      <p className="font-serif text-[14px] text-foreground">
                        {r.title}
                      </p>
                    )}
                  </div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                    {formatDate(r.createdAt)}
                  </p>
                </div>
                {r.body?.trim() && (
                  <p className="mt-2 text-[13px] leading-relaxed text-foreground/80">
                    {r.body}
                  </p>
                )}
                <p className="mt-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                  — {r.authorName}
                  {r.isOwn && (
                    <span className="ml-2 text-foreground/60">{t('sf.pdp.reviews_your_badge')}</span>
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function StarRow({
  rating,
  size = 14,
  className,
  ariaLabel,
}: {
  rating: number
  size?: number
  className?: string
  /** Accessible label; defaults to English “out of 5 stars”. */
  ariaLabel?: string
}) {
  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      aria-label={ariaLabel ?? `${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = rating >= n
        const half = !filled && rating >= n - 0.5
        return (
          <Star
            key={n}
            size={size}
            strokeWidth={1.3}
            className={cn(
              filled ? REVIEW_STAR_FILLED : half ? REVIEW_STAR_HALF : REVIEW_STAR_EMPTY
            )}
          />
        )
      })}
    </span>
  )
}

function ReviewSummary({
  average,
  count,
  loading,
  t,
}: {
  average: number | null
  count: number
  loading: boolean
  t: (key: string) => string
}) {
  if (loading) {
    return (
      <div className="h-5 w-32 animate-pulse bg-foreground/5" aria-hidden />
    )
  }
  if (count === 0 || average == null) {
    return (
      <p className="text-[12px] text-foreground/70">
        {t('sf.pdp.reviews_summary_invite')}
      </p>
    )
  }
  return (
    <div className="flex items-center gap-3">
      <StarRow
        rating={average}
        size={15}
        ariaLabel={t('sf.pdp.stars_aria_out_of_five').replace('{rating}', average.toFixed(1))}
      />
      <p className="text-[12px] text-foreground/80">
        <span className="font-medium">{average.toFixed(1)}</span>{' '}
        <span className="text-muted-foreground">{t('sf.pdp.reviews_out_of_five')}</span>
      </p>
      <span aria-hidden className="text-foreground/30">·</span>
      <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
        {count}{' '}
        {count === 1 ? t('sf.pdp.review_noun_singular') : t('sf.pdp.review_noun_plural')}
      </p>
    </div>
  )
}
