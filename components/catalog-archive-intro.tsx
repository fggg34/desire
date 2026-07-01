import { cn } from '@/lib/utils'

const BG = '#4a0001'
const FG = '#edebde'
const LOGO_MARK_FILL = '#eceade'

function CatalogArchiveLogoMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 131.95 129.42"
      className={cn('block h-full w-full', className)}
      aria-hidden
    >
      <g fill={LOGO_MARK_FILL}>
        <path d="M91.8,104.53c-5.04,3.4-9.82,5.98-14.34,7.8-5.43,2.15-12.2,3.23-20.34,3.23-.59,0-1.16-.02-1.73-.03h-.05c-8.62-.27-16.27-2.52-22.91-6.81-7.08-4.55-12.57-10.81-16.45-18.76-3.65-7.45-5.56-15.85-5.8-25.21v-.07c.23-9.34,2.15-17.75,5.8-25.2,3.88-7.95,9.38-14.22,16.45-18.77,6.64-4.27,14.29-6.54,22.91-6.81h.05c.57-.02,1.14-.03,1.73-.03,8.14,0,14.91,1.08,20.34,3.24,4.52,1.8,9.29,4.39,14.34,7.78,1.01.66,2.02,1.36,3.04,2.1l1.11-1.48c-1.53-1.08-2.99-2.07-4.37-2.97-2.76-1.82-5.24-3.33-7.46-4.5-3.33-1.8-7.33-3.24-12.02-4.35-.59-.13-1.19-.27-1.8-.39-.07-.02-.15-.03-.22-.03-4.25-.84-9.18-1.24-14.81-1.24h-.92c-10.35,0-19.66,2.28-27.92,6.84-8.25,4.57-14.72,10.91-19.41,19.04-1.61,2.81-2.94,5.71-4,8.77-2.02,5.43-3.02,11.19-3.02,17.29,0,.25,0,.5.02.74-.02.24-.02.49-.02.74,0,6.15,1.02,11.97,3.07,17.43,1.04,3.01,2.37,5.88,3.95,8.64,4.69,8.13,11.16,14.49,19.41,19.04,8.25,4.55,17.56,6.84,27.92,6.84h.92c5.63,0,10.55-.4,14.81-1.24.08-.02.15-.02.22-.03.6-.12,1.21-.25,1.8-.39,4.69-1.11,8.69-2.55,12.02-4.34,2.22-1.19,4.71-2.69,7.46-4.52,1.38-.91,2.84-1.9,4.37-2.98l-1.11-1.48c-1.02.74-2.03,1.45-3.04,2.1" />
        <path d="M123.36,31.35c-5.73-9.68-14.15-17.33-25.24-22.93C87.02,2.81,73.82,0,58.55,0H20.09v.37c.5.37.94.87,1.31,1.48h34.93c21.56,0,37.87,5.8,48.91,17.38,11.03,11.6,16.54,27.36,16.54,47.33,0,18.74-5.06,33.6-15.16,44.56-10.1,10.98-25.33,16.46-45.67,16.46H21.42c-.39.6-.82,1.09-1.33,1.48v.37h38.64c16.15,0,29.7-2.92,40.67-8.77,10.97-5.87,19.14-13.72,24.51-23.58,5.36-9.85,8.03-20.94,8.03-33.28s-2.86-22.78-8.59-32.44" />
      </g>
    </svg>
  )
}

export type CatalogArchiveIntroProps = {
  title: string
  eyebrow?: string
  /** Sanitized HTML (use `sanitizeProductHtml` on the server). */
  descriptionHtml?: string | null
  ctaHref?: string
  ctaLabel?: string
  /** Visually hide description (kept in DOM for SEO). */
  hideDescription?: boolean
}

/**
 * Full-bleed editorial banner shown above the filters and product grid on shop and
 * category archives. It breaks out of the parent's horizontal/top padding so it spans
 * the full viewport width while remaining a self-contained component.
 */
export function CatalogArchiveIntro({
  title,
  descriptionHtml,
  hideDescription = false,
}: CatalogArchiveIntroProps) {
  const hasDesc = Boolean(descriptionHtml?.trim())

  return (
    <header
      className={cn(
        // Break out of CatalogView's px-6 md:px-10 lg:px-14 + py-10 md:py-14
        '-mx-6 -mt-10 mb-8 md:-mx-10 md:-mt-14 md:mb-10 lg:-mx-14',
        'relative overflow-hidden'
      )}
      style={{ backgroundColor: BG, color: FG }}
    >
      {/* Hairline accents on top/bottom */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{ backgroundColor: 'rgba(237, 235, 222, 0.12)' }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
        style={{ backgroundColor: 'rgba(237, 235, 222, 0.12)' }}
        aria-hidden
      />

      <div className="relative flex items-center gap-6 px-6 py-5 md:gap-10 md:px-10 md:py-7 lg:px-14">
        {/* Left: title + optional description */}
        <div className="min-w-0 flex-1" style={{ color: FG }}>
          <h1
            className={cn(
              'font-serif font-light',
              'text-[20px] leading-[1.1] tracking-[0.02em]',
              'md:text-[2rem] lg:text-[2.25rem]'
            )}
            style={{ color: FG }}
          >
            {title}
          </h1>

          {hasDesc && (
            <div
              className={cn(
                'product-description hidden mt-2 max-w-[62ch] text-[12.5px] leading-[1.6] md:text-[13px]',
                '[&_p]:text-inherit',
                '[&_p+p]:mt-1.5',
                '[&_strong]:text-[#edebde] [&_strong]:font-medium',
                '[&_a]:text-[#edebde] [&_a]:underline [&_a]:decoration-[#edebde]/40 [&_a]:underline-offset-[4px] hover:[&_a]:decoration-[#edebde]/70',
                hideDescription && 'hidden'
              )}
              style={{ color: '#edebde' }}
              dangerouslySetInnerHTML={{ __html: descriptionHtml!.trim() }}
            />
          )}
        </div>

        {/* Right: brand monogram + wordmark composition */}
        <div
          className="relative hidden shrink-0 items-center md:flex"
          aria-hidden
        >

          <div className="relative flex items-center gap-4" style={{ color: FG }}>
            <div
              className="relative h-[72px] w-[54px] shrink-0 lg:h-[88px] lg:w-[66px]"
              aria-hidden
            >
              <CatalogArchiveLogoMark className="pointer-events-none absolute inset-0 opacity-25 blur-[1.2px]" />
              <CatalogArchiveLogoMark className="relative z-[1]" />
            </div>

            <div className="flex flex-col leading-none" style={{ color: 'rgba(237, 235, 222, 0.92)' }}>
              <span className="font-serif text-[10px] tracking-[0.42em]">DESIRE</span>
              
              <span className="mt-1 font-serif text-[10px] tracking-[0.42em]">CENTER</span>
              <span
                className="mt-2 font-serif text-[9px] italic tracking-[0.18em]"
                style={{ color: 'rgba(237, 235, 222, 0.6)' }}
              >
                Parfumeri · Est. 1997
              </span>
            </div>
          </div>
        </div>

        <span
          className="relative h-11 w-[2.75rem] shrink-0 md:hidden"
          aria-hidden
          style={{ color: FG }}
        >
          <CatalogArchiveLogoMark className="opacity-90" />
        </span>
      </div>
    </header>
  )
}
