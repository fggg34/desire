'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Trash2, Star } from 'lucide-react'
import { AddReviewButton } from '@/components/admin/reviews/add-review-dialog'
import type { AdminReviewRow } from '@/components/admin/reviews/types'

export type { AdminReviewRow }

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

function Stars({ n }: { n: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${n} of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${i < n ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-amber-200'}`}
          strokeWidth={1.5}
        />
      ))}
    </span>
  )
}

export function ReviewsTable({ reviews: initial }: { reviews: AdminReviewRow[] }) {
  const router = useRouter()
  const [reviews, setReviews] = useState(initial)
  const [pendingDelete, setPendingDelete] = useState<AdminReviewRow | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    setReviews(initial)
  }, [initial])

  async function confirmDelete() {
    if (!pendingDelete) return
    setBusyId(pendingDelete.id)
    try {
      const res = await fetch(`/api/admin/reviews/${pendingDelete.id}`, { method: 'DELETE' })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        alert(data.error || 'Could not delete review')
        return
      }
      setReviews((prev) => prev.filter((r) => r.id !== pendingDelete.id))
      setPendingDelete(null)
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <div className="flex justify-end">
        <AddReviewButton
          onCreated={(review) => setReviews((prev) => [review, ...prev])}
        />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Title</TableHead>
              <TableHead className="max-w-[280px]">Review</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reviews.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                  No reviews yet.
                </TableCell>
              </TableRow>
            ) : (
              reviews.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <Link
                      href={`/admin/products/${r.product.id}`}
                      className="font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      {r.product.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <Link
                        href={`/products/${r.product.slug}`}
                        className="hover:text-foreground"
                        target="_blank"
                        rel="noreferrer"
                      >
                        View on site →
                      </Link>
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm">{r.authorName}</p>
                    {r.user ? (
                      <p className="text-xs text-muted-foreground">{r.user.email}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">Added from admin</p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Stars n={r.rating} />
                  </TableCell>
                  <TableCell className="max-w-[160px] text-sm">
                    {r.title?.trim() || <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="max-w-[280px] text-sm text-muted-foreground">
                    <p className="line-clamp-3 whitespace-pre-wrap">{r.body?.trim() || '—'}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatWhen(r.createdAt)}
                  </TableCell>
                  <TableCell>
                    {r.approved ? (
                      <Badge variant="secondary">Published</Badge>
                    ) : (
                      <Badge variant="outline">Hidden</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      disabled={busyId === r.id}
                      onClick={() => setPendingDelete(r)}
                      aria-label={`Delete review for ${r.product.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!pendingDelete} onOpenChange={() => setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this review?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the review from the storefront.
              {pendingDelete?.user
                ? ' The customer can submit a new review later if you allow it on the product page.'
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
