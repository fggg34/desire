import { getSiteSettings } from '@/lib/site-settings'
import { getRequestLocale } from '@/lib/i18n/locale'
import { getFooterResolvedForRequest } from '@/lib/footer-config'
import { StorefrontLayoutClient } from './storefront-layout-client'

/** Resolve the slug of the published gift-card product (if any) so the header can link to it. */
async function getGiftCardSlug(): Promise<string | null> {
  try {
    const { prisma } = await import('@/lib/prisma')
    const product = await prisma.product.findFirst({
      where: { isGiftCard: true, status: 'published' },
      select: { slug: true },
      orderBy: { updatedAt: 'desc' },
    })
    return product?.slug ?? null
  } catch {
    return null
  }
}

export async function StorefrontLayout({
  children,
  hideHeader = false,
  hideFooter = false,
  hideAnnouncementBar = false,
}: {
  children: React.ReactNode
  /** Minimal chrome (e.g. checkout): no main site header. */
  hideHeader?: boolean
  /** Minimal chrome (e.g. checkout): no site footer. */
  hideFooter?: boolean
  /** Minimal chrome (e.g. checkout): no announcement strip. */
  hideAnnouncementBar?: boolean
}) {
  const [settings, giftCardSlug, locale] = await Promise.all([
    getSiteSettings(),
    getGiftCardSlug(),
    getRequestLocale(),
  ])
  const footer = await getFooterResolvedForRequest(locale)
  return (
    <StorefrontLayoutClient
      logoUrl={settings.logoUrl}
      announcements={settings.announcements}
      navCategories={settings.navigation}
      giftCardSlug={giftCardSlug}
      showGiftCardInNav={settings.showGiftCardInNav}
      footer={footer}
      firstOrderLoginPopup={settings.firstOrderLoginPopup}
      hideHeader={hideHeader}
      hideFooter={hideFooter}
      hideAnnouncementBar={hideAnnouncementBar}
    >
      {children}
    </StorefrontLayoutClient>
  )
}
