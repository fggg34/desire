'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { AuthField, authButtonClass, authInputClass } from '@/components/auth-shell'

type Props = {
  open: boolean
  onClose: () => void
  /** Prefill from login email when available */
  prefillEmail?: string
  title: string
  intro: string
  emailLabel: string
  sendCta: string
  sendingLabel: string
  successTitle: string
  successBody: string
  differentEmail: string
  closeLabel: string
}

export function ForgotPasswordModal({
  open,
  onClose,
  prefillEmail = '',
  title,
  intro,
  emailLabel,
  sendCta,
  sendingLabel,
  successTitle,
  successBody,
  differentEmail,
  closeLabel,
}: Props) {
  const [email, setEmail] = useState(prefillEmail)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setEmail(prefillEmail.trim())
      setSubmitted(false)
      setError(null)
    }
  }, [open, prefillEmail])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error ?? 'Unable to send reset link')
      }
      setSubmitted(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="forgot-password-title"
        className="relative w-full max-w-md border border-foreground/15 bg-background p-6 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)] md:p-8"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-sm p-2 text-foreground/60 transition-colors hover:bg-foreground/5 hover:text-foreground"
          aria-label={closeLabel}
        >
          <X size={18} strokeWidth={1.5} />
        </button>

        <h2
          id="forgot-password-title"
          className="pr-10 font-serif text-xl font-light tracking-wide text-foreground md:text-2xl"
        >
          {title}
        </h2>
        <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{intro}</p>

        {submitted ? (
          <div className="mt-6 border border-foreground/10 bg-background p-5">
            <p className="font-serif text-lg text-foreground">{successTitle}</p>
            <p className="mt-3 text-[13px] leading-relaxed text-foreground/75">{successBody}</p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false)
                setEmail('')
              }}
              className="mt-5 text-[11px] uppercase tracking-[0.22em] text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              {differentEmail}
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-5">
            {error && (
              <p className="border border-red-500/40 bg-red-500/5 px-4 py-3 text-[12px] text-red-700">{error}</p>
            )}
            <AuthField label={emailLabel}>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={authInputClass}
              />
            </AuthField>
            <button type="submit" disabled={loading} className={authButtonClass}>
              {loading ? sendingLabel : sendCta}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
