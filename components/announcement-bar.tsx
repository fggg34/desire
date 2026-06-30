'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { AnnouncementItem } from '@/lib/site-settings'
import { cn } from '@/lib/utils'

const ROTATE_INTERVAL_MS = 6000

export function AnnouncementBar({ items }: { items: AnnouncementItem[] }) {
  const [index, setIndex] = useState(0)

  // Keep the active index valid even if the admin shrinks the list.
  useEffect(() => {
    if (items.length === 0) return
    if (index >= items.length) setIndex(0)
  }, [items.length, index])

  useEffect(() => {
    if (items.length <= 1) return
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % items.length)
    }, ROTATE_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [items.length])

  if (items.length === 0) return null

  const current = items[Math.min(index, items.length - 1)]
  const hasMultiple = items.length > 1

  const prev = () =>
    setIndex((i) => (i - 1 + items.length) % items.length)
  const next = () => setIndex((i) => (i + 1) % items.length)

  const label = (
    <p
      className={cn(
        'text-center text-[9px] font-medium uppercase tracking-[0.15em] md:text-[11px]',
        hasMultiple && 'px-8 md:px-10'
      )}
    >
      {current.text}
    </p>
  )

  return (
    <div className="bg-[#490004] text-white" role="region" aria-label="Announcements">
      <div className="relative flex items-center justify-center px-[13px] py-3 md:px-4 md:py-2">
        {hasMultiple && (
          <button
            onClick={prev}
            aria-label="Previous announcement"
            className="absolute left-[13px] text-white/70 transition-colors hover:text-white md:left-4"
          >
            <ChevronLeft size={14} strokeWidth={1.5} />
          </button>
        )}
        {current.href ? (
          <Link
            href={current.href}
            className="transition-opacity hover:opacity-80"
          >
            {label}
          </Link>
        ) : (
          label
        )}
        {hasMultiple && (
          <button
            onClick={next}
            aria-label="Next announcement"
            className="absolute right-[13px] text-white/70 transition-colors hover:text-white md:right-4"
          >
            <ChevronRight size={14} strokeWidth={1.5} />
          </button>
        )}
      </div>
    </div>
  )
}
