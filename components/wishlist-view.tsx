'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import { useWishlist } from '@/lib/wishlist-store'
import { ProductCard } from '@/components/product-card'
import { useT } from '@/lib/i18n/use-t'

type WishlistViewProps = {
  /** Full storefront page (`/wishlist`) vs in-account main column (`/account/wishlist`). */
  variant: 'standalone' | 'account'
}

export function WishlistView({ variant }: WishlistViewProps) {
  const t = useT()
  const { items, clear } = useWishlist()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const count = mounted ? items.length : 0

  const grid = (
    <>
      {!mounted ? (
        <div className="min-h-[40vh]" />
      ) : count === 0 ? (
        <EmptyState t={t} />
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
            {items.map((product) => (
              <li key={product.id} className="min-w-0">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>

          <div className="mt-12 border-t border-border pt-8">
            <Link
              href="/shop"
              className="text-sm text-foreground underline underline-offset-2 hover:opacity-80"
            >
              {t('sf.wishlist_page.back_to_shop')}
            </Link>
          </div>
        </>
      )}
    </>
  )

  if (variant === 'account') {
    return (
      <div className="space-y-8">
        <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-border pb-6">
          <div>
            <h2 className="font-serif text-xl text-foreground md:text-2xl">{t('sf.wishlist_page.title')}</h2>
            {mounted && count > 0 && (
              <p className="mt-1 text-sm text-muted-foreground">
                {count}{' '}
                {count === 1 ? t('sf.catalog.product_singular') : t('sf.catalog.product_plural')}
              </p>
            )}
          </div>
          {mounted && count > 0 && (
            <button
              type="button"
              onClick={clear}
              className="shrink-0 text-sm text-foreground underline underline-offset-2 hover:opacity-80"
            >
              {t('sf.wishlist_page.clear_all')}
            </button>
          )}
        </header>
        <section>{grid}</section>
      </div>
    )
  }

  return (
    <>
      <header className="border-b border-border">
        <div className="mx-auto max-w-[1440px] px-[15px] py-8 md:px-10 md:py-10 lg:px-14">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h1 className="font-serif text-2xl font-normal text-foreground md:text-3xl">
              {t('sf.wishlist_page.title')}
            </h1>
            {mounted && count > 0 && (
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>
                  {count}{' '}
                  {count === 1 ? t('sf.catalog.product_singular') : t('sf.catalog.product_plural')}
                </span>
                <button
                  type="button"
                  onClick={clear}
                  className="text-foreground underline underline-offset-2 hover:opacity-80"
                >
                  {t('sf.wishlist_page.clear_all')}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1440px] px-[15px] py-8 md:px-10 md:py-10 lg:px-14">{grid}</section>
    </>
  )
}

function EmptyState({ t }: { t: (k: string) => string }) {
  return (
    <div className="py-16 text-center md:py-20">
      <Heart
        className="mx-auto h-8 w-8 text-muted-foreground"
        strokeWidth={1.5}
        aria-hidden
      />
      <p className="mt-6 text-muted-foreground">{t('sf.wishlist_page.empty_sub')}</p>
      <Link
        href="/shop"
        className="mt-4 inline-block text-sm text-foreground underline underline-offset-2 hover:opacity-80"
      >
        {t('sf.cart_page.go_to_shop')}
      </Link>
    </div>
  )
}
