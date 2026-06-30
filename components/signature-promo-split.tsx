'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export type PromoColumn = {
  image: string
  imageAlt: string
  /** Optional image below `md`; falls back to `image`. */
  mobileImage?: string
  mobileImageAlt?: string
  label: string
  cta: string
  href: string
  ctaHref: string
}

const DEFAULT_COLUMNS: PromoColumn[] = [
  {
    image:
      'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1600&q=85',
    imageAlt: 'Les Signatures fragrance collection',
    label: 'Les signatures',
    cta: 'Shop the collection',
    href: '/shop',
    ctaHref: '/shop',
  },
  {
    image:
      'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'Your scented gift offer',
    label: 'Your scented present',
    cta: 'Enjoy the offer',
    href: '/shop?sort=newest',
    ctaHref: '/shop?sort=newest',
  },
]

const DESKTOP_WIDE_FLEX = 2.25
const DESKTOP_NARROW_FLEX = 1
const DESKTOP_WIDE_WIDTH_PCT = `${(DESKTOP_WIDE_FLEX / (DESKTOP_WIDE_FLEX + DESKTOP_NARROW_FLEX)) * 100}%`
const DESKTOP_HOVER_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)'
const DESKTOP_HOVER_MS = 700

function desktopGridTemplateColumns(focusIndex: number): string {
  const wide = `${DESKTOP_WIDE_FLEX}fr`
  const narrow = `${DESKTOP_NARROW_FLEX}fr`
  return focusIndex === 0 ? `${wide} ${narrow}` : `${narrow} ${wide}`
}

export function SignaturePromoSplit({
  columns = DEFAULT_COLUMNS,
}: {
  columns?: PromoColumn[]
}) {
  const [focus, setFocus] = useState(0)
  const desktopGridColumns = desktopGridTemplateColumns(focus)

  if (!columns.length) return null

  return (
    <section
      className="w-full px-4 py-10 md:px-10 md:py-14 lg:px-14 lg:py-16"
      aria-label="Signature promotions"
      onMouseLeave={() => setFocus(0)}
    >
      <div className="w-full">
        {/* Mobile */}
        <div className="flex flex-col gap-8 md:hidden">
          {columns.map((column, i) => (
            <PromoColumnBlock
              key={`${column.label}-${i}`}
              layout="mobile"
              column={column}
              columnIndex={i}
              emphasis={focus === i}
              onHover={() => setFocus(i)}
            />
          ))}
        </div>

        {/* Desktop: locked image height + width hover */}
        <div className="hidden md:block">
          <div className="relative w-full">
            <div
              aria-hidden
              className="pointer-events-none invisible max-w-full"
              style={{ width: DESKTOP_WIDE_WIDTH_PCT }}
            >
              <div className="aspect-[2751/1043] w-full" />
            </div>
            <div
              className="absolute inset-0 grid gap-2 transition-[grid-template-columns] duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none"
              style={{
                gridTemplateColumns: desktopGridColumns,
                transitionDuration: `${DESKTOP_HOVER_MS}ms`,
                transitionTimingFunction: DESKTOP_HOVER_EASE,
              }}
            >
              {columns.map((column, i) => (
                <PromoColumnBlock
                  key={`${column.label}-img-${i}`}
                  layout="desktop-image"
                  column={column}
                  columnIndex={i}
                  emphasis={focus === i}
                  onHover={() => setFocus(i)}
                />
              ))}
            </div>
          </div>
          <div
            className="mt-4 grid gap-2 transition-[grid-template-columns] duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none sm:mt-5"
            style={{
              gridTemplateColumns: desktopGridColumns,
              transitionDuration: `${DESKTOP_HOVER_MS}ms`,
              transitionTimingFunction: DESKTOP_HOVER_EASE,
            }}
          >
            {columns.map((column, i) => (
              <PromoColumnCaption key={`${column.label}-cap-${i}`} column={column} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function PromoColumnCaption({
  column,
  variant = 'desktop',
}: {
  column: PromoColumn
  variant?: 'mobile' | 'desktop'
}) {
  const isMobile = variant === 'mobile'

  return (
    <div className="flex min-w-0 flex-col items-start justify-between gap-3 px-0.5 sm:flex-row sm:gap-4">
      <p
        className={cn(
          'text-left font-medium uppercase leading-relaxed text-black',
          isMobile
            ? 'text-[12px] tracking-[0.2em]'
            : 'text-[10px] tracking-[0.2em] md:text-[11px] md:tracking-[0.24em]'
        )}
      >
        {column.label}
      </p>
      <Link
        href={column.ctaHref}
        className={cn(
          'inline-flex shrink-0 items-center text-right font-medium uppercase text-black underline decoration-black decoration-1 underline-offset-[7px] transition-colors hover:text-black/70',
          isMobile
            ? 'text-[12px] tracking-[0.2em]'
            : 'text-[10px] tracking-[0.2em] md:text-[11px] md:tracking-[0.24em]'
        )}
      >
        {column.cta}
      </Link>
    </div>
  )
}

function PromoColumnBlock({
  column,
  columnIndex,
  layout,
  emphasis,
  onHover,
}: {
  column: PromoColumn
  columnIndex: number
  layout: 'mobile' | 'desktop-image'
  emphasis: boolean
  onHover: () => void
}) {
  const isPrimaryColumn = columnIndex === 0
  const mobileSrc = column.mobileImage?.trim()
    ? column.mobileImage.trim()
    : column.image
  const mobileAlt =
    column.mobileImage?.trim() !== ''
      ? column.mobileImageAlt?.trim() || column.imageAlt
      : column.imageAlt

  const imageLink = (
    <Link
      href={column.href}
      className={cn(
        'relative block w-full min-w-0 overflow-hidden bg-[#f5f5f3]',
        layout === 'mobile' && 'aspect-[822/709]',
        layout === 'desktop-image' && 'h-full min-h-0'
      )}
    >
      {layout === 'mobile' ? (
        <Image
          src={mobileSrc}
          alt={mobileAlt}
          fill
          sizes="100vw"
          className={cn(
            'object-center',
            isPrimaryColumn ? 'object-contain' : 'object-cover'
          )}
          priority={false}
        />
      ) : (
        <Image
          src={column.image}
          alt={column.imageAlt}
          fill
          sizes="(max-width: 1280px) 42vw, 52vw"
          className={cn(
            'h-full w-full object-cover object-center transition-opacity duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none',
            emphasis && 'md:opacity-95'
          )}
          priority={false}
        />
      )}
    </Link>
  )

  if (layout === 'desktop-image') {
    return (
      <article
        className="flex h-full min-w-0 flex-col outline-none"
        onMouseEnter={onHover}
      >
        {imageLink}
      </article>
    )
  }

  return (
    <article
      className="flex w-full min-w-0 flex-col gap-5 outline-none"
      onMouseEnter={onHover}
    >
      {imageLink}
      <PromoColumnCaption column={column} variant="mobile" />
    </article>
  )
}
