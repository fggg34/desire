import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import {
  SITE_SETTINGS_ID,
  parseAnnouncements,
  parseNavigation,
} from '@/lib/site-settings'
import { sanitizeCatalogFacetConfigForSave, tryLoadCatalogFacetConfigJson } from '@/lib/catalog-facet-config'
import {
  parseFirstOrderExclusions,
  sanitizeFirstOrderExclusionsForSave,
} from '@/lib/first-order-exclusions'
import {
  parseFirstOrderLoginPopupConfig,
  sanitizeFirstOrderLoginPopupForSave,
} from '@/lib/first-order-login-popup-config'
import {
  parseCandleGiftSetConfig,
  sanitizeCandleGiftSetForSave,
  getCandleGiftSetConfig,
} from '@/lib/candle-gift-set-config'
import { footerConfigToInput, safeParseFooterConfigPayload } from '@/lib/footer-config'
import type { Prisma } from '@prisma/client'

/**
 * Site-wide settings API.
 *
 * GET  — returns the raw (un-fallback'd) values so the admin UI can
 *        distinguish "no overrides yet" from "empty overrides".
 * PATCH — accepts any subset of
 *   { logoUrl, faviconUrl, orderNotifyEmail, announcements, navigation, showGiftCardInNav, footer, catalogFacetConfig, firstOrderExclusions, firstOrderLoginPopup, candleGiftSet } and
 *   only updates the fields that were provided.
 */

export async function GET() {
  let row: Awaited<ReturnType<typeof prisma.siteSettings.findUnique>> = null
  let candleGiftSet = parseCandleGiftSetConfig(null)

  try {
    row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: {
        logoUrl: true,
        faviconUrl: true,
        orderNotifyEmail: true,
        announcements: true,
        navigation: true,
        showGiftCardInNav: true,
        footer: true,
        catalogFacetConfig: true,
        firstOrderExclusions: true,
        firstOrderLoginPopup: true,
        candleGiftSet: true,
      },
    })
    candleGiftSet = parseCandleGiftSetConfig(row?.candleGiftSet)
  } catch {
    try {
      row = await prisma.siteSettings.findUnique({
        where: { id: SITE_SETTINGS_ID },
        select: {
          logoUrl: true,
          faviconUrl: true,
          orderNotifyEmail: true,
          announcements: true,
          navigation: true,
          showGiftCardInNav: true,
          footer: true,
          catalogFacetConfig: true,
          firstOrderExclusions: true,
          firstOrderLoginPopup: true,
        },
      })
    } catch {
      row = null
    }
    candleGiftSet = await getCandleGiftSetConfig()
  }

  const catalogFacetRaw = row?.catalogFacetConfig ?? (await tryLoadCatalogFacetConfigJson())
  const firstOrderExclusions = parseFirstOrderExclusions(row?.firstOrderExclusions)
  const firstOrderLoginPopup = parseFirstOrderLoginPopupConfig(row?.firstOrderLoginPopup)

  return NextResponse.json({
    logoUrl: row?.logoUrl?.trim() ? row.logoUrl.trim() : '',
    faviconUrl: row?.faviconUrl?.trim() ? row.faviconUrl.trim() : '',
    orderNotifyEmail: row?.orderNotifyEmail?.trim() ?? '',
    announcements: parseAnnouncements(row?.announcements),
    navigation: parseNavigation(row?.navigation),
    showGiftCardInNav: row?.showGiftCardInNav !== false,
    footer: safeParseFooterConfigPayload(row?.footer),
    catalogFacetConfig: sanitizeCatalogFacetConfigForSave(catalogFacetRaw),
    firstOrderExclusions,
    firstOrderLoginPopup,
    candleGiftSet,
  })
}

