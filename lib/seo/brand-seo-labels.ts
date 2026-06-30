import { getStorefrontString } from '@/lib/i18n/dictionary'
import type { AppLocale } from '@/lib/i18n/string-catalog'

export type BrandSeoLabels = {
  sectionAria: string
  lastUpdated: string
  about: (name: string) => string
  productCount: (count: number) => string
  overview: string
  audience: string
  collection: (name: string) => string
  expertProductCount: (count: number) => string
  topProductLine: (name: string, brand: string, price: string) => string
  notFound: string
  dateLocale: string
}

function tpl(template: string, vars: Record<string, string | number>): string {
  let out = template
  for (const [key, value] of Object.entries(vars)) {
    out = out.replaceAll(`{${key}}`, String(value))
  }
  return out
}

export async function getBrandSeoLabels(locale: AppLocale): Promise<BrandSeoLabels> {
  const [
    sectionAria,
    lastUpdated,
    aboutTpl,
    productCountTpl,
    overview,
    audience,
    collectionTpl,
    expertProductCountTpl,
    topProductLineTpl,
    notFound,
  ] = await Promise.all([
    getStorefrontString('sf.seo.brand.section_aria', locale),
    getStorefrontString('sf.seo.last_updated', locale),
    getStorefrontString('sf.seo.brand.about', locale),
    getStorefrontString('sf.seo.brand.product_count', locale),
    getStorefrontString('sf.seo.brand.overview', locale),
    getStorefrontString('sf.seo.brand.audience', locale),
    getStorefrontString('sf.seo.brand.collection', locale),
    getStorefrontString('sf.seo.brand.expert_product_count', locale),
    getStorefrontString('sf.seo.brand.top_product_line', locale),
    getStorefrontString('sf.seo.brand.not_found', locale),
  ])

  return {
    sectionAria,
    lastUpdated,
    about: (name) => tpl(aboutTpl, { name }),
    productCount: (count) => tpl(productCountTpl, { count }),
    overview,
    audience,
    collection: (name) => tpl(collectionTpl, { name }),
    expertProductCount: (count) => tpl(expertProductCountTpl, { count }),
    topProductLine: (name, brand, price) => tpl(topProductLineTpl, { name, brand, price }),
    notFound,
    dateLocale: locale === 'sq' ? 'sq-AL' : 'en-GB',
  }
}

export function buildBrandExpertSummaryText(
  name: string,
  descriptionPlain: string,
  productCount: number,
  labels: BrandSeoLabels
): string {
  const body = descriptionPlain || name
  return `${name}: ${body.replace(/\.$/, '')}. ${labels.expertProductCount(productCount)}`
}
