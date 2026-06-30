'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, ChevronDown, Facebook, Instagram, Youtube } from 'lucide-react'
import { SITE_NAME } from '@/lib/site'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/use-t'
import type { ResolvedColumn, ResolvedFooter, ResolvedFooterLink } from '@/lib/footer-config'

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

function ImpactStudioAgencyMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 30.32 36.12"
      className={cn('block h-5 w-auto shrink-0', className)}
      aria-hidden
    >
      <path
        fill="#f10066"
        d="M3.31,0h0c1.81,0,3.27,1.46,3.27,3.27h0c0,1.81-1.46,3.27-3.27,3.27h0C1.5,6.54.04,5.08.04,3.27H.04C.05,1.46,1.51,0,3.31,0Z"
      />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M28.5,32.31c-.58.79-1.41,1.48-2.51,2.11-1.58.9-4.33,1.77-12.69,1.33-6.75-.36-8.82-1.18-10.28-2.56-.89-.85-1.52-1.9-1.63-2.1l-.31-.58c-.53-1.03-.83-2.18-.83-3.32V11.09c0-1.51,1.22-2.72,2.73-2.72.76,0,1.44.3,1.92.8.5.5.8,1.18.8,1.92v4.98c0,.43.01.86.02,1.28.03,1.24.03,2.1.03,2.35v2.02c.02,3.83.03,5.94,1.4,7.67.4.5.88.93,1.45,1.29,1.18.76,2.27.89,4.33.99,1.26.07,3.37.17,6.72-.06,1.7-.1,2.61-.21,3.57-.89,1.04-.75,1.6-1.61,1.68-2.59.08-1-.41-1.77-.61-2.07-.23-.38-.74-.97-2.32-1.71-.95-.45-1.65-.65-2.82-.99l-.98-.29c-1.21-.35-1.89-.54-2.35-.72-2.25-.86-3.75-1.42-4.7-2.86-.92-1.4-.88-2.97-.86-3.49v-.14c0-4.98,4.79-7.58,9.53-7.58,7.04,0,9.26,4.11,9.85,7.78h-5.33c-.18-1.36-.75-2.46-1.63-3.18-.12-.1-.24-.18-.37-.27-1.63-1.07-3.99-.97-5.37.22-.63.55-1.04,1.35-1.12,2.19s.17,1.69.69,2.36c.45.58,1.1,1.04,2.04,1.45.39.17.82.33,1.3.5.59.18,1.19.36,1.79.53l.35.11c1.27.37,2.51.76,3.68,1.33,1.88.91,3.05,1.96,3.72,3.29,1.35,2.65.49,5.85-.88,7.71h-.01Z"
      />
    </svg>
  )
}

export function Footer({ config }: { config: ResolvedFooter }) {
  const t = useT()
  return (
    <footer
      className="border-t border-foreground/10 bg-white text-foreground"
      aria-label={t('sf.footer.aria')}
    >
      <NewsletterBand config={config.newsletter} t={t} />
      <LinkColumns columns={config.columns} />
      <BottomBar config={config} t={t} />
    </footer>
  )
}

