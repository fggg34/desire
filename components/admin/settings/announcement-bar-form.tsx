'use client'

import { useState } from 'react'
import { Plus, Trash2, GripVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { AnnouncementItem } from '@/lib/site-settings'

type Row = AnnouncementItem & { id: string }

let rowCounter = 0
function newRow(seed: Partial<AnnouncementItem> = {}): Row {
  rowCounter += 1
  return {
    id: `a_${Date.now()}_${rowCounter}`,
    text: seed.text ?? '',
    href: seed.href ?? '',
  }
}

export function AnnouncementBarForm({
  initialItems,
}: {
  initialItems: AnnouncementItem[]
}) {
  const [rows, setRows] = useState<Row[]>(
    initialItems.length > 0
      ? initialItems.map((item) => newRow(item))
      : [newRow()]
  )
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const update = (id: string, patch: Partial<Row>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  const remove = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id))
  }

  const add = () => {
    setRows((prev) => [...prev, newRow()])
  }

  const move = (id: string, dir: -1 | 1) => {
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === id)
      const target = idx + dir
      if (idx < 0 || target < 0 || target >= prev.length) return prev
      const copy = prev.slice()
      ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
      return copy
    })
  }

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const payload = rows
      .map((r) => ({
        text: r.text.trim(),
        href: r.href?.trim() || undefined,
      }))
      .filter((r) => r.text.length > 0)

    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ announcements: payload }),
    })
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      setError(j.error ?? 'Save failed')
      return
    }
    const data = (await res.json()) as { announcements?: AnnouncementItem[] }
    const next = (data.announcements ?? []).map((item) => newRow(item))
    setRows(next.length > 0 ? next : [newRow()])
    setMessage('Announcements saved.')
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle className="text-base">Announcement bar</CardTitle>
        <CardDescription>
          Rotating messages shown in the brown strip at the top of every page. Leave the URL empty
          for a non-clickable announcement.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-3">
          {rows.map((row, idx) => (
            <div
              key={row.id}
              className="flex gap-2 rounded-md border bg-muted/20 p-3 sm:gap-3"
            >
              <div className="flex flex-col items-center gap-1 pt-1 text-muted-foreground">
                <GripVertical className="h-4 w-4" />
                <div className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => move(row.id, -1)}
                    disabled={idx === 0}
                    className="px-1 text-[10px] uppercase tracking-wider disabled:opacity-30"
                    aria-label="Move up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => move(row.id, 1)}
                    disabled={idx === rows.length - 1}
                    className="px-1 text-[10px] uppercase tracking-wider disabled:opacity-30"
                    aria-label="Move down"
                  >
                    ↓
                  </button>
                </div>
              </div>
              <div className="grid flex-1 gap-3 sm:grid-cols-[2fr_1fr]">
                <div className="space-y-1.5">
                  <Label htmlFor={`text-${row.id}`} className="text-xs">
                    Text
                  </Label>
                  <Input
                    id={`text-${row.id}`}
                    value={row.text}
                    onChange={(e) => update(row.id, { text: e.target.value })}
                    placeholder="FREE SHIPPING ON ORDERS OVER $100."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`href-${row.id}`} className="text-xs">
                    URL (optional)
                  </Label>
                  <Input
                    id={`href-${row.id}`}
                    value={row.href ?? ''}
                    onChange={(e) => update(row.id, { href: e.target.value })}
                    placeholder="/shop?on-sale=1"
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="self-start text-muted-foreground hover:text-destructive"
                onClick={() => remove(row.id)}
                aria-label="Remove announcement"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}

          <Button type="button" variant="outline" size="sm" onClick={add} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            Add announcement
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t pt-4">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save announcements'}
          </Button>
          {message && <span className="text-sm text-green-600">{message}</span>}
          {error && <span className="text-sm text-destructive">{error}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
