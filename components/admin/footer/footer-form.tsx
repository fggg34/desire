'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Facebook, Instagram, Plus, Save, Trash2, Youtube } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import type { FooterColumn, FooterLinkItem, SiteFooterConfig } from '@/lib/footer-config'

function TikTokGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  )
}

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.883 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488" />
    </svg>
  )
}

function SocialUrlField({
  icon,
  label,
  value,
  onChange,
  hint,
}: {
  icon: ReactNode
  label: string
  value: string
  onChange: (v: string) => void
  hint?: string
}) {
  return (
    <div>
      <Label className="mb-1.5 flex items-center gap-2.5">
        <span
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-muted-foreground/30 bg-muted/30 text-muted-foreground"
          aria-hidden
        >
          {icon}
        </span>
        <span>{label}</span>
      </Label>
      {hint ? <p className="mb-1.5 text-xs text-muted-foreground">{hint}</p> : null}
      <Input className="font-mono text-xs" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

const emptyLink = (): FooterLinkItem => ({
  id: newId(),
  href: '/',
  label: { en: 'New link', sq: 'Lidhje e re' },
})

const emptyColumn = (): FooterColumn => ({
  id: newId(),
  title: { en: 'New column', sq: 'Kolonë e re' },
  layout: 'single',
  links: [emptyLink()],
  linksRight: [],
})

function LocalizedField({
  label,
  a,
  b,
  onA,
  onB,
  multiline,
}: {
  label: string
  a: string
  b: string
  onA: (v: string) => void
  onB: (v: string) => void
  multiline?: boolean
}) {
  return (
    <div className="space-y-2">
      <Label className="text-muted-foreground">{label}</Label>
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <span className="text-[10px] uppercase text-muted-foreground">English</span>
          {multiline ? (
            <textarea
              className="border-input bg-background min-h-[72px] w-full rounded-md border px-3 py-2 text-sm"
              value={a}
              onChange={(e) => onA(e.target.value)}
            />
          ) : (
            <Input className="mt-0.5" value={a} onChange={(e) => onA(e.target.value)} />
          )}
        </div>
        <div>
          <span className="text-[10px] uppercase text-muted-foreground">Shqip</span>
          {multiline ? (
            <textarea
              className="border-input bg-background min-h-[72px] w-full rounded-md border px-3 py-2 text-sm"
              value={b}
              onChange={(e) => onB(e.target.value)}
            />
          ) : (
            <Input className="mt-0.5" value={b} onChange={(e) => onB(e.target.value)} />
          )}
        </div>
      </div>
    </div>
  )
}

function LinkRow({
  item,
  onChange,
  onRemove,
  canRemove,
}: {
  item: FooterLinkItem
  onChange: (l: FooterLinkItem) => void
  onRemove: () => void
  canRemove: boolean
}) {
  return (
    <div className="grid gap-2 border-b border-dashed py-2 last:border-0 sm:grid-cols-12 sm:items-end">
      <div className="sm:col-span-3">
        <Label className="text-[10px]">Href</Label>
        <Input
          value={item.href}
          onChange={(e) => onChange({ ...item, href: e.target.value })}
          className="font-mono text-xs"
        />
      </div>
      <div className="sm:col-span-4">
        <Label className="text-[10px]">Label (EN)</Label>
        <Input
          value={item.label.en}
          onChange={(e) => onChange({ ...item, label: { ...item.label, en: e.target.value } })}
        />
      </div>
      <div className="sm:col-span-4">
        <Label className="text-[10px]">Label (SQ)</Label>
        <Input
          value={item.label.sq}
          onChange={(e) => onChange({ ...item, label: { ...item.label, sq: e.target.value } })}
        />
      </div>
      <div className="flex sm:col-span-1 sm:justify-end">
        {canRemove ? (
          <Button type="button" size="icon" variant="ghost" onClick={onRemove} className="text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
    </div>
  )
}

function ColumnEditor({
  col,
  onChange,
  onRemove,
  canRemove,
  index,
}: {
  col: FooterColumn
  onChange: (col: FooterColumn) => void
  onRemove: () => void
  canRemove: boolean
  index: number
}) {
  const right = col.layout === 'split' ? (col.linksRight.length ? col.linksRight : [emptyLink()]) : []
  return (
    <Card key={col.id}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>Column {index + 1}</CardTitle>
            <CardDescription>Id: {col.id} — used internally for React keys</CardDescription>
          </div>
          {canRemove ? (
            <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={onRemove}>
              <Trash2 className="mr-1 h-3 w-3" />
              Remove column
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <LocalizedField
          label="Column heading"
          a={col.title.en}
          b={col.title.sq}
          onA={(v) => onChange({ ...col, title: { ...col.title, en: v } })}
          onB={(v) => onChange({ ...col, title: { ...col.title, sq: v } })}
        />
        <div className="flex items-center space-x-2">
          <Checkbox
            id={`split-${col.id}`}
            checked={col.layout === 'split'}
            onCheckedChange={(v) => {
              const next = v === true ? 'split' : 'single'
              onChange({
                ...col,
                layout: next,
                linksRight: next === 'split' ? (col.linksRight.length ? col.linksRight : [emptyLink()]) : [],
              })
            }}
          />
          <label htmlFor={`split-${col.id}`} className="text-sm leading-none">
            Use two sub-columns of links
          </label>
        </div>
        <div>
          <Label className="text-muted-foreground">
            Links{col.layout === 'split' ? ' (left / first column)' : ''}
          </Label>
          {col.links.map((link, li) => (
            <LinkRow
              key={link.id}
              item={link}
              onChange={(next) => {
                const nextLinks = [...col.links]
                nextLinks[li] = next
                onChange({ ...col, links: nextLinks })
              }}
              onRemove={() => {
                if (col.links.length < 2) return
                onChange({ ...col, links: col.links.filter((_, j) => j !== li) })
              }}
              canRemove={col.links.length > 1}
            />
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => onChange({ ...col, links: [...col.links, emptyLink()] })}
          >
            <Plus className="mr-1 h-3 w-3" />
            Add link
          </Button>
        </div>
        {col.layout === 'split' ? (
          <div>
            <Label className="text-muted-foreground">Links (right column)</Label>
            {right.map((link, li) => (
              <LinkRow
                key={link.id}
                item={link}
                onChange={(next) => {
                  const lr = [...(col.linksRight.length ? col.linksRight : [emptyLink()])]
                  lr[li] = next
                  onChange({ ...col, linksRight: lr })
                }}
                onRemove={() => {
                  const base = col.linksRight.length ? col.linksRight : [emptyLink()]
                  if (base.length < 2) return
                  const lr = base.filter((_, j) => j !== li)
                  onChange({ ...col, linksRight: lr.length ? lr : [emptyLink()] })
                }}
                canRemove={right.length > 1}
              />
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() =>
                onChange({
                  ...col,
                  linksRight: [...(col.linksRight.length ? col.linksRight : [emptyLink()]), emptyLink()],
                })
              }
            >
              <Plus className="mr-1 h-3 w-3" />
              Add link (right)
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function FooterConfigForm({ initial }: { initial: SiteFooterConfig }) {
  const [c, setC] = useState<SiteFooterConfig>(initial)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ footer: c }),
    })
    setSaving(false)
    if (!res.ok) {
      setError('Save failed')
      return
    }
    setMessage('Footer saved.')
  }

  const setColumn = (i: number, col: FooterColumn) => {
    setC((s) => {
      const cols = [...s.columns]
      cols[i] = col
      return { ...s, columns: cols }
    })
  }

  return (
    <div className="max-w-4xl space-y-6">
      <p className="text-sm text-balance text-muted-foreground">
        This controls the storefront footer: newsletter text, link columns, and the bottom bar. Sign-ups
        are stored in{' '}
        <Link className="underline" href="/admin/subscribers">
          Newsletter subscribers
        </Link>
        .
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Newsletter band</CardTitle>
          <CardDescription>Text shown above the email field</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <LocalizedField
            label="Eyebrow"
            a={c.newsletter.eyebrow.en}
            b={c.newsletter.eyebrow.sq}
            onA={(v) => setC((s) => ({ ...s, newsletter: { ...s.newsletter, eyebrow: { ...s.newsletter.eyebrow, en: v } } }))}
            onB={(v) => setC((s) => ({ ...s, newsletter: { ...s.newsletter, eyebrow: { ...s.newsletter.eyebrow, sq: v } } }))}
          />
          <LocalizedField
            label="Headline"
            a={c.newsletter.headline.en}
            b={c.newsletter.headline.sq}
            onA={(v) => setC((s) => ({ ...s, newsletter: { ...s.newsletter, headline: { ...s.newsletter.headline, en: v } } }))}
            onB={(v) => setC((s) => ({ ...s, newsletter: { ...s.newsletter, headline: { ...s.newsletter.headline, sq: v } } }))}
            multiline
          />
          <LocalizedField
            label="Input placeholder"
            a={c.newsletter.longPlaceholder.en}
            b={c.newsletter.longPlaceholder.sq}
            onA={(v) => setC((s) => ({ ...s, newsletter: { ...s.newsletter, longPlaceholder: { ...s.newsletter.longPlaceholder, en: v } } }))}
            onB={(v) => setC((s) => ({ ...s, newsletter: { ...s.newsletter, longPlaceholder: { ...s.newsletter.longPlaceholder, sq: v } } }))}
          />
          <LocalizedField
            label="Subscribe button"
            a={c.newsletter.subscribeCta.en}
            b={c.newsletter.subscribeCta.sq}
            onA={(v) => setC((s) => ({ ...s, newsletter: { ...s.newsletter, subscribeCta: { ...s.newsletter.subscribeCta, en: v } } }))}
            onB={(v) => setC((s) => ({ ...s, newsletter: { ...s.newsletter, subscribeCta: { ...s.newsletter.subscribeCta, sq: v } } }))}
          />
        </CardContent>
      </Card>

      {c.columns.map((col, ci) => (
        <ColumnEditor
          key={col.id}
          col={col}
          index={ci}
          onChange={(nc) => setColumn(ci, nc)}
          onRemove={() => setC((s) => ({ ...s, columns: s.columns.filter((x) => x.id !== col.id) }))}
          canRemove={c.columns.length > 1}
        />
      ))}

      <div>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setC((s) => ({ ...s, columns: [...s.columns, emptyColumn()] }))}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add column
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Bottom bar</CardTitle>
          <CardDescription>
            Social profile URLs, optional copyright line (per language), and agency credit. Leave copyright empty to use the
            storefront translation with {'{year}'} and {'{site}'}.
          </CardDescription>
        </CardHeader>
        <CardContent className="max-w-md space-y-4">
          <SocialUrlField
            icon={<Instagram className="h-4 w-4" strokeWidth={1.5} />}
            label="Instagram"
            value={c.bottom.instagram}
            onChange={(v) => setC((s) => ({ ...s, bottom: { ...s.bottom, instagram: v } }))}
          />
          <SocialUrlField
            icon={<Facebook className="h-4 w-4" strokeWidth={1.5} />}
            label="Facebook"
            value={c.bottom.facebook}
            onChange={(v) => setC((s) => ({ ...s, bottom: { ...s.bottom, facebook: v } }))}
          />
          <SocialUrlField
            icon={<TikTokGlyph className="h-4 w-4" />}
            label="TikTok"
            value={c.bottom.tiktok}
            onChange={(v) => setC((s) => ({ ...s, bottom: { ...s.bottom, tiktok: v } }))}
          />
          <SocialUrlField
            icon={<Youtube className="h-4 w-4" strokeWidth={1.5} aria-hidden />}
            label="YouTube"
            value={c.bottom.youtube}
            onChange={(v) => setC((s) => ({ ...s, bottom: { ...s.bottom, youtube: v } }))}
          />
          <SocialUrlField
            icon={<WhatsAppGlyph className="h-4 w-4" />}
            label="WhatsApp"
            value={c.bottom.whatsapp}
            onChange={(v) => setC((s) => ({ ...s, bottom: { ...s.bottom, whatsapp: v } }))}
            hint="Use wa.me/… for chat"
          />
          <LocalizedField
            label="Copyright line (optional)"
            a={c.bottom.copyrightLine.en}
            b={c.bottom.copyrightLine.sq}
            onA={(v) =>
              setC((s) => ({ ...s, bottom: { ...s.bottom, copyrightLine: { ...s.bottom.copyrightLine, en: v } } }))
            }
            onB={(v) =>
              setC((s) => ({ ...s, bottom: { ...s.bottom, copyrightLine: { ...s.bottom.copyrightLine, sq: v } } }))
            }
            multiline
          />
          <div>
            <Label>Agency / “powered by” URL</Label>
            <Input
              className="font-mono text-xs"
              value={c.bottom.agencyUrl}
              onChange={(e) => setC((s) => ({ ...s, bottom: { ...s.bottom, agencyUrl: e.target.value } }))}
            />
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="show-agency"
              checked={c.bottom.showAgencyCredit}
              onCheckedChange={(v) =>
                setC((s) => ({ ...s, bottom: { ...s.bottom, showAgencyCredit: v === true } }))
              }
            />
            <label htmlFor="show-agency" className="text-sm">
              Show “Impact Digital Agency” credit
            </label>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={save} disabled={saving}>
          <Save className="mr-2 h-4 w-4" />
          {saving ? 'Saving…' : 'Save footer'}
        </Button>
        {message && <p className="text-sm text-green-700">{message}</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </div>
  )
}