function NewsletterBand({
  config,
  t,
}: {
  config: ResolvedFooter['newsletter']
  t: (k: string) => string
}) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus('error')
      return
    }
    setStatus('loading')
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (!res.ok) {
        setStatus('error')
        return
      }
      setStatus('success')
      setEmail('')
    } catch {
      setStatus('error')
    }
  }

  return (
    <section className="bg-[#f4f3f0]" aria-labelledby="footer-newsletter-heading">
      <div className="mx-auto max-w-7xl px-6 py-10 text-center md:px-10 md:py-16 lg:px-14">
        <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-[#1a1a1a]">
          {config.eyebrow}
        </p>

        <h2
          id="footer-newsletter-heading"
          className="mx-auto mt-4 max-w-2xl font-serif text-[20px] leading-[1.3] tracking-[-0.01em] text-[#1a1a1a] md:text-[32px] md:leading-[1.2]"
        >
          {config.headline}
        </h2>

        <form
          onSubmit={onSubmit}
          aria-label={config.eyebrow}
          className="mx-auto mt-9 flex w-full max-w-xl flex-col items-stretch gap-4 sm:flex-row sm:items-end sm:justify-center sm:gap-8"
        >
          <label className="min-w-0 flex-1">
            <span className="sr-only">{config.longPlaceholder}</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (status !== 'idle') setStatus('idle')
              }}
              disabled={status === 'loading' || status === 'success'}
              placeholder={config.longPlaceholder}
              autoComplete="email"
              aria-invalid={status === 'error'}
              className={cn(
                'w-full bg-transparent px-1 pb-2 pt-1 text-center text-[13px] text-[#1a1a1a] placeholder:text-[#1a1a1a]/55',
                'border-b border-[#1a1a1a]/55 focus:outline-none focus:border-[#1a1a1a]',
                status === 'error' && 'border-[#9b1c1c] focus:border-[#9b1c1c]',
              )}
            />
          </label>

          <button
            type="submit"
            disabled={status === 'loading' || status === 'success'}
            className={cn(
              'group inline-flex shrink-0 items-center justify-center gap-2 self-center text-[11px] font-semibold uppercase tracking-[0.32em] text-[#1a1a1a] transition-opacity',
              status === 'loading' && 'cursor-wait opacity-70',
            )}
          >
            {status === 'success' ? (
              <Check size={14} strokeWidth={2.25} aria-hidden className="shrink-0" />
            ) : status === 'loading' ? (
              <span className="tracking-widest">…</span>
            ) : (
              <span className="flex h-[37px] items-center border-b border-[#1a1a1a] pb-0.5 transition-colors group-hover:border-[#490004] group-hover:text-[#490004]">
                {config.subscribeCta}
              </span>
            )}
          </button>
        </form>

        <p
          className={cn(
            'mt-4 min-h-[1.25rem] text-[11px] tracking-[0.02em] transition-colors',
            status === 'error'
              ? 'text-[#9b1c1c]'
              : status === 'success'
              ? 'text-[#1a1a1a]'
              : 'text-[#1a1a1a]/0',
          )}
          role="status"
          aria-live="polite"
        >
          {status === 'error' && t('sf.footer.newsletter_error')}
          {status === 'success' && t('sf.footer.newsletter_success')}
        </p>
      </div>
    </section>
  )
}

