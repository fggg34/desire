export type AdminReviewRow = {
  id: string
  rating: number
  title: string | null
  body: string | null
  approved: boolean
  createdAt: string
  authorName: string
  product: { id: string; name: string; slug: string }
  user: { email: string; name: string | null } | null
}
