'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import type { AdminReviewRow } from '@/components/admin/reviews/types'

type ProductOption = {
  id: string
  name: string
  slug: string
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (review: AdminReviewRow) => void
}

export function AddReviewDialog({ open, onOpenChange, onCreated }: Props) {
  const router = useRouter()
  const [products, setProducts] = useState<ProductOption[]>([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [productSearch, setProductSearch] = useState('')
  const [productId, setProductId] = useState('')
  const [authorName, setAuthorName] = useState('')
  const [rating, setRating] = useState('5')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [reviewDate, setReviewDate] = useState('')
  const [published, setPublished] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoadingProducts(true)
    fetch('/api/admin/products', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : []))
      .then((rows: { id: string; name: string; slug: string }[]) => {
        setProducts(
          rows
            .map((p) => ({ id: p.id, name: p.name, slug: p.slug }))
            .sort((a, b) => a.name.localeCompare(b.name))
        )
      })
      .catch(() => setProducts([]))
      .finally(() => setLoadingProducts(false))
  }, [open])

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    if (!q) return products
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)
    )
  }, [products, productSearch])

  function resetForm() {
    setProductSearch('')
    setProductId('')
    setAuthorName('')
    setRating('5')
    setTitle('')
    setBody('')
    setReviewDate('')
    setPublished(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!productId) {
      alert('Select a product')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          authorName,
          rating: Number(rating),
          title,
          body,
          approved: published,
          ...(reviewDate.trim() ? { createdAt: new Date(reviewDate).toISOString() } : {}),
        }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        error?: string
        review?: AdminReviewRow
      }
      if (!res.ok || !data.review) {
        alert(data.error || 'Could not create review')
        return
      }
      onCreated(data.review)
      resetForm()
      onOpenChange(false)
      router.refresh()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) resetForm()
        onOpenChange(next)
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add product review</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="review-product-search">Product</Label>
            <Input
              id="review-product-search"
              placeholder="Search products…"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              disabled={loadingProducts}
            />
            <Select value={productId || undefined} onValueChange={setProductId}>
              <SelectTrigger id="review-product">
                <SelectValue placeholder={loadingProducts ? 'Loading products…' : 'Select product'} />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {filteredProducts.length === 0 ? (
                  <SelectItem value="__none" disabled>
                    No products found
                  </SelectItem>
                ) : (
                  filteredProducts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="review-author">Author name</Label>
            <Input
              id="review-author"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="e.g. Ana K."
              required
            />
            <p className="text-xs text-muted-foreground">
              Display name only — this does not create a customer account.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="review-rating">Rating</Label>
            <Select value={rating} onValueChange={setRating}>
              <SelectTrigger id="review-rating">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[5, 4, 3, 2, 1].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} star{n === 1 ? '' : 's'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="review-title">Title (optional)</Label>
            <Input
              id="review-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="review-body">Review (optional)</Label>
            <Textarea
              id="review-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              maxLength={4000}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="review-date">Date (optional)</Label>
            <Input
              id="review-date"
              type="datetime-local"
              value={reviewDate}
              onChange={(e) => setReviewDate(e.target.value)}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={published} onCheckedChange={(v) => setPublished(v === true)} />
            Publish on storefront
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Add review'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AddReviewButton({
  onCreated,
}: {
  onCreated: (review: AdminReviewRow) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        Add review
      </Button>
      <AddReviewDialog open={open} onOpenChange={setOpen} onCreated={onCreated} />
    </>
  )
}
