'use client'

import { useCallback, useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  type StringCatalogEntry,
  SUPPORTED_LOCALES,
  type AppLocale,
} from '@/lib/i18n/string-catalog'

type Row = { id: string; key: string; locale: string; value: string }

type Props = {
  catalog: StringCatalogEntry[]
  initialRows: Row[]
}

function rowMap(rows: Row[]): Map<string, string> {
  const m = new Map<string, string>()
  for (const r of rows) {
    m.set(`${r.key}::${r.locale}`, r.value)
  }
  return m
}

function buildInitialState(catalog: StringCatalogEntry[], base: Map<string, string>) {
  const m = new Map<string, string>()
  for (const e of catalog) {
    for (const loc of SUPPORTED_LOCALES) {
      m.set(`${e.key}::${loc}`, base.get(`${e.key}::${loc}`) ?? '')
    }
  }
  return m
}

export function TranslationsManager({ catalog, initialRows }: Props) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<string>('all')
  const [values, setValues] = useState<Map<string, string>>(() =>
    buildInitialState(catalog, rowMap(initialRows))
  )
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const categories = useMemo(() => {
    return ['all', ...new Set(catalog.map((e) => e.category))].sort((a, b) =>
      a === 'all' ? -1 : b === 'all' ? 1 : a.localeCompare(b)
    )
  }, [catalog])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return catalog.filter((e) => {
      if (cat !== 'all' && e.category !== cat) return false
      if (!s) return true
      return (
        e.key.toLowerCase().includes(s) ||
        e.en.toLowerCase().includes(s) ||
        e.sq.toLowerCase().includes(s) ||
        (e.description && e.description.toLowerCase().includes(s))
      )
    })
  }, [catalog, q, cat])

  const getCell = (key: string, locale: AppLocale) => values.get(`${key}::${locale}`) ?? ''

  const setCell = (key: string, locale: AppLocale, v: string) => {
    setValues((prev) => {
      const n = new Map(prev)
      n.set(`${key}::${locale}`, v)
      return n
    })
  }

  const isDirty = useCallback(() => {
    const baseline = buildInitialState(catalog, rowMap(initialRows))
    for (const [k, v] of values) {
      if ((baseline.get(k) ?? '') !== v) return true
    }
    return false
  }, [catalog, initialRows, values])

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const baseline = buildInitialState(catalog, rowMap(initialRows))
    const entries: { key: string; locale: string; value: string }[] = []

    for (const loc of SUPPORTED_LOCALES) {
      for (const e of catalog) {
        const k = `${e.key}::${loc}`
        const now = (values.get(k) ?? '').trim()
        const was = (baseline.get(k) ?? '').trim()
        if (now === was) continue
        entries.push({ key: e.key, locale: loc, value: now })
      }
    }

    if (entries.length === 0) {
      setSaving(false)
      setMessage('No changes to save.')
      return
    }

    const res = await fetch('/api/admin/translations', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entries }),
    })
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      setError(j.error ?? 'Save failed')
      return
    }
    setMessage('Translations saved. The storefront will pick them up on the next visit.')
    window.location.reload()
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Translations</h1>
        <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
          The storefront default language is Albanian (<code className="text-xs">sq</code>). Each cell
          can override the built-in string for that language. Clear a field and save to hide that
          text on the site for that language (no fallback). To use the built-in string again, type
          the same text as the placeholder (catalog default) and save — that removes the custom
          row for that cell.
        </p>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
          <span className="font-medium text-foreground">HTML and line breaks:</span> You may use
          safe tags such as <code className="text-xs">&lt;br /&gt;</code>,{' '}
          <code className="text-xs">&lt;p&gt;…&lt;/p&gt;</code>,{' '}
          <code className="text-xs">&lt;strong&gt;</code>, <code className="text-xs">&lt;em&gt;</code>, lists, and{' '}
          <code className="text-xs">&lt;a href=&quot;…&quot;&gt;</code>. Content is sanitized on the
          storefront. Plain line breaks in the textarea are shown as line breaks where the theme uses
          the rich translation renderer (e.g. checkout hints).
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-sm flex-1 space-y-1.5">
          <Label htmlFor="q">Search</Label>
          <Input
            id="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Key, text, or description"
          />
        </div>
        <div className="w-full sm:w-56 space-y-1.5">
          <Label htmlFor="cat">Group</Label>
          <select
            id="cat"
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All groups' : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-base">Strings</CardTitle>
          <CardDescription>
            {filtered.length} of {catalog.length} keys (search filters the list)
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Key</th>
                  <th className="px-3 py-2 font-medium w-[110px]">Group</th>
                  {SUPPORTED_LOCALES.map((loc) => (
                    <th key={loc} className="px-2 py-2 font-medium min-w-[200px]">
                      {loc === 'sq' ? 'sq (default, Albanian)' : 'en (English)'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr key={e.key} className="border-b last:border-0">
                    <td className="align-top px-4 py-2 font-mono text-[11px] text-foreground/90">
                      {e.key}
                      {e.description && (
                        <p className="mt-0.5 font-sans text-[10px] font-normal normal-case text-muted-foreground max-w-xs">
                          {e.description}
                        </p>
                      )}
                    </td>
                    <td className="align-top px-3 py-2 text-xs text-muted-foreground">{e.category}</td>
                    {SUPPORTED_LOCALES.map((loc) => (
                      <td key={loc} className="align-top px-2 py-1.5">
                        <Textarea
                          className="min-h-[64px] text-sm"
                          value={getCell(e.key, loc)}
                          placeholder={loc === 'sq' ? e.sq : e.en}
                          onChange={(ev) => setCell(e.key, loc, ev.target.value)}
                          aria-label={`${loc.toUpperCase()}: ${e.key}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => void save()} disabled={saving || !isDirty()}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
        {message && <span className="text-sm text-emerald-700">{message}</span>}
        {error && <span className="text-sm text-destructive">{error}</span>}
        {!saving && isDirty() && <span className="text-sm text-amber-700">Unsaved changes</span>}
      </div>
    </div>
  )
}
