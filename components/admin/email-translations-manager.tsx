'use client'

import { useCallback, useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  EMAIL_TYPE_IDS,
  EMAIL_TYPE_LABELS,
  catalogEntriesForEmailType,
  type EmailTypeId,
} from '@/lib/i18n/email-string-catalog'
import { SUPPORTED_LOCALES, type AppLocale } from '@/lib/i18n/string-catalog'

type Row = { id: string; emailType: string; key: string; locale: string; value: string }

type Props = {
  initialRows: Row[]
  /** Resolved like real order alerts: Admin → Settings, then ORDER_NOTIFY_EMAIL. */
  orderNotifyEmail: string | null
}

function rowMap(rows: Row[]): Map<string, string> {
  const m = new Map<string, string>()
  for (const r of rows) {
    m.set(`${r.emailType}::${r.key}::${r.locale}`, r.value)
  }
  return m
}

function buildInitialState(base: Map<string, string>) {
  const m = new Map<string, string>()
  for (const emailType of EMAIL_TYPE_IDS) {
    for (const e of catalogEntriesForEmailType(emailType)) {
      for (const loc of SUPPORTED_LOCALES) {
        m.set(`${emailType}::${e.key}::${loc}`, base.get(`${emailType}::${e.key}::${loc}`) ?? '')
      }
    }
  }
  return m
}

