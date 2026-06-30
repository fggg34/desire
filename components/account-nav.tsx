'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/use-t'
import { SignOutConfirmButton } from '@/components/sign-out-confirm-button'
import { CASHBACK_ENABLED } from '@/lib/cashback'

export type AccountNavItem = {
  labelKey: string
  href: string
  match?: 'exact' | 'prefix'
  /** If true, link is shown only in the mobile account tab strip (not the desktop sidebar). */
  mobileOnly?: boolean
}

const NAV: AccountNavItem[] = [
  { labelKey: 'sf.account.overview', href: '/account', match: 'exact' },
  { labelKey: 'sf.account.orders', href: '/account/orders' },
  { labelKey: 'sf.nav.wishlist', href: '/account/wishlist', mobileOnly: true },
  ...(CASHBACK_ENABLED
    ? [{ labelKey: 'sf.account.cashback', href: '/account/cashback' } satisfies AccountNavItem]
    : [
        {
          labelKey: 'sf.account.gift_balance',
          href: '/account/gift-balance',
        } satisfies AccountNavItem,
      ]),
  { labelKey: 'sf.account.addresses', href: '/account/addresses' },
  { labelKey: 'sf.account.profile', href: '/account/profile' },
  { labelKey: 'sf.account.password', href: '/account/password' },
]

function isActive(pathname: string, item: AccountNavItem) {
  if (item.match === 'exact') return pathname === item.href
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

export function AccountNavMobile() {
  const pathname = usePathname()
  const t = useT()
  return (
    <nav
      aria-label={t('sf.account.nav_aria')}
      className="lg:hidden border-b border-border bg-background"
    >
      <ul className="flex overflow-x-auto px-4 md:px-8">
        {NAV.map((item) => {
          const active = isActive(pathname, item)
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                className={cn(
                  'inline-block px-4 py-3.5 text-sm',
                  active ? 'font-medium text-foreground' : 'text-muted-foreground'
                )}
              >
                <span
                  className={cn(
                    'pb-3 border-b-2',
                    active ? 'border-foreground' : 'border-transparent'
                  )}
                >
                  {t(item.labelKey)}
                </span>
              </Link>
            </li>
          )
        })}
        <li className="shrink-0 ml-auto">
          <SignOutConfirmButton variant="account-mobile-strip" />
        </li>
      </ul>
    </nav>
  )
}

export function AccountNavSidebar() {
  const pathname = usePathname()
  const t = useT()
  return (
    <nav aria-label={t('sf.account.nav_aria')} className="flex flex-col sticky top-24">
      <ul className="mt-3 flex flex-col">
        {NAV.filter((item) => !item.mobileOnly).map((item) => {
          const active = isActive(pathname, item)
          return (
            <li key={item.href} className="border-b border-foreground/10">
              <Link
                href={item.href}
                className={cn(
                  'flex items-center justify-between py-3.5 text-[12px] uppercase tracking-[0.24em] transition-colors',
                  active
                    ? 'text-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <span>{t(item.labelKey)}</span>
                {active && <span aria-hidden>→</span>}
              </Link>
            </li>
          )
        })}
      </ul>
      <SignOutConfirmButton variant="account-sidebar" />
    </nav>
  )
}
