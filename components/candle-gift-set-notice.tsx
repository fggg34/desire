'use client'

import { useEffect } from 'react'
import { cn } from '@/lib/utils'

type CandleGiftSetToastProps = {
  message: string | null
  onDismiss?: () => void
  durationMs?: number
}

/** Brief toast shown after add-to-cart when a candle gift-set promo applies. */
export function CandleGiftSetToast({
  message,
  onDismiss,
  durationMs = 4200,
}: CandleGiftSetToastProps) {
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => onDismiss?.(), durationMs)
    return () => window.clearTimeout(timer)
  }, [message, durationMs, onDismiss])

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] mx-auto max-w-md transition-all duration-300',
        message ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
      )}
    >
      <div className="rounded-md border border-[#c8a96e]/40 bg-[#faf6ef] px-4 py-3 text-sm leading-snug text-[#5e4a2f] shadow-lg">
        {message}
      </div>
    </div>
  )
}

type CandleGiftSetNoticeBannerProps = {
  message: string | null
  className?: string
}

/** Persistent notice in cart drawer / cart page. */
export function CandleGiftSetNoticeBanner({ message, className }: CandleGiftSetNoticeBannerProps) {
  if (!message) return null
  return (
    <div className={cn('border-b border-[#d9c9ac] bg-[#f5efe3] px-6 py-3.5', className)}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#c8a96e] text-[#8a6a39]"
        >
          !
        </span>
        <p className="text-sm leading-snug text-[#5e4a2f]">{message}</p>
      </div>
    </div>
  )
}
