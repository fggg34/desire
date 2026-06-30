'use client'

import { useEffect, useState } from 'react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Checkbox } from '@/components/ui/checkbox'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { parseCouponBrandIds } from '@/lib/coupon-brand-rules'

export type CouponRow = {
  id: string
  code: string
  discountPercent: number
  expiryDate: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  includedBrandIds?: unknown
  excludedBrandIds?: unknown
}

type BrandOption = { id: string; name: string }

function scopeLabel(c: CouponRow): string {
  const inc = parseCouponBrandIds(c.includedBrandIds)
  const exc = parseCouponBrandIds(c.excludedBrandIds)
  if (inc.length) return `${inc.length} brand(s) only`
  if (exc.length) return `Excludes ${exc.length}`
  return 'All brands'
}

function toDateInput(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

export function CouponsManager({ initial }: { initial: CouponRow[] }) {
  const router = useRouter()
  const [coupons, setCoupons] = useState(initial)
  const [brands, setBrands] = useState<BrandOption[]>([])
  useEffect(() => {
    setCoupons(initial)
  }, [initial])

  useEffect(() => {
    void fetch('/api/admin/brands')
      .then((r) => r.json())
      .then((list: BrandOption[]) => {
        if (Array.isArray(list)) setBrands(list.map((b) => ({ id: b.id, name: b.name })))
      })
      .catch(() => setBrands([]))
  }, [])

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<CouponRow | null>(null)
  const [code, setCode] = useState('')
  const [discountPercent, setDiscountPercent] = useState('10')
  const [expiryDate, setExpiryDate] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [includedIds, setIncludedIds] = useState<string[]>([])
  const [excludedIds, setExcludedIds] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  function resetForm() {
    setEditing(null)
    setCode('')
    setDiscountPercent('10')
    setExpiryDate('')
    setIsActive(true)
    setIncludedIds([])
    setExcludedIds([])
  }

  function openNew() {
    resetForm()
    const d = new Date()
    d.setMonth(d.getMonth() + 1)
    setExpiryDate(d.toISOString().slice(0, 10))
    setOpen(true)
  }

  function openEdit(c: CouponRow) {
    setEditing(c)
    setCode(c.code)
    setDiscountPercent(String(c.discountPercent))
    setExpiryDate(toDateInput(c.expiryDate))
    setIsActive(c.isActive)
    setIncludedIds(parseCouponBrandIds(c.includedBrandIds))
    setExcludedIds(parseCouponBrandIds(c.excludedBrandIds))
    setOpen(true)
  }

  function toggleIncluded(id: string) {
    setIncludedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function toggleExcluded(id: string) {
    setExcludedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function save() {
    setSaving(true)
    const payload = {
      code: code.trim().toUpperCase(),
      discountPercent: parseFloat(discountPercent),
      expiryDate: new Date(expiryDate + 'T12:00:00').toISOString(),
      isActive,
      includedBrandIds: includedIds,
      excludedBrandIds: excludedIds,
    }
    const url = editing ? `/api/admin/coupons/${editing.id}` : '/api/admin/coupons'
    const method = editing ? 'PATCH' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    setSaving(false)
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string }
      alert(err.error || 'Could not save')
      return
    }
    setOpen(false)
    resetForm()
    router.refresh()
    const list = await fetch('/api/admin/coupons').then((r) => r.json())
    setCoupons(
      (
        list as {
          id: string
          code: string
          discountPercent: number
          expiryDate: string
          isActive: boolean
          createdAt: string
          updatedAt: string
          includedBrandIds?: unknown
          excludedBrandIds?: unknown
        }[]
      ).map((x) => ({
        ...x,
        expiryDate: typeof x.expiryDate === 'string' ? x.expiryDate : new Date(x.expiryDate).toISOString(),
        createdAt: typeof x.createdAt === 'string' ? x.createdAt : new Date(x.createdAt).toISOString(),
        updatedAt: typeof x.updatedAt === 'string' ? x.updatedAt : new Date(x.updatedAt).toISOString(),
      }))
    )
  }

  async function remove(id: string) {
    if (!window.confirm('Delete this coupon?')) return
    const res = await fetch(`/api/admin/coupons/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      alert('Could not delete')
      return
    }
    setCoupons((prev) => prev.filter((c) => c.id !== id))
  }

  return (
    <div className="space-y-6">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit coupon' : 'New coupon'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="c-code">Code</Label>
              <Input
                id="c-code"
                className="font-mono uppercase"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="SAVE10"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-pct">Discount %</Label>
              <Input
                id="c-pct"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-exp">Expiry date</Label>
              <Input
                id="c-exp"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch id="c-act" checked={isActive} onCheckedChange={setIsActive} />
              <Label htmlFor="c-act">Active</Label>
            </div>

            <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3">
              <p className="text-sm font-medium">Brand scope</p>
              <p className="text-xs text-muted-foreground">
                Leave both lists empty to apply the coupon to the whole cart. If you select brands under
                &quot;Only apply to&quot;, the discount counts only toward those brands (ignore exclusions).
                Otherwise use &quot;Exclude&quot; to block specific brands.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-xs">Only apply to</Label>
                  <ScrollArea className="h-[140px] rounded border border-border bg-background p-2">
                    {brands.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No brands in catalogue.</p>
                    ) : (
                      <ul className="space-y-2">
                        {brands.map((b) => (
                          <li key={`inc-${b.id}`} className="flex items-center gap-2">
                            <Checkbox
                              id={`inc-${b.id}`}
                              checked={includedIds.includes(b.id)}
                              onCheckedChange={() => toggleIncluded(b.id)}
                            />
                            <label htmlFor={`inc-${b.id}`} className="cursor-pointer text-sm leading-none">
                              {b.name}
                            </label>
                          </li>
                        ))}
                      </ul>
                    )}
                  </ScrollArea>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Exclude brands</Label>
                  <ScrollArea className="h-[140px] rounded border border-border bg-background p-2">
                    {brands.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No brands in catalogue.</p>
                    ) : (
                      <ul className="space-y-2">
                        {brands.map((b) => (
                          <li key={`exc-${b.id}`} className="flex items-center gap-2">
                            <Checkbox
                              id={`exc-${b.id}`}
                              checked={excludedIds.includes(b.id)}
                              onCheckedChange={() => toggleExcluded(b.id)}
                            />
                            <label htmlFor={`exc-${b.id}`} className="cursor-pointer text-sm leading-none">
                              {b.name}
                            </label>
                          </li>
                        ))}
                      </ul>
                    )}
                  </ScrollArea>
                </div>
              </div>
            </div>

            <Button className="w-full" disabled={saving || !code.trim() || !expiryDate} onClick={() => void save()}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <p className="text-sm text-muted-foreground max-w-xl">
          Order-level discount codes apply to the merchandise subtotal at checkout (after product promos). You can
          limit a code to certain brands or exclude brands; otherwise it applies store-wide.
        </p>
        <Button type="button" className="shrink-0" onClick={openNew}>
          <Plus className="mr-2 h-4 w-4" />
          New coupon
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>% Off</TableHead>
              <TableHead>Brands</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[120px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {coupons.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No coupons yet.
                </TableCell>
              </TableRow>
            ) : (
              coupons.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono font-medium">{c.code}</TableCell>
                  <TableCell>{c.discountPercent}%</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{scopeLabel(c)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(c.expiryDate).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    {c.isActive ? (
                      <Badge variant="secondary">Active</Badge>
                    ) : (
                      <Badge variant="outline">Inactive</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button type="button" variant="ghost" size="icon" onClick={() => openEdit(c)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => void remove(c.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
