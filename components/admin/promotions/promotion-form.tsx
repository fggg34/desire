'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import type { Category } from '@/lib/admin/types'

export type ProductOption = { id: string; name: string; slug: string; sku: string | null; isGiftCard?: boolean }

export type BrandOption = { id: string; name: string }

export type PromotionFormInitial = {
  id: string
  name: string
  discountPercent: number
  isActive: boolean
  validFrom: string | null
  validUntil: string | null
  includedProductIds: string[]
  includedCategoryIds: string[]
  includedBrandIds: string[]
  excludedCategoryIds: string[]
  excludedBrandIds: string[]
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fromDatetimeLocalValue(v: string): string | null {
  if (!v.trim()) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

interface PromotionFormProps {
  promotion?: PromotionFormInitial
  categories: Category[]
  brands: BrandOption[]
  products: ProductOption[]
}

export function PromotionForm({ promotion, categories, brands, products }: PromotionFormProps) {
  const router = useRouter()
  const isEditing = !!promotion

  const [name, setName] = useState(promotion?.name ?? '')
  const [discountPercent, setDiscountPercent] = useState(
    promotion != null ? String(promotion.discountPercent) : '10'
  )
  const [isActive, setIsActive] = useState(promotion?.isActive ?? true)
  const [validFromLocal, setValidFromLocal] = useState(toDatetimeLocalValue(promotion?.validFrom ?? null))
  const [validUntilLocal, setValidUntilLocal] = useState(
    toDatetimeLocalValue(promotion?.validUntil ?? null)
  )
  const [search, setSearch] = useState('')
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(
    () => new Set(promotion?.includedProductIds ?? [])
  )
  const [includedCats, setIncludedCats] = useState<Set<string>>(
    () => new Set(promotion?.includedCategoryIds ?? [])
  )
  const [includedBrands, setIncludedBrands] = useState<Set<string>>(
    () => new Set(promotion?.includedBrandIds ?? [])
  )
  const [excludedCats, setExcludedCats] = useState<Set<string>>(
    () => new Set(promotion?.excludedCategoryIds ?? [])
  )
  const [excludedBrands, setExcludedBrands] = useState<Set<string>>(
    () => new Set(promotion?.excludedBrandIds ?? [])
  )

  const categoriesSorted = useMemo(
    () =>
      [...categories].sort((a, b) =>
        (a.pathLabel ?? a.name).localeCompare(b.pathLabel ?? b.name, undefined, {
          sensitivity: 'base',
        })
      ),
    [categories]
  )

  const brandsSorted = useMemo(
    () => [...brands].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })),
    [brands]
  )

  const selectableProductIds = useMemo(
    () => new Set(products.filter((p) => !p.isGiftCard).map((p) => p.id)),
    [products]
  )

  useEffect(() => {
    setSelectedProducts((prev) => {
      const next = new Set([...prev].filter((id) => selectableProductIds.has(id)))
      if (next.size === prev.size) return prev
      return next
    })
  }, [selectableProductIds])

  const filteredProducts = useMemo(() => {
    const nonGift = products.filter((p) => !p.isGiftCard)
    const q = search.trim().toLowerCase()
    if (!q) return nonGift
    return nonGift.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q))
    )
  }, [products, search])

  const toggleInSet = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) => {
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleProduct = (id: string) => toggleInSet(setSelectedProducts, id)

  const selectAllFiltered = () => {
    setSelectedProducts((prev) => {
      const next = new Set(prev)
      for (const p of filteredProducts) next.add(p.id)
      return next
    })
  }

  const clearFiltered = () => {
    setSelectedProducts((prev) => {
      const next = new Set(prev)
      for (const p of filteredProducts) next.delete(p.id)
      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const pct = Math.min(100, Math.max(0, parseFloat(discountPercent) || 0))
    const payload = {
      name: name.trim(),
      discountPercent: pct,
      isActive,
      validFrom: fromDatetimeLocalValue(validFromLocal),
      validUntil: fromDatetimeLocalValue(validUntilLocal),
      includedProductIds: [...selectedProducts],
      includedCategoryIds: [...includedCats],
      includedBrandIds: [...includedBrands],
      excludedCategoryIds: [...excludedCats],
      excludedBrandIds: [...excludedBrands],
    }
    if (!payload.name) {
      alert('Name is required')
      return
    }
    const url = isEditing ? `/api/admin/promotions/${promotion!.id}` : '/api/admin/promotions'
    const method = isEditing ? 'PATCH' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string }
      alert(err.error || 'Could not save promotion')
      return
    }
    router.push('/admin/promotions')
    router.refresh()
  }

  const categoryChecklist = (selected: Set<string>, onToggle: (id: string) => void) => (
    <ScrollArea className="h-[220px] rounded-md border p-3">
      <div className="space-y-3">
        {categoriesSorted.map((c) => (
          <label
            key={c.id}
            className="flex cursor-pointer items-start gap-2 text-sm leading-tight"
          >
            <Checkbox
              checked={selected.has(c.id)}
              onCheckedChange={() => onToggle(c.id)}
            />
            <span>{c.pathLabel ?? c.name}</span>
          </label>
        ))}
      </div>
    </ScrollArea>
  )

  const brandChecklist = (selected: Set<string>, onToggle: (id: string) => void) => (
    <ScrollArea className="h-[220px] rounded-md border p-3">
      <div className="space-y-3">
        {brandsSorted.map((b) => (
          <label
            key={b.id}
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <Checkbox checked={selected.has(b.id)} onCheckedChange={() => onToggle(b.id)} />
            <span>{b.name}</span>
          </label>
        ))}
      </div>
    </ScrollArea>
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button type="button" variant="ghost" className="gap-2" asChild>
          <Link href="/admin/promotions">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" asChild>
            <Link href="/admin/promotions">Cancel</Link>
          </Button>
          <Button type="submit">{isEditing ? 'Save promotion' : 'Create promotion'}</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="promo-name">Name</Label>
            <Input
              id="promo-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Summer sale"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="promo-pct">Discount %</Label>
              <Input
                id="promo-pct"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
              />
            </div>
            <div className="flex items-end gap-2 pb-2">
              <Switch id="promo-active" checked={isActive} onCheckedChange={setIsActive} />
              <Label htmlFor="promo-active" className="cursor-pointer">
                Active
              </Label>
            </div>
          </div>
          <Separator />
          <p className="text-sm text-muted-foreground">
            Optional window: leave blank for no date limit. Times use your browser&apos;s local timezone.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="valid-from">Valid from</Label>
              <Input
                id="valid-from"
                type="datetime-local"
                value={validFromLocal}
                onChange={(e) => setValidFromLocal(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="valid-until">Valid until</Label>
              <Input
                id="valid-until"
                type="datetime-local"
                value={validUntilLocal}
                onChange={(e) => setValidUntilLocal(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Include categories</CardTitle>
            <p className="text-sm font-normal text-muted-foreground">
              All products in any of these categories get the discount (unless excluded below).
            </p>
          </CardHeader>
          <CardContent>
            {categoryChecklist(includedCats, (id) => toggleInSet(setIncludedCats, id))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Include brands</CardTitle>
            <p className="text-sm font-normal text-muted-foreground">
              All products from these brands get the discount (unless excluded below).
            </p>
          </CardHeader>
          <CardContent>
            {brandChecklist(includedBrands, (id) => toggleInSet(setIncludedBrands, id))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Exclude categories</CardTitle>
            <p className="text-sm font-normal text-muted-foreground">
              Products in these categories never get this promotion, even if listed or matched by brand.
            </p>
          </CardHeader>
          <CardContent>
            {categoryChecklist(excludedCats, (id) => toggleInSet(setExcludedCats, id))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Exclude brands</CardTitle>
            <p className="text-sm font-normal text-muted-foreground">
              Products from these brands never get this promotion.
            </p>
          </CardHeader>
          <CardContent>
            {brandChecklist(excludedBrands, (id) => toggleInSet(setExcludedBrands, id))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Include specific products</CardTitle>
          <p className="text-sm font-normal text-muted-foreground">
            Optional: add individual SKUs. Combine with category/brand includes as needed. Gift-card
            products are not listed here and cannot be targeted by promotions. {selectedProducts.size}{' '}
            selected.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search by name, slug, or SKU…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-md"
            />
            <Button type="button" variant="secondary" size="sm" onClick={selectAllFiltered}>
              Add all in filter
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={clearFiltered}>
              Remove all in filter
            </Button>
          </div>
          <ScrollArea className="h-[min(420px,50vh)] rounded-md border">
            <div className="divide-y p-2">
              {filteredProducts.map((p) => (
                <label
                  key={p.id}
                  className="flex cursor-pointer items-center gap-3 px-2 py-2 text-sm hover:bg-muted/50"
                >
                  <Checkbox
                    checked={selectedProducts.has(p.id)}
                    onCheckedChange={() => toggleProduct(p.id)}
                  />
                  <span className="min-w-0 flex-1 font-medium">{p.name}</span>
                  <span className="hidden text-xs text-muted-foreground sm:inline">{p.slug}</span>
                  {p.sku ? (
                    <span className="text-xs text-muted-foreground">{p.sku}</span>
                  ) : null}
                </label>
              ))}
              {filteredProducts.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">No products match.</p>
              ) : null}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </form>
  )
}
