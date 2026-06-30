/**
 * Shared layout for transactional storefront emails (welcome, password reset, etc.):
 * same outer shell, header row, dark-mode CSS, and footer as order confirmation.
 */
import type Mail from 'nodemailer/lib/mailer'
import { existsSync, readFileSync } from 'fs'
import path from 'path'
import { prisma } from '@/lib/prisma'
import { SITE_SETTINGS_ID } from '@/lib/site-settings'
import { fillEmailTemplate, getEmailSendLocale, resolveOrderEmailStoreName } from '@/lib/email-translations'
import { parseFooterConfig, type SiteFooterConfig } from '@/lib/footer-config'

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export const ORDER_EMAIL_TX = {
  pageBg: '#F5F4EB',
  dark: '#241413',
  accent: '#490004',
  accentHover: '#5a0005',
  brown: '#664B30',
  cream: '#FFFBE6',
  border: '#DDD5C0',
  onCta: '#F5F4EB',
  white: '#ffffff',
  muted: '#998870',
} as const

const OE_SANS =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const OE_SERIF = "Georgia,'Times New Roman',serif"

export { OE_SANS, OE_SERIF }

const ORDER_EMAIL_SOCIAL_KEYS = ['instagram', 'tiktok', 'whatsapp'] as const
type OrderEmailSocialKey = (typeof ORDER_EMAIL_SOCIAL_KEYS)[number]

function orderEmailSocialPngPublicPath(key: OrderEmailSocialKey): string {
  return `/email/social/${key}.png`
}

import {
  absoluteUrl,
  normalizeStorefrontOrigin,
  publicSiteBaseUrl,
} from '@/lib/storefront-url'

export { absoluteUrl, publicSiteBaseUrl } from '@/lib/storefront-url'

function attachOrderEmailSocialPngs(
  attachments: Mail.Attachment[],
  siteUrl: string
): Record<OrderEmailSocialKey, string> {
  const dir = path.join(process.cwd(), 'public', 'email', 'social')
  const out: Partial<Record<OrderEmailSocialKey, string>> = {}
  for (const key of ORDER_EMAIL_SOCIAL_KEYS) {
    const fp = path.join(dir, `${key}.png`)
    if (existsSync(fp)) {
      try {
        const cid = `social-${key}@dimocenter.email`
        attachments.push({
          filename: `${key}-social.png`,
          content: readFileSync(fp),
          contentType: 'image/png',
          cid,
        })
        out[key] = `cid:${cid}`
        continue
      } catch {
        // fall through
      }
    }
    out[key] = absoluteUrl(siteUrl, orderEmailSocialPngPublicPath(key))
  }
  return out as Record<OrderEmailSocialKey, string>
}

function orderEmailSocialIconCell(href: string, imgSrc: string, ariaLabel: string): string {
  const ring = ORDER_EMAIL_TX.border
  const img = `<img src="${escapeHtml(imgSrc)}" alt="" width="20" height="20" style="display:block;width:20px;height:20px;margin:0 auto;border:0;outline:none;-ms-interpolation-mode:bicubic;" />`
  return `<td style="padding:0 6px;vertical-align:middle;">
  <a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" aria-label="${ariaLabel}" class="oe-social-a" style="display:inline-block;text-decoration:none;line-height:0;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="oe-social-ring oe-br" style="width:36px;height:36px;border-collapse:separate;border-spacing:0;border-radius:50%;border:0.5px solid ${ring};margin:0 auto;">
      <tr>
        <td align="center" valign="middle" width="36" height="36" style="width:36px;height:36px;padding:0;line-height:0;font-size:0;mso-line-height-rule:exactly;">
          ${img}
        </td>
      </tr>
    </table>
  </a>
</td>`
}

function orderEmailCopyrightLine(
  bottom: SiteFooterConfig['bottom'],
  locale: 'en' | 'sq',
  year: number,
  storeName: string,
  copy: Record<string, string>
): string {
  const custom = (locale === 'sq' ? bottom.copyrightLine.sq : bottom.copyrightLine.en).trim()
  const rights = copy['html.footer_rights_reserved'] ?? 'All rights reserved.'
  const built = custom
    ? fillEmailTemplate(custom, {
        year: String(year),
        site: storeName,
        siteName: storeName,
        rights,
      })
    : fillEmailTemplate(copy['html.footer_copyright'] ?? '© {year} {storeName}. {rights}', {
        year: String(year),
        storeName,
        rights,
      })
  return escapeHtml(built)
}

const ORDER_CONFIRMATION_DARK_RULES: string[] = [
  '.oe-bg-page { background-color: #1a1210 !important; }',
  '.oe-bg-shell { background-color: #1f1614 !important; }',
  '.oe-bg-hero { background-color: #2a1f10 !important; }',
  '.oe-bg-card { background-color: #241413 !important; }',
  '.oe-br { border-color: #3d2e2b !important; }',
  '.oe-text { color: #f0ebe0 !important; }',
  '.oe-text-sec { color: #a08060 !important; }',
  '.oe-text-muted { color: #6b5540 !important; }',
  '.oe-accent { background-color: #c0393e !important; border-color: #c0393e !important; }',
  'a.oe-cta-link { color: #f0ebe0 !important; }',
  'a.oe-tx-cta:hover { background-color: #8b1a22 !important; border-color: #8b1a22 !important; }',
  '.oe-logo-fallback { color: #f0ebe0 !important; }',
]

