'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  FIRST_ORDER_LOGIN_POPUP_DEFAULTS,
  type FirstOrderLoginPopupConfig,
} from '@/lib/first-order-login-popup-config'

const SECTIONS: {
  title: string
  hint?: string
  fields: { key: keyof FirstOrderLoginPopupConfig; label: string; multiline?: boolean }[]
}[] = [
  {
    title: 'Main popup — hero',
    hint: 'Shown after the customer leaves the login page and is eligible for the first-order discount. Leave any field empty to hide it on the storefront.',
    fields: [
      { key: 'popupHeadline', label: 'Headline (optional)' },
      { key: 'popupDescription', label: 'Intro paragraph (optional)', multiline: true },
    ],
  },
  {
    title: 'Main popup — eligibility (read-only rows, not buttons)',
    hint:
      'Two read-only rows with ✓ and × so customers understand designer vs niche. Leave a row’s label and detail empty to hide that row. Old saved fields “pill…” / “ctaDesigner…” are migrated automatically when you save.',
    fields: [
      { key: 'eligibilitySectionTitle', label: 'Small section title (optional)' },
      { key: 'includedLabel', label: 'Included — short label (optional)' },
      { key: 'includedDetail', label: 'Included — explanation under the tick (optional)', multiline: true },
      { key: 'excludedLabel', label: 'Excluded — short label (optional)' },
      { key: 'excludedDetail', label: 'Excluded — explanation under the × (optional)', multiline: true },
      { key: 'shopCtaLabel', label: 'Primary button — links to /shop (optional)' },
      { key: 'dismissLabel', label: 'Text link to dismiss (optional)' },
      {
        key: 'learnMoreLabel',
        label: '“Learn more” link (optional)',
      },
    ],
  },
  {
    title: '“Learn more” modal (optional)',
    hint: 'Only shown when “Learn more” is set above. Empty fields are not rendered.',
    fields: [
      { key: 'modalTitle', label: 'Title (optional)' },
      { key: 'modalIntro', label: 'Intro (optional)', multiline: true },
      { key: 'modalDesignerLine', label: 'Designer line after ✓ (optional)', multiline: true },
      { key: 'modalNicheLine', label: 'Niche line after ✗ (optional)', multiline: true },
      { key: 'modalBullet1', label: 'Bullet 1 (optional)' },
      { key: 'modalBullet2', label: 'Bullet 2 (optional)' },
      { key: 'modalBullet3', label: 'Bullet 3 (optional)' },
      { key: 'modalBullet4', label: 'Bullet 4 (optional)' },
      { key: 'modalCtaLabel', label: 'Button — links to /shop (optional)' },
    ],
  },
]

export function FirstOrderLoginPopupForm({ initialConfig }: { initialConfig: FirstOrderLoginPopupConfig }) {
  const router = useRouter()
  const [cfg, setCfg] = useState<FirstOrderLoginPopupConfig>(initialConfig)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const patch = (key: keyof FirstOrderLoginPopupConfig, value: string) => {
    setCfg((c) => {
      const next = { ...c, [key]: value }
      if (key === 'popupDescription') next.popupMessage = value
      return next
    })
  }

  const resetDefaults = () => setCfg({ ...FIRST_ORDER_LOGIN_POPUP_DEFAULTS })

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    try {
      const payload = { ...cfg, popupMessage: cfg.popupDescription }
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstOrderLoginPopup: payload }),
      })
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string }
        setError(j.error ?? 'Save failed')
        return
      }
      const data = (await res.json()) as { firstOrderLoginPopup?: FirstOrderLoginPopupConfig }
      if (data.firstOrderLoginPopup) setCfg(data.firstOrderLoginPopup)
      router.refresh()
      setMessage('First-order login popup copy saved.')
    } catch {
      setError('Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle className="text-base">First-order login popup</CardTitle>
        <CardDescription>
          Opens once after sign-in when the discount applies. It waits until the customer is off{' '}
          <code className="text-xs">/login</code> so it does not flash before the account page. Shop
          buttons use <code className="text-xs">/shop</code> unless you set{' '}
          <code className="text-xs">NEXT_PUBLIC_STOREFRONT_SHOP_PATH</code>.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-10">
        {SECTIONS.map((section) => (
          <div key={section.title} className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
              {section.hint && (
                <p className="mt-1 text-xs text-muted-foreground">{section.hint}</p>
              )}
            </div>
            <div className="space-y-4">
              {section.fields.map(({ key, label, multiline }) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={`fop-${key}`}>{label}</Label>
                  {multiline ? (
                    <Textarea
                      id={`fop-${key}`}
                      rows={key === 'popupDescription' ? 3 : 2}
                      value={cfg[key]}
                      onChange={(e) => patch(key, e.target.value)}
                      className="text-sm"
                    />
                  ) : (
                    <Input
                      id={`fop-${key}`}
                      value={cfg[key]}
                      onChange={(e) => patch(key, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3 border-t pt-6">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save copy'}
          </Button>
          <Button type="button" variant="outline" onClick={resetDefaults}>
            Reset to defaults
          </Button>
          {message && <span className="text-sm text-green-600">{message}</span>}
          {error && <span className="text-sm text-destructive">{error}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