export function EmailTranslationsManager({ initialRows, orderNotifyEmail }: Props) {
  const [emailType, setEmailType] = useState<EmailTypeId>('customer_order_confirmation')
  const [q, setQ] = useState('')
  const [values, setValues] = useState<Map<string, string>>(() =>
    buildInitialState(rowMap(initialRows))
  )
  const [saving, setSaving] = useState(false)
  const [sendingTest, setSendingTest] = useState<EmailTypeId | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const catalog = useMemo(() => catalogEntriesForEmailType(emailType), [emailType])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return catalog.filter((e) => {
      if (!s) return true
      return (
        e.key.toLowerCase().includes(s) ||
        e.en.toLowerCase().includes(s) ||
        e.sq.toLowerCase().includes(s) ||
        (e.description && e.description.toLowerCase().includes(s))
      )
    })
  }, [catalog, q])

  const cellKey = (type: EmailTypeId, key: string, locale: AppLocale) =>
    `${type}::${key}::${locale}`

  const getCell = (type: EmailTypeId, key: string, locale: AppLocale) =>
    values.get(cellKey(type, key, locale)) ?? ''

  const setCell = (type: EmailTypeId, key: string, locale: AppLocale, v: string) => {
    setValues((prev) => {
      const n = new Map(prev)
      n.set(cellKey(type, key, locale), v)
      return n
    })
  }

  const isDirty = useCallback(() => {
    const baseline = buildInitialState(rowMap(initialRows))
    for (const [k, v] of values) {
      if ((baseline.get(k) ?? '') !== v) return true
    }
    return false
  }, [initialRows, values])

  const sendTest = async (type: EmailTypeId) => {
    setSendingTest(type)
    setMessage(null)
    setError(null)
    const res = await fetch('/api/admin/email-translations/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailType: type }),
    })
    setSendingTest(null)
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      setError(j.error ?? 'Could not send test email')
      return
    }
    const j = (await res.json()) as { sentTo?: string }
    const sentTo = j.sentTo ?? orderNotifyEmail ?? '(unknown)'
    setMessage(`Test email sent (${EMAIL_TYPE_LABELS[type]}) to ${sentTo}.`)
  }

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const baseline = buildInitialState(rowMap(initialRows))
    const entries: { emailType: EmailTypeId; key: string; locale: string; value: string }[] = []

    for (const type of EMAIL_TYPE_IDS) {
      for (const e of catalogEntriesForEmailType(type)) {
        for (const loc of SUPPORTED_LOCALES) {
          const k = cellKey(type, e.key, loc)
          const now = (values.get(k) ?? '').trim()
          const was = (baseline.get(k) ?? '').trim()
          if (now === was) continue
          entries.push({ emailType: type, key: e.key, locale: loc, value: now })
        }
      }
    }

    if (entries.length === 0) {
      setSaving(false)
      setMessage('No changes to save.')
      return
    }

    const res = await fetch('/api/admin/email-translations', {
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
    setMessage('Email copy saved. New outgoing mail uses these strings.')
    window.location.reload()
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Email translations</h1>
        <p className="mt-1 text-sm text-muted-foreground max-w-3xl">
          Edit subjects and body copy for each transactional email type. Placeholders look like{' '}
          <code className="text-xs">{`{orderNumber}`}</code>, <code className="text-xs">{`{storeName}`}</code>{' '}
          — keep them so dynamic values still insert correctly. Outbound emails use the locale from{' '}
          <code className="text-xs">EMAIL_CONTENT_LOCALE</code> (<code className="text-xs">en</code> or{' '}
          <code className="text-xs">sq</code>, default English). Clear a field and save to fall back to the
          built-in default for that language.
        </p>
        <p className="mt-2 text-sm text-muted-foreground max-w-3xl">
          HTML is allowed in HTML email bodies where templates render rich content (e.g.{' '}
          <code className="text-xs">&lt;br /&gt;</code>, <code className="text-xs">&lt;p&gt;</code>); keep
          placeholders intact. Subjects should stay plain text.
        </p>
      </div>

      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-base">Send test email</CardTitle>
          <CardDescription>
            Sends a sample message for each template to the{' '}
            <span className="font-medium">Shop admin email (order alerts)</span> from{' '}
            <span className="font-medium">Admin → Settings</span>
            {orderNotifyEmail ? (
              <>
                {' '}
                (<span className="font-mono text-xs">{orderNotifyEmail}</span>)
              </>
            ) : (
              <>
                , or to <span className="font-mono text-xs">ORDER_NOTIFY_EMAIL</span> if the settings
                field is empty
              </>
            )}
            , using your SMTP settings and the translations shown here. Subjects are prefixed with{' '}
            <span className="font-mono text-xs">[TEST]</span>.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {EMAIL_TYPE_IDS.map((id) => (
            <Button
              key={id}
              type="button"
              variant="secondary"
              size="sm"
              disabled={sendingTest !== null || saving}
              onClick={() => void sendTest(id)}
            >
              {sendingTest === id ? 'Sending…' : `Test · ${EMAIL_TYPE_LABELS[id]}`}
            </Button>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-md flex-1 space-y-1.5">
          <Label htmlFor="email-type">Email type</Label>
          <select
            id="email-type"
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
            value={emailType}
            onChange={(e) => setEmailType(e.target.value as EmailTypeId)}
          >
            {EMAIL_TYPE_IDS.map((id) => (
              <option key={id} value={id}>
                {EMAIL_TYPE_LABELS[id]}
              </option>
            ))}
          </select>
        </div>
        <div className="max-w-sm flex-1 space-y-1.5">
          <Label htmlFor="q">Search keys</Label>
          <Input
            id="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Key, default text, hint"
          />
        </div>
      </div>

      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-base">{EMAIL_TYPE_LABELS[emailType]}</CardTitle>
          <CardDescription>
            {filtered.length} of {catalog.length} strings for this type
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Key</th>
                  {SUPPORTED_LOCALES.map((loc) => (
                    <th key={loc} className="px-2 py-2 font-medium min-w-[220px]">
                      {loc === 'sq' ? 'sq (Albanian)' : 'en (English)'}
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
                    {SUPPORTED_LOCALES.map((loc) => (
                      <td key={loc} className="align-top px-2 py-1.5">
                        <Textarea
                          className="min-h-[72px] text-sm"
                          value={getCell(emailType, e.key, loc)}
                          placeholder={loc === 'sq' ? e.sq : e.en}
                          onChange={(ev) => setCell(emailType, e.key, loc, ev.target.value)}
                          aria-label={`${loc}: ${e.key}`}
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
