import Link from 'next/link'
import { Facebook, Instagram, Youtube } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FaqSocialLink, FaqStructured } from '@/lib/cms-structured-pages'

/** Matches `LinkList` in `components/footer.tsx` */
export const footerMenuLinkClassName =
  'text-[12.5px] leading-[1.55] text-[#3a3a3a] transition-colors hover:text-[#490004]'

/** Matches footer column titles in `LinkColumns` */
export const footerMenuSectionTitleClassName =
  'text-[12px] font-semibold tracking-[0.05em] text-[#1a1a1a]'

function TikTokGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  )
}

function FaqSocialIcon({ label }: { label: string }) {
  const k = label.toLowerCase()
  if (k.includes('instagram')) return <Instagram className="h-4 w-4" strokeWidth={1.5} aria-hidden />
  if (k.includes('facebook')) return <Facebook className="h-4 w-4" strokeWidth={1.5} aria-hidden />
  if (k.includes('tiktok')) return <TikTokGlyph className="h-4 w-4" />
  if (k.includes('youtube') || k.includes('youtu')) return <Youtube className="h-4 w-4" strokeWidth={1.5} aria-hidden />
  return <span className="text-[10px] font-semibold uppercase tracking-wide">{label.slice(0, 2)}</span>
}

type TopicGroup = { id: string; label: string }

export function FaqTopicLinksFooterStyle({ groups }: { groups: TopicGroup[] }) {
  return (
    <ul className="space-y-1.5">
      {groups.map((g) => (
        <li key={g.id}>
          <a href={`#${g.id}`} className={footerMenuLinkClassName}>
            {g.label}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function ContactQuickLinksFooterStyle({
  links,
}: {
  links: readonly { href: string; label: string }[]
}) {
  return (
    <ul className="space-y-1.5">
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className={footerMenuLinkClassName}>
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  )
}

type SupportPick = Pick<
  FaqStructured,
  | 'openingHoursTitle'
  | 'openingHoursLines'
  | 'getInTouchTitle'
  | 'phone'
  | 'email'
  | 'followUsTitle'
  | 'socialLinks'
>

export type FaqSupportBlocksProps = {
  s: SupportPick
  /** Tighter vertical rhythm (e.g. contact sidebar). */
  compact?: boolean
}

/** Opening hours, phone/email, social — same blocks as FAQ left column. */
export function FaqSupportBlocks({ s, compact = false }: FaqSupportBlocksProps) {
  const sec = compact ? 'border-t border-foreground/10 pt-4' : 'border-t border-foreground/10 pt-5'
  const gap = compact ? 'mt-3' : 'mt-3.5'

  return (
    <>
      <div className={sec}>
        <p className={footerMenuSectionTitleClassName}>{s.openingHoursTitle}</p>
        <ul className={cn('space-y-1 text-[12.5px] leading-relaxed text-[#3a3a3a]', gap)}>
          {(s.openingHoursLines ?? []).map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </div>

      <div className={sec}>
        <p className={footerMenuSectionTitleClassName}>{s.getInTouchTitle}</p>
        <div className={cn('space-y-1 text-[12.5px] text-[#3a3a3a]', gap)}>
          {s.phone.trim() ? (
            <p>
              <a
                href={`tel:${s.phone.replace(/\s/g, '')}`}
                className={cn(footerMenuLinkClassName, 'inline')}
              >
                {s.phone}
              </a>
            </p>
          ) : null}
          {s.email.trim() ? (
            <p>
              <a href={`mailto:${s.email.trim()}`} className={cn(footerMenuLinkClassName, 'inline')}>
                {s.email.trim()}
              </a>
            </p>
          ) : null}
        </div>
      </div>

      <div className={sec}>
        <p className={footerMenuSectionTitleClassName}>{s.followUsTitle}</p>
        <ul className={cn('flex flex-wrap gap-2', gap)}>
          {(s.socialLinks ?? []).map((link: FaqSocialLink, i: number) => {
            if (!link.href.trim()) return null
            return (
              <li key={`${link.href}-${i}`}>
                <a
                  href={link.href.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-8 w-8 items-center justify-center border border-foreground/15 text-foreground transition-colors hover:border-foreground/40"
                  aria-label={link.label.trim() || 'Social link'}
                >
                  <FaqSocialIcon label={link.label.trim() || link.href} />
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}