export async function PATCH(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | {
        logoUrl?: unknown
        faviconUrl?: unknown
        orderNotifyEmail?: unknown
        announcements?: unknown
        navigation?: unknown
        showGiftCardInNav?: unknown
        footer?: unknown
        catalogFacetConfig?: unknown
        firstOrderExclusions?: unknown
        firstOrderLoginPopup?: unknown
        candleGiftSet?: unknown
      }
    | null
  if (!body || typeof body !== 'object') return jsonError('Invalid JSON body')

  const update: Prisma.SiteSettingsUpdateInput = {}
  const create: Prisma.SiteSettingsUncheckedCreateInput = { id: SITE_SETTINGS_ID }

  if ('logoUrl' in body) {
    const logoUrl = typeof body.logoUrl === 'string' ? body.logoUrl.trim() : ''
    update.logoUrl = logoUrl || null
    create.logoUrl = logoUrl || null
  }

  if ('faviconUrl' in body) {
    const faviconUrl = typeof body.faviconUrl === 'string' ? body.faviconUrl.trim() : ''
    update.faviconUrl = faviconUrl || null
    create.faviconUrl = faviconUrl || null
  }

  if ('orderNotifyEmail' in body) {
    const raw = typeof body.orderNotifyEmail === 'string' ? body.orderNotifyEmail.trim() : ''
    update.orderNotifyEmail = raw || null
    create.orderNotifyEmail = raw || null
  }

  if ('announcements' in body) {
    const sanitized = parseAnnouncements(body.announcements)
    update.announcements = sanitized as unknown as Prisma.InputJsonValue
    create.announcements = sanitized as unknown as Prisma.InputJsonValue
  }

  if ('navigation' in body) {
    const sanitized = parseNavigation(body.navigation)
    update.navigation = sanitized as unknown as Prisma.InputJsonValue
    create.navigation = sanitized as unknown as Prisma.InputJsonValue
  }

  if ('showGiftCardInNav' in body) {
    update.showGiftCardInNav = Boolean(body.showGiftCardInNav)
    create.showGiftCardInNav = Boolean(body.showGiftCardInNav)
  }

  if ('footer' in body) {
    const foot = safeParseFooterConfigPayload(body.footer)
    update.footer = footerConfigToInput(foot) as Prisma.InputJsonValue
    create.footer = update.footer
  }

  if ('catalogFacetConfig' in body) {
    const cfg = sanitizeCatalogFacetConfigForSave(body.catalogFacetConfig)
    update.catalogFacetConfig = cfg as unknown as Prisma.InputJsonValue
    create.catalogFacetConfig = update.catalogFacetConfig
  }

  if ('firstOrderExclusions' in body) {
    const fo = sanitizeFirstOrderExclusionsForSave(body.firstOrderExclusions)
    update.firstOrderExclusions = fo as unknown as Prisma.InputJsonValue
    create.firstOrderExclusions = update.firstOrderExclusions
  }

  let savedFirstOrderLoginPopup: ReturnType<typeof sanitizeFirstOrderLoginPopupForSave> | null =
    null

  if ('firstOrderLoginPopup' in body) {
    savedFirstOrderLoginPopup = sanitizeFirstOrderLoginPopupForSave(body.firstOrderLoginPopup)
    update.firstOrderLoginPopup = savedFirstOrderLoginPopup as unknown as Prisma.InputJsonValue
    create.firstOrderLoginPopup = update.firstOrderLoginPopup
  }

  let savedCandleGiftSet: ReturnType<typeof sanitizeCandleGiftSetForSave> | null = null

  if ('candleGiftSet' in body) {
    savedCandleGiftSet = sanitizeCandleGiftSetForSave(body.candleGiftSet)
    update.candleGiftSet = savedCandleGiftSet as unknown as Prisma.InputJsonValue
    create.candleGiftSet = update.candleGiftSet
  }

  await prisma.siteSettings.upsert({
    where: { id: SITE_SETTINGS_ID },
    create,
    update,
  })

  revalidatePath('/')
  revalidatePath('/admin/settings')
  revalidatePath('/admin/footer')
  revalidatePath('/api/candle-gift-set')

  const row = await prisma.siteSettings.findUnique({
    where: { id: SITE_SETTINGS_ID },
    select: {
      logoUrl: true,
      faviconUrl: true,
      orderNotifyEmail: true,
      announcements: true,
      navigation: true,
      showGiftCardInNav: true,
      footer: true,
      catalogFacetConfig: true,
      firstOrderExclusions: true,
      firstOrderLoginPopup: true,
      candleGiftSet: true,
    },
  })

  const catalogFacetRaw = row?.catalogFacetConfig ?? (await tryLoadCatalogFacetConfigJson())
  const firstOrderExclusions = parseFirstOrderExclusions(row?.firstOrderExclusions)
  const firstOrderLoginPopup =
    savedFirstOrderLoginPopup ??
    parseFirstOrderLoginPopupConfig(row?.firstOrderLoginPopup)
  const candleGiftSet =
    savedCandleGiftSet ?? parseCandleGiftSetConfig(row?.candleGiftSet)

  return NextResponse.json({
    logoUrl: row?.logoUrl?.trim() ? row.logoUrl.trim() : '',
    faviconUrl: row?.faviconUrl?.trim() ? row.faviconUrl.trim() : '',
    orderNotifyEmail: row?.orderNotifyEmail?.trim() ?? '',
    announcements: parseAnnouncements(row?.announcements),
    navigation: parseNavigation(row?.navigation),
    showGiftCardInNav: row?.showGiftCardInNav !== false,
    footer: safeParseFooterConfigPayload(row?.footer),
    catalogFacetConfig: sanitizeCatalogFacetConfigForSave(catalogFacetRaw),
    firstOrderExclusions,
    firstOrderLoginPopup,
    candleGiftSet,
  })
}
