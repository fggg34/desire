'use client'

import { CartProvider } from '@/lib/cart-context'
import { AnnouncementBar } from './announcement-bar'
import { Header } from './header'
import { CartDrawer } from './cart-drawer'
import { CartDrawerBoundary } from './cart-drawer-boundary'
import { Footer } from './footer'
import { FirstOrderLoginPopup } from './first-order-login-popup'
import type { AnnouncementItem, NavCategory } from '@/lib/site-settings'
import type { FirstOrderLoginPopupConfig } from '@/lib/first-order-login-popup-config'
import type { ResolvedFooter } from '@/lib/footer-config'

export function StorefrontLayoutClient({
  children,
  logoUrl,
  announcements,
  navCategories,
  giftCardSlug,
  showGiftCardInNav = true,
  footer,
  firstOrderLoginPopup,
  hideHeader = false,
  hideFooter = false,
  hideAnnouncementBar = false,
}: {
  children: React.ReactNode
  logoUrl?: string | null
  announcements: AnnouncementItem[]
  navCategories: NavCategory[]
  giftCardSlug?: string | null
  showGiftCardInNav?: boolean
  footer: ResolvedFooter
  firstOrderLoginPopup: FirstOrderLoginPopupConfig
  hideHeader?: boolean
  hideFooter?: boolean
  hideAnnouncementBar?: boolean
}) {
  return (
    <CartProvider>
      {!hideAnnouncementBar && <AnnouncementBar items={announcements} />}
      {!hideHeader && (
        <Header
          logoUrl={logoUrl}
          navCategories={navCategories}
          giftCardSlug={giftCardSlug ?? null}
          showGiftCardInNav={showGiftCardInNav}
        />
      )}
      <main>{children}</main>
      <FirstOrderLoginPopup copy={firstOrderLoginPopup} />
      <CartDrawerBoundary>
        <CartDrawer />
      </CartDrawerBoundary>
      {!hideFooter && <Footer config={footer} />}
    </CartProvider>
  )
}