function LinkList({ links }: { links: ResolvedFooterLink[] }) {
  return (
    <ul className="space-y-2.5">
      {links.map((link, i) => (
        <li key={`${link.href}-${i}`}>
          <Link
            href={link.href}
            className="text-[15px] leading-[1.5] text-[#3a3a3a] transition-colors hover:text-[#490004] md:text-[12.5px] md:leading-[1.55]"
          >
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function FooterColumnLinks({ col }: { col: ResolvedColumn }) {
  if (col.layout === 'split' && col.linksRight.length > 0) {
    return (
      <div className="grid w-full grid-cols-2 gap-x-4 gap-y-0 md:gap-x-8">
        <LinkList links={col.links} />
        <LinkList links={col.linksRight} />
      </div>
    )
  }
  return <LinkList links={col.links} />
}

function LinkColumns({ columns }: { columns: ResolvedColumn[] }) {
  return (
    <div className="mx-auto max-w-7xl px-[15px] py-8 md:px-10 md:py-16 lg:px-14">
      <div className="flex flex-col md:grid md:grid-cols-3 md:gap-x-12 md:gap-y-10">
        {columns.map((col) => (
          <div key={col.id}>
            {/* Mobile: accordion */}
            <details className="group md:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 pr-1 text-[18px] font-semibold tracking-[0.01em] text-[#1a1a1a] [&::-webkit-details-marker]:hidden">
                <span>{col.title}</span>
                <ChevronDown
                  size={20}
                  strokeWidth={2}
                  className="shrink-0 text-[#1a1a1a]/70 transition-transform duration-200 group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <div className="pb-5 pt-0">
                <FooterColumnLinks col={col} />
              </div>
            </details>

            {/* Desktop: static columns */}
            <nav
              aria-label={col.title}
              className={cn('hidden md:block', col.layout === 'split' && 'md:text-left')}
            >
              <h3 className="text-[12px] font-semibold tracking-[0.05em] text-[#1a1a1a]">{col.title}</h3>
              <div className="mt-6">
                <FooterColumnLinks col={col} />
              </div>
            </nav>
          </div>
        ))}
      </div>
    </div>
  )
}

function BottomBar({
  config,
  t,
}: {
  config: ResolvedFooter
  t: (k: string) => string
}) {
  const year = new Date().getFullYear()
  const copyrightLine = config.copyrightOverride.trim()
    ? config.copyrightOverride.replace(/\{year\}/g, String(year)).replace(/\{site\}/g, SITE_NAME)
    : t('sf.footer.bottom_bar_copyright')
        .replace('{year}', String(year))
        .replace('{site}', SITE_NAME)

  const b = config.bottom
  const circleBtn = cn(
    'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#1a1a1a] bg-transparent text-[#1a1a1a] transition-colors',
    'hover:border-[#490004] hover:text-[#490004]',
  )

  return (
    <div className="border-t border-[#d6d4d0] bg-white text-[#1a1a1a]">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-6 py-5 text-[12px] sm:flex-row sm:justify-between sm:gap-6 md:px-10 lg:px-14">
        <p className="order-2 text-center tracking-[0.02em] text-[#1a1a1a] sm:order-1 sm:text-left">
          {copyrightLine}
        </p>

        <div className="order-1 flex flex-wrap items-center justify-center gap-4 sm:order-2 sm:justify-end">
          <ul className="flex items-center gap-2.5" aria-label={t('sf.footer.social_aria')}>
            {b.instagram.trim() ? (
            <li>
              <a
                href={b.instagram}
                aria-label={t('sf.footer.instagram_aria')}
                target="_blank"
                rel="noopener noreferrer"
                className={circleBtn}
              >
                <Instagram size={15} strokeWidth={1.5} />
              </a>
            </li>
            ) : null}
            {b.facebook.trim() ? (
            <li>
              <a
                href={b.facebook}
                aria-label={t('sf.footer.facebook_aria')}
                target="_blank"
                rel="noopener noreferrer"
                className={circleBtn}
              >
                <Facebook size={15} strokeWidth={1.5} />
              </a>
            </li>
            ) : null}
            {b.tiktok.trim() ? (
            <li>
              <a
                href={b.tiktok}
                aria-label={t('sf.footer.tiktok_aria')}
                target="_blank"
                rel="noopener noreferrer"
                className={circleBtn}
              >
                <TikTokGlyph className="h-[15px] w-[15px]" />
              </a>
            </li>
            ) : null}
            {b.youtube.trim() ? (
            <li>
              <a
                href={b.youtube}
                aria-label={t('sf.footer.youtube_aria')}
                target="_blank"
                rel="noopener noreferrer"
                className={circleBtn}
              >
                <Youtube size={15} strokeWidth={1.5} aria-hidden />
              </a>
            </li>
            ) : null}
            {b.whatsapp.trim() ? (
            <li>
              <a
                href={b.whatsapp}
                aria-label={t('sf.footer.whatsapp_aria')}
                target="_blank"
                rel="noopener noreferrer"
                className={circleBtn}
              >
                <WhatsAppGlyph className="h-[15px] w-[15px]" />
              </a>
            </li>
            ) : null}
          </ul>

          {b.showAgencyCredit && b.agencyUrl.trim() ? (
            <a
              className="footer-agency-link footer-agency-link--dark"
              target="_blank"
              rel="noopener noreferrer"
              href={b.agencyUrl}
            >
              <ImpactStudioAgencyMark className="text-[#1a1a1a]" />
              {t('sf.footer.agency_credit')}
            </a>
          ) : null}
        </div>
      </div>
    </div>
  )
}
