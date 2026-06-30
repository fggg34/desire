import { SiteSettingsForm } from '@/components/admin/settings/site-settings-form'
import { AnnouncementBarForm } from '@/components/admin/settings/announcement-bar-form'
import { NavigationForm } from '@/components/admin/settings/navigation-form'
import { CatalogFacetForm } from '@/components/admin/settings/catalog-facet-form'
import { FirstOrderExclusionsForm } from '@/components/admin/settings/first-order-exclusions-form'
import { FirstOrderLoginPopupForm } from '@/components/admin/settings/first-order-login-popup-form'
import { CandleGiftSetForm } from '@/components/admin/settings/candle-gift-set-form'
import { prisma } from '@/lib/prisma'
import {
  ANNOUNCEMENT_DEFAULTS,
  NAV_DEFAULTS,
  SITE_SETTINGS_ID,
  buildDefaultNavigation,
  parseAnnouncements,
  parseNavigation,
} from '@/lib/site-settings'
import { getCatalogFacets, getStorefrontProducts } from '@/lib/catalog'
import { parseCatalogFacetConfig } from '@/lib/catalog-facet-config'
import { parseFirstOrderExclusions } from '@/lib/first-order-exclusions'
import { parseFirstOrderLoginPopupConfig } from '@/lib/first-order-login-popup-config'
import { parseCandleGiftSetConfig } from '@/lib/candle-gift-set-config'

export const dynamic = 'force-dynamic'

export default async function AdminSettingsPage() {
  let initialLogoUrl = ''
  let initialFaviconUrl = ''
  let initialOrderNotifyEmail = ''
  let initialAnnouncements = ANNOUNCEMENT_DEFAULTS
  let initialNavigation = NAV_DEFAULTS
  let initialShowGiftCardInNav = true
  let initialCatalogFacetConfig = parseCatalogFacetConfig(null)
  let catalogAttributeOptions: { slug: string; name: string }[] = []
  let brandOptionsForFirstOrder: { id: string; name: string }[] = []
  let initialFirstOrderExclusions = parseFirstOrderExclusions(null)
  let initialFirstOrderLoginPopup = parseFirstOrderLoginPopupConfig(null)
  let initialCandleGiftSet = parseCandleGiftSetConfig(null)

  try {
    const row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: {
        logoUrl: true,
        faviconUrl: true,
        orderNotifyEmail: true,
        announcements: true,
        navigation: true,
        showGiftCardInNav: true,
        catalogFacetConfig: true,
        firstOrderExclusions: true,
        firstOrderLoginPopup: true,
        candleGiftSet: true,
      },
    })
    initialLogoUrl = row?.logoUrl?.trim() ?? ''
    initialFaviconUrl = row?.faviconUrl?.trim() ?? ''
    initialOrderNotifyEmail = row?.orderNotifyEmail?.trim() ?? ''

    if (row?.announcements != null) {
      initialAnnouncements = parseAnnouncements(row.announcements)
    }

    const parsedNav = parseNavigation(row?.navigation)
    if (parsedNav.length > 0) {
      initialNavigation = parsedNav
    } else {
      initialNavigation = await buildDefaultNavigation()
    }
    if (row?.showGiftCardInNav === false) {
      initialShowGiftCardInNav = false
    }

    initialCatalogFacetConfig = parseCatalogFacetConfig(row?.catalogFacetConfig)
    initialFirstOrderExclusions = parseFirstOrderExclusions(row?.firstOrderExclusions)
    initialFirstOrderLoginPopup = parseFirstOrderLoginPopupConfig(row?.firstOrderLoginPopup)
    initialCandleGiftSet = parseCandleGiftSetConfig(row?.candleGiftSet)
  } catch (e) {
    console.error('[admin/settings] core settings load failed', e)
    initialLogoUrl = ''
    initialFaviconUrl = ''
    initialOrderNotifyEmail = ''
    initialAnnouncements = ANNOUNCEMENT_DEFAULTS
    try {
      initialNavigation = await buildDefaultNavigation()
    } catch {
      initialNavigation = NAV_DEFAULTS
    }
    initialShowGiftCardInNav = true
  }

  try {
    const products = await getStorefrontProducts({ omitArchiveExcluded: true })
    const facets = getCatalogFacets(products)
    catalogAttributeOptions = facets.attributes
      .map((a) => ({ slug: a.slug, name: a.name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  } catch {
    catalogAttributeOptions = []
  }

  try {
    brandOptionsForFirstOrder = await prisma.brand.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    })
  } catch {
    brandOptionsForFirstOrder = []
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-2xl font-semibold tracking-tight">Settings</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Global storefront options — logo, favicon, order-alert email, announcement bar, main navigation,
          shop/archive filter layout, first-order discount exclusions, first-order login popup copy,
          and candle gift set promo.
        </p>
      </div>

      <SiteSettingsForm
        initialLogoUrl={initialLogoUrl}
        initialFaviconUrl={initialFaviconUrl}
        initialOrderNotifyEmail={initialOrderNotifyEmail}
      />
      <AnnouncementBarForm initialItems={initialAnnouncements} />
      <NavigationForm
        initialCategories={initialNavigation}
        initialShowGiftCardInNav={initialShowGiftCardInNav}
      />
      <CatalogFacetForm
        initialConfig={initialCatalogFacetConfig}
        attributeOptions={catalogAttributeOptions}
      />
      <FirstOrderExclusionsForm
        initialExclusions={initialFirstOrderExclusions}
        brands={brandOptionsForFirstOrder}
      />
      <FirstOrderLoginPopupForm initialConfig={initialFirstOrderLoginPopup} />
      <CandleGiftSetForm initialConfig={initialCandleGiftSet} />
    </div>
  )
}
