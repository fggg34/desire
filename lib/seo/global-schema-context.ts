import { cache } from 'react'
import { HOMEPAGE_SEO_DEFAULTS, getHomepageSeoSection } from '@/lib/homepage-sections'
import { getContactStructuredPage } from '@/lib/get-storefront-structured-page'
import { getSiteSettings } from '@/lib/site-settings'
import {
  SEO_DEFAULT_DESCRIPTION,
  SEO_ORGANIZATION,
  SEO_STORE_NAME,
} from '@/lib/seo/constants'

export type GlobalSchemaContext = {
  siteName: string
  siteDescription: string
  logoUrl: string | null
  contactEmail: string
  contactPhone: string
}

/** Prefer the brand name before an em/en dash in the homepage meta title. */
export function siteNameFromHomepageTitle(title: string): string {
  const trimmed = title.trim()
  if (!trimmed) return SEO_STORE_NAME
  const match = trimmed.match(/^(.+?)\s+[—–|-]\s+/)
  if (match?.[1]?.trim()) return match[1].trim()
  return trimmed
}

export const getGlobalSchemaContext = cache(async (): Promise<GlobalSchemaContext> => {
  const [homepageSeoSection, siteSettings, contactPage] = await Promise.all([
    getHomepageSeoSection(),
    getSiteSettings(),
    getContactStructuredPage(),
  ])

  const seo = homepageSeoSection.enabled ? homepageSeoSection.config : HOMEPAGE_SEO_DEFAULTS

  return {
    siteName: siteNameFromHomepageTitle(seo.title),
    siteDescription: seo.description.trim() || SEO_DEFAULT_DESCRIPTION,
    logoUrl: siteSettings.logoUrl,
    contactEmail: contactPage.data.email.trim() || SEO_ORGANIZATION.contactEmail,
    contactPhone: contactPage.data.phone.trim() || SEO_ORGANIZATION.contactPhone,
  }
})
