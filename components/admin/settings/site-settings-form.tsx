'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SITE_NAME } from '@/lib/site'

export function SiteSettingsForm({
  initialLogoUrl,
  initialFaviconUrl = '',
  initialOrderNotifyEmail = '',
}: {
  initialLogoUrl: string
  initialFaviconUrl?: string
  initialOrderNotifyEmail?: string
}) {
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl)
  const [faviconUrl, setFaviconUrl] = useState(initialFaviconUrl)
  const [orderNotifyEmail, setOrderNotifyEmail] = useState(initialOrderNotifyEmail)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const uploadFile = useCallback(async (file: File, target: 'logo' | 'favicon') => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData })
    if (!res.ok) {
      setError('Upload failed')
      return
    }
    const data = (await res.json()) as { url?: string; error?: string }
    if (data.error) {
      setError(data.error)
      return
    }
    if (data.url) {
      if (target === 'logo') setLogoUrl(data.url)
      else setFaviconUrl(data.url)
    }
  }, [])

  const save = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        logoUrl: logoUrl.trim() || null,
        faviconUrl: faviconUrl.trim() || null,
        orderNotifyEmail,
      }),
    })
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      setError(j.error ?? 'Save failed')
      return
    }
    const data = (await res.json()) as {
      logoUrl?: string
      faviconUrl?: string
      orderNotifyEmail?: string
    }
    setLogoUrl(data.logoUrl ?? '')
    setFaviconUrl(data.faviconUrl ?? '')
    setOrderNotifyEmail(data.orderNotifyEmail ?? '')
    setMessage('Settings saved.')
  }

  const isSvg = logoUrl.toLowerCase().endsWith('.svg')
  const faviconIsSvg = faviconUrl.toLowerCase().endsWith('.svg')

  return (
    <>
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="text-base">Storefront logo & favicon</CardTitle>
        <CardDescription>
          Logo appears in the site header. Favicon appears in the browser tab.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="relative flex h-20 min-w-[120px] max-w-[220px] items-center justify-center overflow-hidden border bg-muted px-4">
            {logoUrl ? (
              isSvg ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={SITE_NAME}
                  className="max-h-16 w-auto max-w-full object-contain"
                />
              ) : (
                <Image
                  src={logoUrl}
                  alt={SITE_NAME}
                  width={220}
                  height={64}
                  className="max-h-16 w-auto max-w-full object-contain"
                  unoptimized
                />
              )
            ) : (
              <span className="text-center text-xs text-muted-foreground">
                No logo — header shows “{SITE_NAME}”
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <div className="space-y-2">
              <Label htmlFor="logo-url">Logo URL</Label>
              <Input
                id="logo-url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="/uploads/... or https://..."
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="gap-1.5"
                onClick={() => document.getElementById('logo-file')?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload image or SVG
              </Button>
              <input
                id="logo-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,.svg"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void uploadFile(f, 'logo')
                  e.target.value = ''
                }}
              />
              {logoUrl && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setLogoUrl('')}>
                  Clear logo
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t pt-6">
          <div>
            <p className="text-sm font-medium">Favicon</p>
            <p className="mt-1 text-xs text-muted-foreground">
              PNG, ICO, or SVG recommended (32×32 or 48×48 works well).
            </p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border bg-muted">
              {faviconUrl ? (
                faviconIsSvg ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={faviconUrl}
                    alt="Favicon preview"
                    className="h-8 w-8 object-contain"
                  />
                ) : (
                  <Image
                    src={faviconUrl}
                    alt="Favicon preview"
                    width={32}
                    height={32}
                    className="h-8 w-8 object-contain"
                    unoptimized
                  />
                )
              ) : (
                <span className="px-1 text-center text-[10px] text-muted-foreground">
                  No favicon
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <div className="space-y-2">
                <Label htmlFor="favicon-url">Favicon URL</Label>
                <Input
                  id="favicon-url"
                  value={faviconUrl}
                  onChange={(e) => setFaviconUrl(e.target.value)}
                  placeholder="/uploads/... or https://..."
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => document.getElementById('favicon-file')?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload favicon
                </Button>
                <input
                  id="favicon-file"
                  type="file"
                  accept="image/x-icon,image/vnd.microsoft.icon,image/png,image/svg+xml,image/webp,.ico,.svg"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void uploadFile(f, 'favicon')
                    e.target.value = ''
                  }}
                />
                {faviconUrl && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => setFaviconUrl('')}>
                    Clear favicon
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save settings'}
          </Button>
          {message && <span className="text-sm text-green-600">{message}</span>}
          {error && <span className="text-sm text-destructive">{error}</span>}
        </div>
      </CardContent>
    </Card>

    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="text-base">Shop admin email (order alerts)</CardTitle>
        <CardDescription>
          New-order notifications are sent here when SMTP is configured. If empty, the app uses the
          ORDER_NOTIFY_EMAIL environment variable instead.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="order-notify-email">Email address</Label>
          <Input
            id="order-notify-email"
            type="email"
            autoComplete="email"
            placeholder="orders@yourshop.com"
            value={orderNotifyEmail}
            onChange={(e) => setOrderNotifyEmail(e.target.value)}
          />
        </div>
        <Button type="button" onClick={() => void save()} disabled={saving}>
          {saving ? 'Saving…' : 'Save settings'}
        </Button>
      </CardContent>
    </Card>
    </>
  )
}
