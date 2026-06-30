'use client'

import Link from 'next/link'
import { Compass } from 'lucide-react'
import type { Product } from '@/lib/data'
import { ProductCard } from '@/components/product-card'
import { useT } from '@/lib/i18n/use-t'
import { cn } from '@/lib/utils'

type Props = {
  suggestedProducts: Product[]
  giftCardHref?: string | null
}

const primaryBtnCls =
  'inline-flex h-12 items-center justify-center border border-[#490004] bg-[#490004] px-8 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#F5F4EB] transition-colors hover:bg-transparent hover:text-[#490004]'

const secondaryBtnCls =
  'inline-flex h-12 items-center justify-center border border-foreground/25 bg-transparent px-8 text-[11px] font-semibold uppercase tracking-[0.28em] text-foreground transition-colors hover:border-foreground hover:bg-foreground/5'

export function NotFoundPage({ suggestedProducts, giftCardHref }: Props) {
  const t = useT()

  const quickLinks = [
    { href: '/shop', label: t('sf.nav.shop') },
    { href: '/brands', label: t('sf.nav.brands') },
    { href: '/cart', label: t('sf.nav.cart') },
    { href: '/account', label: t('sf.nav.account') },
    ...(giftCardHref ? [{ href: giftCardHref, label: t('sf.nav.gift_card') }] : []),
  ]

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-[#F5F4EB]/40">
        <div className="mx-auto max-w-[1440px] px-[15px] py-10 md:px-10 md:py-14 lg:px-14">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#490004]">
              {t('sf.not_found.kicker')}
            </p>
            <p
              className="mt-4 font-serif text-[clamp(4.5rem,18vw,7.5rem)] leading-none text-[#241413]/12"
              aria-hidden
            >
              404
            </p>
            <h1 className="mt-2 font-serif text-2xl font-normal text-foreground md:text-[2rem]">
              {t('sf.not_found.title')}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-[15px]">
              {t('sf.not_found.body')}
            </p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link href="/shop" className={primaryBtnCls}>
                {t('sf.not_found.browse_shop')}
              </Link>
              <Link href="/" className={secondaryBtnCls}>
                {t('sf.not_found.back_home')}
              </Link>
            </div>
          </div>
        </div>
      </header>

      <section
        className="border-b border-border"
        aria-label={t('sf.not_found.quick_links_aria')}
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-x-2 gap-y-2 px-[15px] py-5 md:px-10 lg:px-14">
          <Compass className="mr-1 h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
          {quickLinks.map((link, index) => (
            <span key={link.href} className="inline-flex items-center gap-2">
              {index > 0 ? (
                <span className="text-muted-foreground/50" aria-hidden>
                  ·
                </span>
              ) : null}
              <Link
                href={link.href}
                className="text-[12px] uppercase tracking-[0.18em] text-foreground/80 underline-offset-4 transition-colors hover:text-[#490004] hover:underline"
              >
                {link.label}
              </Link>
            </span>
          ))}
        </div>
      </section>

      {suggestedProducts.length > 0 ? (
        <section className="mx-auto max-w-[1440px] px-[15px] py-10 md:px-10 md:py-14 lg:px-14">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
            <h2 className="font-serif text-xl text-foreground md:text-2xl">
              {t('sf.not_found.suggested_title')}
            </h2>
            <Link
              href="/shop"
              className="text-sm text-foreground underline underline-offset-2 hover:opacity-80"
            >
              {t('sf.common.view_all')}
            </Link>
          </div>
          <ul
            className={cn(
              'mt-8 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4 lg:gap-x-8',
              suggestedProducts.length < 4 && 'md:max-w-4xl',
            )}
          >
            {suggestedProducts.map((product) => (
              <li key={product.id} className="min-w-0">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
