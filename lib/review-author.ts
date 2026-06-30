export const INTERNAL_REVIEW_EMAIL_DOMAIN = 'reviews.internal.dimocenter'

export function isInternalReviewUserEmail(email: string | null | undefined): boolean {
  if (!email) return false
  return email.toLowerCase().endsWith(`@${INTERNAL_REVIEW_EMAIL_DOMAIN}`)
}

export function reviewAuthorName(review: {
  authorName?: string | null
  user?: { name: string | null; email: string } | null
}): string {
  const stored = review.authorName?.trim()
  if (stored) return stored
  if (review.user) {
    const fallback = review.user.email?.split('@')[0] ?? 'Customer'
    return (review.user.name ?? fallback).trim() || 'Customer'
  }
  return 'Customer'
}
