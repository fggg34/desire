import { prisma } from '@/lib/prisma'
import { SITE_NAME } from '@/lib/site'
import {
  EMAIL_STRING_CATALOG,
  type EmailTypeId,
} from '@/lib/i18n/email-string-catalog'
import type { AppLocale } from '@/lib/i18n/string-catalog'

/** Locale used when rendering and sending transactional emails (env override). */
export function getEmailSendLocale(): AppLocale {
  const v = process.env.EMAIL_CONTENT_LOCALE?.trim().toLowerCase()
  if (v === 'sq' || v === 'en') return v
  return 'en'
}

const STORE_NAME_PLACEHOLDER_ALIASES = [
  'storeName',
  'store Name',
  'Store Name',
  'store name',
  'siteName',
  'site Name',
  'site',
] as const

function expandStoreNamePlaceholderAliases(
  vars: Record<string, string | number>
): Record<string, string | number> {
  const storeVal = vars.storeName ?? vars.siteName ?? vars.site
  if (storeVal == null) return vars

  const name = String(storeVal)
  const expanded = { ...vars }
  for (const alias of STORE_NAME_PLACEHOLDER_ALIASES) {
    expanded[alias] = name
  }
  return expanded
}

export function fillEmailTemplate(template: string, vars: Record<string, string | number>): string {
  const expanded = expandStoreNamePlaceholderAliases(vars)
  let out = template
  for (const [name, val] of Object.entries(expanded)) {
    out = out.split(`{${name}}`).join(String(val))
  }
  return out
}

/** Store display name for outbound order emails (SMTP from-name → site default). */
export function resolveOrderEmailStoreName(): string {
  return process.env.SMTP_FROM_NAME?.trim() || SITE_NAME
}

/** Adds common store placeholders used across email templates. */
export function withStoreNameVars(
  storeName: string,
  vars: Record<string, string | number> = {}
): Record<string, string | number> {
  const name = storeName.trim() || SITE_NAME
  return { storeName: name, siteName: name, site: name, ...vars }
}

export async function resolveEmailStrings(emailType: EmailTypeId): Promise<Record<string, string>> {
  const locale = getEmailSendLocale()
  const defaults = EMAIL_STRING_CATALOG.filter((e) => e.emailType === emailType)

  let rows: { key: string; locale: string; value: string }[] = []
  try {
    rows = await prisma.emailTranslation.findMany({
      where: { emailType },
      select: { key: true, locale: true, value: true },
    })
  } catch {
    rows = []
  }

  const rowMap = new Map<string, string>()
  for (const r of rows) {
    rowMap.set(`${r.key}::${r.locale}`, r.value)
  }

  const out: Record<string, string> = {}
  for (const e of defaults) {
    const custom = rowMap.get(`${e.key}::${locale}`)?.trim()
    if (custom) {
      out[e.key] = custom
      continue
    }
    out[e.key] = locale === 'sq' ? e.sq : e.en
  }
  return out
}