const ORDER_CONFIRMATION_FOOTER_LOCK =
  '.oe-footer-light { background-color: #ffffff !important; border-top: 0.5px solid #3d2e2b !important; }'

export function orderTransactionalDarkModeCss(): string {
  const body = [...ORDER_CONFIRMATION_DARK_RULES, ORDER_CONFIRMATION_FOOTER_LOCK].join('\n    ')
  const scoped = ['[data-ogsc]', '[data-ogsb]', '.ogEmailBody']
    .map((root) =>
      [...ORDER_CONFIRMATION_DARK_RULES, ORDER_CONFIRMATION_FOOTER_LOCK]
        .map((rule) => `${root} ${rule}`)
        .join('\n')
    )
    .join('\n')
  return `@media (prefers-color-scheme: dark) {
    ${body}
  }
${scoped}`
}

/** Albanian footer strings + social aria (matches order confirmation keys). */
export const TRANSACTIONAL_EMAIL_FOOTER_COPY_SQ: Record<string, string> = {
  'html.footer_copyright': '© {year} {storeName}. {rights}',
  'html.footer_rights_reserved': 'Të gjitha të drejtat e rezervuara.',
  'html.footer_aria_instagram': 'Instagram',
  'html.footer_aria_tiktok': 'TikTok',
  'html.footer_aria_whatsapp': 'WhatsApp',
}

export async function loadTransactionalEmailBranding(): Promise<{
  siteUrl: string
  logoUrl: string | null
  storeName: string
}> {
  const siteUrl = publicSiteBaseUrl()
  let logoUrl: string | null = null
  try {
    const row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: { logoUrl: true },
    })
    logoUrl = row?.logoUrl?.trim() || null
  } catch {
    logoUrl = null
  }
  const storeName = resolveOrderEmailStoreName()
  return { siteUrl, logoUrl, storeName }
}

export async function buildTransactionalFooterParts(
  siteUrl: string,
  storeName: string,
  attachments: Mail.Attachment[],
  copy: Record<string, string> = TRANSACTIONAL_EMAIL_FOOTER_COPY_SQ
): Promise<{ footerCopyrightHtml: string; socialRow: string }> {
  let footerCfg = parseFooterConfig(null)
  try {
    const row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: { footer: true },
    })
    footerCfg = parseFooterConfig(row?.footer)
  } catch {
    footerCfg = parseFooterConfig(null)
  }
  const bottom = footerCfg.bottom
  const emailLocale = getEmailSendLocale() === 'sq' ? 'sq' : 'en'
  const year = new Date().getFullYear()
  const footerCopyrightHtml = orderEmailCopyrightLine(bottom, emailLocale, year, storeName, copy)

  const socialBase = normalizeStorefrontOrigin(siteUrl) || publicSiteBaseUrl()
  const socialImgSrcByKey = attachOrderEmailSocialPngs(attachments, socialBase)

  const socialCells: string[] = []
  const push = (href: string, key: OrderEmailSocialKey, ariaKey: string, fallback: string) => {
    if (!href.trim()) return
    const src = socialImgSrcByKey[key]?.trim()
    if (!src) return
    socialCells.push(orderEmailSocialIconCell(href, src, escapeHtml(copy[ariaKey] ?? fallback)))
  }
  push(bottom.instagram.trim(), 'instagram', 'html.footer_aria_instagram', 'Instagram')
  push(bottom.tiktok.trim(), 'tiktok', 'html.footer_aria_tiktok', 'TikTok')
  push(bottom.whatsapp.trim(), 'whatsapp', 'html.footer_aria_whatsapp', 'WhatsApp')

  const socialRow =
    socialCells.length > 0
      ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:collapse;"><tr>${socialCells.join('')}</tr></table>`
      : ''

  return { footerCopyrightHtml, socialRow }
}

/** Same `<td>` as order confirmation logo row (white shell, bottom border, centered logo). */
export function buildOrderConfirmationStyleHeaderRow(logoHeaderInner: string): string {
  return `<tr>
          <td class="oe-bg-shell oe-br oe-pad" style="background:${ORDER_EMAIL_TX.white};border-bottom:1px solid ${ORDER_EMAIL_TX.border};padding:28px 32px;text-align:center;" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.white}">
            ${logoHeaderInner}
          </td>
        </tr>`
}

