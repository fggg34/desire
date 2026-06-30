'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { FirstOrderExclusions } from '@/lib/first-order-exclusions'

type BrandOption = { id: string; name: string }

export function FirstOrderExclusionsForm({
  initialExclusions,
  brands,
}: {
  initialExclusions: FirstOrderExclusions
  brands: BrandOption[]
}) {
  const [excludedBrandIds, setExcludedBrandIds] = useState<Set<string>>(
    () => new Set(initialExclusions.excludedBrandIds)
  )
  const [slugText, setSlugText] = useState(() =>
    initialExclusions.excludedProductSlugs.join('\n')
  )
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const sortedBrands = useMemo(
    () => [...brands].sort((a, b) => a.name.localeCompare(b.name)),
    [brands]
  )

  const toggleBrand = (id: string) => {
    setExcludedBrandIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const slugs = slugText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstOrderExclusions: {
            excludedBrandIds: [...excludedBrandIds],
            excludedProductSlugs: slugs,
          },
        }),
      })
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null
        setError(j?.error ?? 'Could not save')
        return
      }
      const data = (await res.json()) as { firstOrderExclusions?: FirstOrderExclusions }
      if (data.firstOrderExclusions) {
        setExcludedBrandIds(new Set(data.firstOrderExclusions.excludedBrandIds))
        setSlugText(data.firstOrderExclusions.excludedProductSlugs.join('\n'))
      }
      setMessage('First-order discount exclusions saved.')
    } catch {
      setError('Could not save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="text-base">First-order 10% discount — exclusions</CardTitle>
        <CardDescription>
          Gift cards are never discounted. Here you can also exclude entire brands or specific
          products (by storefront slug) from the welcome discount. Checkout and order totals use the
          same rules.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label>Excluded brands</Label>
          {sortedBrands.length === 0 ? (
            <p className="text-sm text-muted-foreground">No brands in the catalog yet.</p>
          ) : (
            <div className="max-h-56 space-y-2 overflow-y-auto rounded-md border p-3">
              {sortedBrands.map((b) => (
                <label key={b.id} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-input"
                    checked={excludedBrandIds.has(b.id)}
                    onChange={() => toggleBrand(b.id)}
                  />
                  <span>{b.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="fo-excluded-slugs">Excluded product slugs</Label>
          <Textarea
            id="fo-excluded-slugs"
            rows={5}
            placeholder={'one slug per line, e.g.\nmaison-soleil-noir-75ml'}
            value={slugText}
            onChange={(e) => setSlugText(e.target.value)}
            className="font-mono text-xs"
          />
          <p className="text-xs text-muted-foreground">
            Use the same slug as in the product URL (<code className="rounded bg-muted px-1">/product/…</code>
            ).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save exclusions'}
          </Button>
          {message && <span className="text-sm text-green-600">{message}</span>}
          {error && <span className="text-sm text-destructive">{error}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
