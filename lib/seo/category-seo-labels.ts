import { getStorefrontString } from '@/lib/i18n/dictionary'
import type { AppLocale } from '@/lib/i18n/string-catalog'

export type CategorySeoLabels = {
  sectionAria: string
  lastUpdated: string
  whatIs: (name: string) => string
  productCount: (count: number) => string
  overview: string
  audience: string
  productsIn: (name: string) => string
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

export async function getCategorySeoLabels(locale: AppLocale): Promise<CategorySeoLabels> {
  const [
    sectionAria,
    lastUpdated,
    whatIsTpl,
    productCountTpl,
    overview,
    audience,
    productsInTpl,
    expertProductCountTpl,
    topProductLineTpl,
    notFound,
  ] = await Promise.all([
    getStorefrontString('sf.seo.category.section_aria', locale),
    getStorefrontString('sf.seo.last_updated', locale),
    getStorefrontString('sf.seo.category.what_is', locale),
    getStorefrontString('sf.seo.category.product_count', locale),
    getStorefrontString('sf.seo.category.overview', locale),
    getStorefrontString('sf.seo.category.audience', locale),
    getStorefrontString('sf.seo.category.products_in', locale),
    getStorefrontString('sf.seo.category.expert_product_count', locale),
    getStorefrontString('sf.seo.category.top_product_line', locale),
    getStorefrontString('sf.seo.category.not_found', locale),
  ])

  return {
    sectionAria,
    lastUpdated,
    whatIs: (name) => tpl(whatIsTpl, { name }),
    productCount: (count) => tpl(productCountTpl, { count }),
    overview,
    audience,
    productsIn: (name) => tpl(productsInTpl, { name }),
    expertProductCount: (count) => tpl(expertProductCountTpl, { count }),
    topProductLine: (name, brand, price) => tpl(topProductLineTpl, { name, brand, price }),
    notFound,
    dateLocale: locale === 'sq' ? 'sq-AL' : 'en-GB',
  }
}

export function buildCategoryExpertSummaryText(
  name: string,
  descriptionPlain: string,
  productCount: number,
  labels: CategorySeoLabels
): string {
  const body = descriptionPlain || name
  return `${name}: ${body.replace(/\.$/, '')}. ${labels.expertProductCount(productCount)}`
}