/** Same footer `<tr>` as order confirmation (white bar, copyright, optional social). */
export function buildOrderConfirmationStyleFooterRow(
  footerCopyrightHtml: string,
  socialRow: string
): string {
  return `<tr>
          <td class="oe-footer-light" style="background:#ffffff !important;border-top:0.5px solid ${ORDER_EMAIL_TX.border};padding:24px 32px;text-align:center;" data-darkreader-inline-bgcolor="#ffffff">
            <p class="oe-footer-copy" style="margin:0;font-family:${OE_SANS};font-size:11px;color:${ORDER_EMAIL_TX.muted};letter-spacing:0.04em;line-height:1.55;text-align:center;">${footerCopyrightHtml}</p>
            ${
              socialRow
                ? `<div class="oe-footer-divider" style="width:80%;max-width:480px;margin:16px auto 0 auto;border-top:0.5px solid ${ORDER_EMAIL_TX.border};font-size:0;line-height:0;">&nbsp;</div>
            <div style="margin:16px 0 0 0;text-align:center;">${socialRow}</div>`
                : ''
            }
          </td>
        </tr>`
}

/**
 * Primary CTA matching order confirmation (accent fill) + optional MSO VML + hover for capable clients.
 */
export function buildTransactionalPrimaryCtaRow(href: string, label: string): string {
  const safeHref = escapeHtml(href)
  const safeLabel = escapeHtml(label)
  const w = 280
  return `<tr>
          <td class="oe-bg-shell oe-pad" align="center" style="background:${ORDER_EMAIL_TX.white};padding:0 32px 32px;text-align:center;" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.white}">
            <!--[if mso]>
            <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${safeHref}" style="height:44px;v-text-anchor:middle;width:${w}px;" arcsize="12%" strokecolor="${ORDER_EMAIL_TX.accent}" fillcolor="${ORDER_EMAIL_TX.accent}">
              <w:anchorlock/>
              <center style="color:${ORDER_EMAIL_TX.onCta};font-family:${OE_SANS};font-size:13px;font-weight:500;letter-spacing:0.1em;text-transform:uppercase;">${safeLabel}</center>
            </v:roundrect>
            <![endif]-->
            <!--[if !mso]><!-- -->
            <table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:28px auto 0 auto;border-collapse:separate;">
              <tr>
                <td align="center" bgcolor="${ORDER_EMAIL_TX.accent}" class="oe-accent oe-br" style="border-radius:4px;mso-padding-alt:13px 44px;border:1px solid ${ORDER_EMAIL_TX.accent};">
                  <a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="oe-cta-link oe-tx-cta" style="display:inline-block;padding:13px 44px;font-family:${OE_SANS};font-size:13px;font-weight:500;letter-spacing:0.1em;text-transform:uppercase;color:${ORDER_EMAIL_TX.onCta};text-decoration:none;">${safeLabel}</a>
                </td>
              </tr>
            </table>
            <!--<![endif]-->
          </td>
        </tr>`
}

export function buildLogoHeaderInnerHtml(
  siteUrl: string,
  logoUrl: string | null,
  storeName: string
): string {
  const logoAbs = logoUrl ? absoluteUrl(siteUrl, logoUrl) : ''
  return logoAbs !== ''
    ? `<img src="${escapeHtml(logoAbs)}" alt="${escapeHtml(storeName)}" style="max-height:52px;width:auto;height:auto;display:block;margin:0 auto;border:0;" />`
    : `<div class="oe-logo-fallback oe-text" style="font-family:${OE_SERIF};font-size:22px;font-weight:700;letter-spacing:0.04em;color:${ORDER_EMAIL_TX.dark};">${escapeHtml(storeName)}</div>`
}

export function wrapDimoTransactionalEmailDocument(options: {
  metaTitle: string
  lang: string
  logoHeaderInner: string
  innerRowsHtml: string
  footerCopyrightHtml: string
  socialRow: string
}): string {
  const darkCss = orderTransactionalDarkModeCss()
  const { metaTitle, lang, logoHeaderInner, innerRowsHtml, footerCopyrightHtml, socialRow } = options
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light dark" />
<meta name="supported-color-schemes" content="light dark" />
<title>${escapeHtml(metaTitle)}</title>
<style type="text/css">
${darkCss}
  a.oe-tx-cta:hover { background-color: ${ORDER_EMAIL_TX.accentHover} !important; border-color: ${ORDER_EMAIL_TX.accentHover} !important; }
  @media only screen and (max-width: 600px) {
    .oe-pad { padding-left: 20px !important; padding-right: 20px !important; }
  }
</style>
</head>
<body class="oe-bg-page" style="margin:0;padding:0;background:${ORDER_EMAIL_TX.pageBg};" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.pageBg}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="oe-bg-page" style="background:${ORDER_EMAIL_TX.pageBg};border-collapse:collapse;" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.pageBg}">
  <tr>
    <td align="center" class="oe-bg-page" style="padding:24px 16px 40px;" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.pageBg}">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="oe-bg-shell" style="max-width:620px;border-collapse:collapse;background:${ORDER_EMAIL_TX.white};" data-darkreader-inline-bgcolor="${ORDER_EMAIL_TX.white}">
        ${buildOrderConfirmationStyleHeaderRow(logoHeaderInner)}
        ${innerRowsHtml}
        ${buildOrderConfirmationStyleFooterRow(footerCopyrightHtml, socialRow)}
      </table>
    </td>
  </tr>
</table>
</body>
</html>`
}
