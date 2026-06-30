import nodemailer from 'nodemailer'
import type Mail from 'nodemailer/lib/mailer'
import type { Order, OrderItem } from '@prisma/client'
import { existsSync, readFileSync } from 'fs'
import path from 'path'
import { prisma } from '@/lib/prisma'
import { SITE_SETTINGS_ID } from '@/lib/site-settings'
import {
  fillEmailTemplate,
  getEmailSendLocale,
  resolveEmailStrings,
  resolveOrderEmailStoreName,
  withStoreNameVars,
} from '@/lib/email-translations'
import { type EmailTypeId } from '@/lib/i18n/email-string-catalog'
import { parseFooterConfig, type SiteFooterConfig } from '@/lib/footer-config'
import { SITE_NAME } from '@/lib/site'
import { buildCustomerRegisteredEmailHtml } from '@/emails/customer-registered'
import { buildCustomerResetPasswordEmailHtml } from '@/emails/customer-reset-password'
import { loadTransactionalEmailBranding } from '@/lib/order-email-transactional'

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Dimo Center order confirmation email — inline-safe hex (email clients). */
const ORDER_EMAIL = {
  pageBg: '#F5F4EB',
  dark: '#241413',
  accent: '#490004',
  brown: '#664B30',
  cream: '#FFFBE6',
  border: '#DDD5C0',
  onCta: '#F5F4EB',
  white: '#ffffff',
  muted: '#998870',
} as const

/** “Free shipping” / Falas — light base; dark via `.oe-green` in &lt;style&gt;. */
const ORDER_EMAIL_FREE_GREEN = '#3b6d11'

const ORDER_EMAIL_SOCIAL_KEYS = ['instagram', 'tiktok', 'whatsapp'] as const
type OrderEmailSocialKey = (typeof ORDER_EMAIL_SOCIAL_KEYS)[number]

function orderEmailSocialPngPublicPath(key: OrderEmailSocialKey): string {
  return `/email/social/${key}.png`
}

/**
 * Embeds footer social icons as inline PNG (CID) from `public/email/social/*.png`.
 * Falls back to absolute shop URLs when files are missing (e.g. custom deploy layout).
 */
function attachOrderEmailSocialPngs(attachments: Mail.Attachment[], siteUrl: string): Record<OrderEmailSocialKey, string> {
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
        // fall through to URL
      }
    }
    out[key] = absoluteUrl(siteUrl, orderEmailSocialPngPublicPath(key))
  }
  return out as Record<OrderEmailSocialKey, string>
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
  '.oe-green { color: #5a9e2f !important; }',
  '.oe-logo-fallback { color: #f0ebe0 !important; }',
]

const ORDER_CONFIRMATION_FOOTER_LOCK =
  '.oe-footer-light { background-color: #ffffff !important; border-top: 0.5px solid #3d2e2b !important; }'

function orderConfirmationDarkModeCss(): string {
  const body = [...ORDER_CONFIRMATION_DARK_RULES, ORDER_CONFIRMATION_FOOTER_LOCK].join('\n    ')
  const mobileMeta = `    @media only screen and (max-width: 600px) {
      .meta-stack.oe-br { border-bottom-color: #3d2e2b !important; }
    }`
  const scoped = ['[data-ogsc]', '[data-ogsb]', '.ogEmailBody']
    .map((root) =>
      [...ORDER_CONFIRMATION_DARK_RULES, ORDER_CONFIRMATION_FOOTER_LOCK]
        .map((rule) => `${root} ${rule}`)
        .join('\n')
    )
    .join('\n')
  const scopedMobile = ['[data-ogsc]', '[data-ogsb]', '.ogEmailBody']
    .map((root) => `${root} .meta-stack.oe-br { border-bottom-color: #3d2e2b !important; }`)
    .join('\n')
  return `@media (prefers-color-scheme: dark) {
    ${body}
${mobileMeta}
  }
${scoped}
${scopedMobile}`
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

function orderEmailSocialIconCell(href: string, imgSrc: string, ariaLabel: string): string {
  const ring = ORDER_EMAIL.border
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

const OE_SANS =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const OE_SERIF = "Georgia,'Times New Roman',serif"

export function getSmtpConfig(): {
  enabled: boolean
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
} {
  const host = process.env.SMTP_HOST?.trim() ?? ''
  const user = process.env.SMTP_USER?.trim() ?? ''
  const pass = process.env.SMTP_PASSWORD ?? ''
  const port = Number.parseInt(process.env.SMTP_PORT ?? '587', 10)
  const from = process.env.SMTP_FROM?.trim() || user || 'noreply@localhost'
  const enabled = Boolean(host && user && pass)
  const secure = port === 465
  return { enabled, host, port, secure, user, pass, from }
}

/** Shop admin inbox for new-order alerts: Admin → Settings first, then ORDER_NOTIFY_EMAIL. */
export async function resolveOrderNotifyEmail(): Promise<string | null> {
  try {
    const row = await prisma.siteSettings.findUnique({ where: { id: SITE_SETTINGS_ID } })
    const notify = (row as { orderNotifyEmail?: string | null } | null)?.orderNotifyEmail?.trim()
    if (notify) return notify
  } catch {
    // ignore
  }
  return process.env.ORDER_NOTIFY_EMAIL?.trim() || null
}

export async function sendDiscoveryTesterLowStockEmail(
  items: Array<{ id: string; name: string; brandName: string; stock: number }>
): Promise<void> {
  if (!items.length) return
  const cfg = getSmtpConfig()
  if (!cfg.enabled) return
  const to = await resolveOrderNotifyEmail()
  if (!to) return

  const str = await resolveEmailStrings('discovery_tester_low_stock')
  const subject =
    items.length === 1
      ? str['subject.one']!
      : fillEmailTemplate(str['subject.many']!, { count: items.length })

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })

  const rows = items
    .map(
      (item) =>
        `<tr><td style="padding:8px;border:1px solid #ddd;">${escapeHtml(item.name)}</td><td style="padding:8px;border:1px solid #ddd;">${escapeHtml(item.id)}</td><td style="padding:8px;border:1px solid #ddd;">${escapeHtml(item.brandName || '-')}</td><td style="padding:8px;border:1px solid #ddd;" align="right">${item.stock}</td></tr>`
    )
    .join('')

  const intro = str['html.intro'] ?? ''
  const thName = escapeHtml(str['html.th_name'] ?? 'Name')
  const thSlug = escapeHtml(str['html.th_slug'] ?? 'Slug')
  const thBrand = escapeHtml(str['html.th_brand'] ?? 'Brand')
  const thStock = escapeHtml(str['html.th_stock'] ?? 'Stock')

  await transporter.sendMail({
    from: cfg.from,
    to,
    subject,
    text: [
      str['text.lines_intro'] ?? '',
      '',
      ...items.map((item) => `${item.name} (${item.id}) - stock: ${item.stock}`),
    ].join('\n'),
    html: `${intro}<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><thead><tr><th style="padding:8px;border:1px solid #ddd;text-align:left;">${thName}</th><th style="padding:8px;border:1px solid #ddd;text-align:left;">${thSlug}</th><th style="padding:8px;border:1px solid #ddd;text-align:left;">${thBrand}</th><th style="padding:8px;border:1px solid #ddd;text-align:right;">${thStock}</th></tr></thead><tbody>${rows}</tbody></table>`,
  })
}

function formatLek(n: number): string {
  return `${n.toLocaleString('sq-AL', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} Lek`
}

function normalizeStorefrontOriginForEmail(raw: string): string {
  let s = raw.trim().replace(/\/+$/, '')
  if (!s) return ''
  if (!/^https?:\/\//i.test(s)) {
    s = `https://${s.replace(/^\/+/, '')}`
  }
  try {
    return new URL(s).origin
  } catch {
    return ''
  }
}

/** Canonical site origin for emails (order links, assets). Tries several env names used on servers. */
function publicSiteBaseUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.SITE_URL,
    process.env.APP_URL,
    process.env.SMTP_PUBLIC_SITE_URL,
  ]
  for (const c of candidates) {
    const n = normalizeStorefrontOriginForEmail(c ?? '')
    if (n) return n
  }
  const vercel = process.env.VERCEL_URL?.trim()
  if (vercel) {
    return normalizeStorefrontOriginForEmail(`https://${vercel.replace(/\/+$/, '')}`)
  }
  return ''
}

/** Absolute `/success?order=…` for transactional email CTAs. */
function orderConfirmationViewUrl(siteOrigin: string, orderNumber: string): string {
  const origin = normalizeStorefrontOriginForEmail(siteOrigin)
  if (!origin) return ''
  try {
    const u = new URL('/success', origin)
    u.searchParams.set('order', orderNumber)
    return u.href
  } catch {
    return `${origin}/success?order=${encodeURIComponent(orderNumber)}`
  }
}

function absoluteUrl(siteBase: string, pathOrUrl: string): string {
  const p = pathOrUrl.trim()
  if (!p) return ''
  if (/^https?:\/\//i.test(p)) return p
  const base = siteBase.replace(/\/+$/, '')
  if (!base) return p
  return p.startsWith('/') ? `${base}${p}` : `${base}/${p}`
}

/** Unwrap `/_next/image?url=…` and resolve to an absolute URL for fetch + `<img src>` (full asset, not resized). */
function absoluteImageUrlForEmail(siteBase: string, raw: string): string {
  const t = raw.trim()
  if (!t || t.startsWith('cid:')) return t
  const unwrapped = unwrapNextImageUrl(t)
  if (!unwrapped) return t
  const u = unwrapped.trim()
  if (/^https?:\/\//i.test(u)) return u
  if (u.startsWith('//')) return `https:${u}`
  if (!siteBase) return u
  return absoluteUrl(siteBase, u)
}

/** Decode Next.js image optimizer URLs so we can detect same-site assets. */
function unwrapNextImageUrl(raw: string): string {
  const s = raw.trim()
  if (!s) return ''
  try {
    const u = s.includes('://') ? new URL(s) : new URL(s, 'https://placeholder.local')
    if (u.pathname === '/_next/image' || u.pathname.endsWith('/_next/image')) {
      const inner = u.searchParams.get('url')
      if (inner) return decodeURIComponent(inner)
    }
  } catch {
    // ignore
  }
  return s
}

function parseGalleryJson(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .map((x) => x.trim())
}

function siteHostname(siteBase: string): string | null {
  const t = siteBase.trim()
  if (!t) return null
  try {
    const withScheme = /^https?:\/\//i.test(t) ? t : `https://${t}`
    return new URL(withScheme).hostname.replace(/^www\./i, '').toLowerCase()
  } catch {
    return null
  }
}

function urlHostname(urlStr: string): string | null {
  try {
    const u = new URL(urlStr.startsWith('//') ? `https:${urlStr}` : urlStr)
    return u.hostname.replace(/^www\./i, '').toLowerCase()
  } catch {
    return null
  }
}

function isRelativeAssetPath(u: string): boolean {
  return u.startsWith('/') && !u.startsWith('//')
}

/**
 * Prefer images served from this shop (relative paths or same host as NEXT_PUBLIC_SITE_URL).
 * External URLs (Google CDN, Unsplash, old imports) are only used if nothing on-site exists.
 */
function pickPreferredProductImageUrl(
  candidates: string[],
  siteBase: string,
  snapshotImage: string
): string {
  const expanded = [...candidates, snapshotImage]
    .map((c) => unwrapNextImageUrl(String(c ?? '').trim()))
    .filter(Boolean)

  const uniq = [...new Set(expanded)]
  const siteHost = siteHostname(siteBase)
  const base = siteBase.trim()

  for (const u of uniq) {
    if (isRelativeAssetPath(u) && base) return absoluteUrl(base, u)
  }

  if (siteHost) {
    for (const u of uniq) {
      if (/^https?:\/\//i.test(u)) {
        const h = urlHostname(u)
        if (h && h === siteHost) return u
      }
      if (u.startsWith('//')) {
        const abs = `https:${u}`
        const h = urlHostname(abs)
        if (h && h === siteHost) return abs
      }
    }
  }

  for (const u of uniq) {
    if (isRelativeAssetPath(u)) return u
  }

  for (const u of uniq) {
    if (/^https?:\/\//i.test(u)) return u
    if (u.startsWith('//')) return `https:${u}`
  }

  return ''
}

async function resolveProductImageUrlsForOrder(
  items: OrderItem[],
  siteBase: string
): Promise<Map<string, string>> {
  const ids = [...new Set(items.map((i) => i.productId))]
  let products: { id: string; image: string; gallery: unknown }[] = []
  try {
    products = await prisma.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, image: true, gallery: true },
    })
  } catch {
    products = []
  }
  const byId = new Map(products.map((p) => [p.id, p]))
  const out = new Map<string, string>()
  for (const item of items) {
    const p = byId.get(item.productId)
    const candidates = p ? [p.image, ...parseGalleryJson(p.gallery)] : []
    const chosen = pickPreferredProductImageUrl(candidates, siteBase, item.image || '')
    const fallback =
      siteBase !== ''
        ? absoluteUrl(siteBase, unwrapNextImageUrl(item.image || '') || item.image || '')
        : (item.image || '').trim()
    out.set(item.productId, absoluteImageUrlForEmail(siteBase, chosen || fallback))
  }
  return out
}

/** Guess a safe MIME type from a URL path when the server omits Content-Type. */
function inferImageMime(url: string, headerMime: string | null): string {
  const hdr = (headerMime || '').split(';')[0]?.trim().toLowerCase()
  if (hdr && hdr.startsWith('image/')) return hdr
  const ext = url.split('?')[0].split('#')[0].split('.').pop()?.toLowerCase() ?? ''
  switch (ext) {
    case 'png':
      return 'image/png'
    case 'gif':
      return 'image/gif'
    case 'webp':
      return 'image/webp'
    case 'avif':
      return 'image/avif'
    case 'svg':
      return 'image/svg+xml'
    case 'jpg':
    case 'jpeg':
    default:
      return 'image/jpeg'
  }
}

/**
 * WebP/AVIF (and SVG) inline parts are unreliable in Gmail and older clients; ship JPEG for CID thumbs.
 */
async function rasterizeProductImageForOrderEmail(
  input: Buffer,
  headerMime: string | null,
  sourceUrl: string
): Promise<{ content: Buffer; contentType: string; fileExt: string }> {
  const mime = inferImageMime(sourceUrl, headerMime).toLowerCase()
  const needsJpeg =
    mime === 'image/webp' ||
    mime === 'image/avif' ||
    mime === 'image/svg+xml' ||
    mime === 'image/heic' ||
    mime === 'image/heif'

  if (!needsJpeg) {
    const ext = (mime.split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '') || 'jpg'
    return { content: input, contentType: mime || 'image/jpeg', fileExt: ext }
  }

  try {
    const sharp = (await import('sharp')).default
    const out = await sharp(input, { failOn: 'none' })
      .rotate()
      .resize(200, 200, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: { r: 255, g: 255, b: 255 } })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer()
    return { content: Buffer.from(out), contentType: 'image/jpeg', fileExt: 'jpg' }
  } catch {
    const ext = (mime.split('/')[1] || 'img').replace(/[^a-z0-9]/gi, '') || 'img'
    return { content: input, contentType: mime, fileExt: ext }
  }
}

/**
 * Fetch a product image as bytes so we can embed it as an inline MIME part (`cid:`).
 * Inline attachments bypass Gmail's image proxy entirely — the client renders the
 * bytes we shipped, so quality does not depend on Google re-encoding or caching.
 * Returns `null` on any failure; callers fall back to a regular `<img src>`.
 */
async function fetchImageAsBuffer(
  url: string,
  siteBase: string
): Promise<{ content: Buffer; contentType: string } | null> {
  const u = absoluteImageUrlForEmail(siteBase, url)
  if (!u || !/^https?:\/\//i.test(u)) return null
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10_000)
  try {
    const res = await fetch(u, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'DimoCenterMailer/1.0',
        /** Prefer raster formats email clients decode reliably (avoid WebP-first negotiation). */
        Accept: 'image/jpeg,image/png,image/gif,image/apng,image/webp;q=0.5,image/avif;q=0.4,*/*;q=0.1',
      },
    })
    if (!res.ok) return null
    const ab = await res.arrayBuffer()
    if (ab.byteLength === 0) return null
    if (ab.byteLength > 6 * 1024 * 1024) return null
    return {
      content: Buffer.from(ab),
      contentType: inferImageMime(u, res.headers.get('content-type')),
    }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function loadEmailBranding(): Promise<{ siteUrl: string; logoUrl: string | null }> {
  const siteUrl = publicSiteBaseUrl()
  try {
    const row = await prisma.siteSettings.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: { logoUrl: true },
    })
    const logo = row?.logoUrl?.trim() || null
    return { siteUrl, logoUrl: logo }
  } catch {
    return { siteUrl, logoUrl: null }
  }
}

function formatOrderConfirmationDate(d: Date): string {
  const loc = getEmailSendLocale()
  return d.toLocaleDateString(loc === 'sq' ? 'sq-AL' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function orderEmailProductRow(item: OrderItem, imageUrlForEmail: string, isLast: boolean): string {
  const bottom = isLast ? 'none' : `1px solid ${ORDER_EMAIL.border}`
  const imgSrc = imageUrlForEmail.trim()
  const variant = item.variantLabel?.trim()
  /** Frame on `<td>` only (no radius) — several clients break `border-radius` + images in table layout. */
  const thumbFrameStyle = `width:60px;height:70px;padding:0;line-height:0;font-size:0;mso-line-height-rule:exactly;vertical-align:middle;border:1px solid ${ORDER_EMAIL.border};overflow:hidden;background:${ORDER_EMAIL.cream};`
  const thumb =
    imgSrc !== ''
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0;">
  <tr>
    <td style="${thumbFrameStyle}">
      <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.productName)}" width="60" height="70" border="0"
        style="display:block;width:60px;height:70px;margin:0;padding:0;border:0;outline:none;line-height:0;-ms-interpolation-mode:bicubic;object-fit:cover;object-position:center;" />
    </td>
  </tr>
</table>`
      : `<div class="oe-bg-hero oe-br" style="width:60px;height:70px;border:1px solid ${ORDER_EMAIL.border};background:${ORDER_EMAIL.cream};"></div>`

  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
  <tr>
    <td class="oe-br" style="padding:16px 0;border-bottom:${bottom};">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        <tr>
          <td width="72" valign="middle" style="width:72px;padding:0;line-height:0;font-size:0;mso-line-height-rule:exactly;vertical-align:middle;">${thumb}</td>
          <td valign="middle" style="padding:0 0 0 14px;vertical-align:middle;">
            <p class="oe-text" style="margin:0;font-family:${OE_SANS};font-size:14px;font-weight:700;line-height:1.35;color:${ORDER_EMAIL.dark};">${escapeHtml(item.productName)}</p>
            ${
              variant
                ? `<p class="oe-text-sec" style="margin:6px 0 0 0;font-family:${OE_SANS};font-size:13px;line-height:1.45;color:${ORDER_EMAIL.brown};">${escapeHtml(variant)}</p>`
                : ''
            }
          </td>
          <td valign="middle" align="right" style="padding:0 0 0 12px;vertical-align:middle;text-align:right;white-space:nowrap;">
            <p class="oe-text" style="margin:0;font-family:${OE_SANS};font-size:13px;font-weight:500;color:${ORDER_EMAIL.dark};">${formatLek(item.lineTotal)}</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`.trim()
}

function orderEmailAddressLines(ship: Record<string, unknown>): string {
  const lines = [
    String(ship.fullName ?? ''),
    String(ship.street ?? ''),
    [ship.city, ship.state].filter(Boolean).join(', '),
    String(ship.postcode ?? ''),
    String(ship.country ?? ''),
  ]
    .map((x) => x.trim())
    .filter(Boolean)
  if (!lines.length) {
    return `<span class="oe-text-sec" style="color:${ORDER_EMAIL.brown};">—</span>`
  }
  return lines
    .map((l) => `<div class="oe-text" style="margin:0 0 4px 0;">${escapeHtml(l)}</div>`)
    .join('')
}

function paymentMethodLabel(method: string, codLabel: string): string {
  const m = method.trim().toUpperCase()
  if (m === 'COD') return escapeHtml(codLabel)
  return escapeHtml(method || '—')
}

function giftCardSurplusNoticeHtml(
  surplusLek: number,
  creditedToAccount: boolean,
  copy: Record<string, string>
): string {
  if (surplusLek <= 0) return ''
  const amt = formatLek(surplusLek)
  const inner = creditedToAccount
    ? fillEmailTemplate(copy['html.surplus_credited'] ?? '', {
        amount: `<strong>${escapeHtml(amt)}</strong>`,
      })
    : fillEmailTemplate(copy['html.surplus_guest'] ?? '', {
        amount: `<strong>${escapeHtml(amt)}</strong>`,
      })
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0 0;">
  <tr>
    <td class="oe-bg-hero oe-br oe-text" style="padding:14px 16px;border-radius:6px;background:${ORDER_EMAIL.cream};border:1px solid ${ORDER_EMAIL.border};font-family:${OE_SANS};font-size:13px;color:${ORDER_EMAIL.dark};line-height:1.55;">
      ${inner}
    </td>
  </tr>
</table>`.trim()
}

function orderDiscountTotal(order: Order): number {
  type OrderDiscounts = Order & { firstOrderDiscount?: number }
  const o = order as OrderDiscounts
  return (o.couponDiscount ?? 0) + (o.firstOrderDiscount ?? 0)
}

type BuiltEmail = {
  html: string
  /** Inline MIME parts referenced by CID in the HTML. */
  attachments: Mail.Attachment[]
}

type CustomerOrderConfirmationEmailOptions = {
  /** Trusted HTML fragment (e.g. admin alert) inserted below the logo, above the hero. */
  topBannerHtml?: string
  /** When true, skip the cream “thank you” hero (e.g. admin uses `topBannerHtml` only). */
  omitHero?: boolean
  /** Second button beside “View order” (e.g. admin “Manage order”). */
  secondaryCta?: { href: string; label: string }
}

async function buildCustomerOrderConfirmationHtml(
  order: Order & { items: OrderItem[]; giftCardSurplusCashbackLek?: number | null },
  ship: Record<string, unknown>,
  branding: { siteUrl: string; logoUrl: string | null },
  storeName: string,
  copy: Record<string, string>,
  options?: CustomerOrderConfirmationEmailOptions
): Promise<BuiltEmail> {
  const { siteUrl, logoUrl } = branding
  const logoAbs = logoUrl ? absoluteUrl(siteUrl, logoUrl) : ''
  const firstNameRaw = String(ship.fullName ?? 'Customer').trim().split(/\s+/)[0] || 'Customer'
  const billing = (order.billingAddress as Record<string, unknown> | null) ?? ship
  const disc = orderDiscountTotal(order)
  const viewUrl = orderConfirmationViewUrl(siteUrl, order.orderNumber)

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
  const instagramHref = bottom.instagram.trim()
  const tiktokHref = bottom.tiktok.trim()
  const whatsappHref = bottom.whatsapp.trim()

  const emailLocale = getEmailSendLocale()
  const lang = emailLocale === 'sq' ? 'sq' : 'en'
  const year = order.createdAt.getFullYear()

  const logoHeader =
    logoAbs !== ''
      ? `<img src="${escapeHtml(logoAbs)}" alt="${escapeHtml(storeName)}" style="max-height:52px;width:auto;height:auto;display:block;margin:0 auto;border:0;" />`
      : `<div class="oe-logo-fallback oe-text" style="font-family:${OE_SERIF};font-size:22px;font-weight:700;letter-spacing:0.04em;color:${ORDER_EMAIL.dark};">${escapeHtml(storeName)}</div>`

  const imageByProductId = await resolveProductImageUrlsForOrder(order.items, siteUrl)
  const attachments: Mail.Attachment[] = []
  const inlineSrcByProductId = new Map<string, string>()

  const uniqueProductIds = [...new Set(order.items.map((i) => i.productId))]
  const fetched = await Promise.all(
    uniqueProductIds.map(async (productId) => {
      const combined =
        imageByProductId.get(productId) ??
        absoluteUrl(
          siteUrl,
          order.items.find((i) => i.productId === productId)?.image || ''
        )
      const bytes = await fetchImageAsBuffer(combined, siteUrl)
      return { productId, bytes, sourceUrl: combined }
    })
  )

  for (const { productId, bytes, sourceUrl } of fetched) {
    if (!bytes) continue
    const normalized = await rasterizeProductImageForOrderEmail(
      bytes.content,
      bytes.contentType,
      sourceUrl
    )
    const cid = `product-${productId}@order.dimocenter`
    attachments.push({
      filename: `${productId}.${normalized.fileExt}`,
      content: normalized.content,
      contentType: normalized.contentType,
      cid,
    })
    inlineSrcByProductId.set(productId, `cid:${cid}`)
  }

  const socialBase = normalizeStorefrontOriginForEmail(siteUrl) || publicSiteBaseUrl()
  const socialImgSrcByKey = attachOrderEmailSocialPngs(attachments, socialBase)

  const lblDiscount = escapeHtml(copy['html.lbl_discount'] ?? 'Discount')
  const lblSubtotal = escapeHtml(copy['html.lbl_subtotal'] ?? 'Subtotal')
  const lblShipping = escapeHtml(copy['html.lbl_shipping'] ?? 'Shipping')
  const lblShippingFree = escapeHtml(copy['html.shipping_free'] ?? 'Free')
  const lblTotal = escapeHtml(copy['html.lbl_total'] ?? 'Total')
  const lblPaymentMethod = escapeHtml(copy['html.lbl_payment_method'] ?? 'Payment method')
  const lblBilling = escapeHtml(copy['html.lbl_billing'] ?? 'Billing')
  const metaTitle = fillEmailTemplate(
    copy['html.meta_title'] ?? '{storeName} — Order {orderNumber}',
    withStoreNameVars(storeName, { orderNumber: escapeHtml(order.orderNumber) })
  )
  const heroKicker = escapeHtml(copy['html.hero_kicker'] ?? '')
  const heroThankYou = escapeHtml(
    fillEmailTemplate(copy['html.thank_you'] ?? 'Thank you!', {
      firstName: firstNameRaw,
    })
  )
  const introPara = escapeHtml(copy['html.intro'] ?? '')
  const sectionProducts = escapeHtml(copy['html.section_summary'] ?? 'Order details')

  const metaLblOrder = escapeHtml(copy['html.meta_label_order'] ?? 'Order number')
  const metaLblDate = escapeHtml(copy['html.meta_label_date'] ?? 'Date')
  const metaLblPay = escapeHtml(copy['html.meta_label_payment'] ?? 'Payment')

  const lblMetaStyle = `margin:0 0 6px 0;font-family:${OE_SANS};font-size:12px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:${ORDER_EMAIL.brown};line-height:1.3;`
  const valMetaStyle = `margin:0;font-family:${OE_SANS};font-size:13px;font-weight:500;color:${ORDER_EMAIL.dark};line-height:1.4;`
  const lblAddrStyle = `margin:0 0 8px 0;font-family:${OE_SANS};font-size:12px;font-weight:500;letter-spacing:0.08em;text-transform:uppercase;color:${ORDER_EMAIL.brown};line-height:1.3;`

  const itemsHtml = order.items
    .map((i, idx) => {
      const inline = inlineSrcByProductId.get(i.productId)
      const resolved =
        inline ??
        absoluteImageUrlForEmail(
          siteUrl,
          imageByProductId.get(i.productId) ?? absoluteUrl(siteUrl, i.image || '')
        )
      return orderEmailProductRow(i, resolved, idx === order.items.length - 1)
    })
    .join('\n')

  const discountRow =
    disc > 0
      ? `<tr>
    <td class="oe-text-sec" style="padding:10px 0;font-family:${OE_SANS};font-size:13px;color:${ORDER_EMAIL.brown};">${lblDiscount}</td>
    <td class="oe-text" align="right" style="padding:10px 0;font-family:${OE_SANS};font-size:13px;font-weight:500;color:${ORDER_EMAIL.dark};">−${formatLek(disc)}</td>
  </tr>`
      : ''

  const shipValueHtml =
    order.shipping === 0
      ? `<span class="oe-green" style="color:${ORDER_EMAIL_FREE_GREEN};font-weight:500;">${lblShippingFree}</span>`
      : `<span class="oe-text">${formatLek(order.shipping)}</span>`

  const surplusLek = Math.max(0, Math.floor(Number(order.giftCardSurplusCashbackLek ?? 0)))
  const surplusNotice =
    surplusLek > 0 ? giftCardSurplusNoticeHtml(surplusLek, Boolean(order.userId), copy) : ''

  const ctaLabel = escapeHtml(copy['html.cta_view_order'] ?? 'View order')
  const secondaryCta = options?.secondaryCta
  const secondaryHref = secondaryCta?.href?.trim() ?? ''
  const secondaryLabel = secondaryCta ? escapeHtml(secondaryCta.label) : ''

  const ctaPrimaryCell =
    viewUrl !== ''
      ? `<td align="center" valign="middle" bgcolor="${ORDER_EMAIL.accent}" class="oe-accent oe-br" style="border-radius:4px;mso-padding-alt:13px 40px;border:1px solid ${ORDER_EMAIL.accent};">
      <a href="${escapeHtml(viewUrl)}" target="_blank" rel="noopener noreferrer" class="oe-cta-link" style="display:inline-block;padding:13px 40px;font-family:${OE_SANS};font-size:13px;font-weight:500;letter-spacing:0.06em;text-transform:uppercase;color:${ORDER_EMAIL.onCta};text-decoration:none;">${ctaLabel}</a>
    </td>`
      : ''

  const ctaSecondaryCell =
    secondaryHref !== ''
      ? `<td align="center" valign="middle" class="oe-cta-secondary" style="padding:0 0 0 14px;">
    <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;"><tr>
      <td bgcolor="${ORDER_EMAIL.cream}" class="oe-br oe-bg-hero" style="border-radius:4px;border:1px solid ${ORDER_EMAIL.border};">
        <a href="${escapeHtml(secondaryHref)}" target="_blank" rel="noopener noreferrer" class="oe-cta-secondary-link oe-text" style="display:inline-block;padding:13px 32px;font-family:${OE_SANS};font-size:13px;font-weight:500;letter-spacing:0.06em;text-transform:uppercase;color:${ORDER_EMAIL.dark};text-decoration:none;">${secondaryLabel}</a>
      </td>
    </tr></table>
  </td>`
      : ''

  const ctaRow =
    ctaPrimaryCell !== '' || ctaSecondaryCell !== ''
      ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" class="oe-cta-pair" style="margin:28px auto 0 auto;border-collapse:collapse;"><tr>
    ${ctaPrimaryCell}
    ${ctaSecondaryCell}
  </tr></table>`
      : ''

  const payMethodHtml = paymentMethodLabel(
    order.paymentMethod,
    copy['html.payment_cod'] ?? 'Cash on delivery'
  )

  const socialCells: string[] = []
  const pushSocial = (
    href: string,
    key: OrderEmailSocialKey,
    ariaKey: string,
    fallback: string
  ) => {
    if (!href.trim()) return
    const src = socialImgSrcByKey[key]?.trim()
    if (!src) return
    socialCells.push(orderEmailSocialIconCell(href, src, escapeHtml(copy[ariaKey] ?? fallback)))
  }
  pushSocial(instagramHref, 'instagram', 'html.footer_aria_instagram', 'Instagram')
  pushSocial(tiktokHref, 'tiktok', 'html.footer_aria_tiktok', 'TikTok')
  pushSocial(whatsappHref, 'whatsapp', 'html.footer_aria_whatsapp', 'WhatsApp')

  const socialRow =
    socialCells.length > 0
      ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:collapse;"><tr>${socialCells.join('')}</tr></table>`
      : ''

  const footerCopyrightHtml = orderEmailCopyrightLine(bottom, emailLocale, year, storeName, copy)

  const adminBannerRow =
    options?.topBannerHtml !== undefined && options.topBannerHtml.trim() !== ''
      ? `<tr>
          <td style="padding:20px 32px 24px;background:${ORDER_EMAIL.white};" class="oe-pad oe-bg-shell" data-darkreader-inline-bgcolor="${ORDER_EMAIL.white}">
            ${options.topBannerHtml}
          </td>
        </tr>`
      : ''

  const heroRow =
    options?.omitHero === true
      ? ''
      : `<tr>
          <td class="oe-bg-hero oe-pad" style="background:${ORDER_EMAIL.cream};padding:36px 32px;text-align:center;" data-darkreader-inline-bgcolor="${ORDER_EMAIL.cream}">
            <p class="oe-text-sec" style="margin:0 0 12px 0;font-family:${OE_SANS};font-size:12px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:${ORDER_EMAIL.brown};line-height:1.4;">${heroKicker}</p>
            <p class="oe-text" style="margin:0 0 16px 0;font-family:${OE_SERIF};font-size:24px;font-weight:400;color:${ORDER_EMAIL.dark};line-height:1.25;">${heroThankYou}</p>
            <p class="oe-text-sec" style="margin:0 auto;max-width:480px;font-family:${OE_SANS};font-size:14px;color:${ORDER_EMAIL.brown};line-height:1.6;text-align:center;">${introPara}</p>
          </td>
        </tr>`

  const darkCss = orderConfirmationDarkModeCss()

  const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light dark" />
<meta name="supported-color-schemes" content="light dark" />
<title>${metaTitle}</title>
<style type="text/css">
${darkCss}
  @media only screen and (max-width: 600px) {
    .oe-pad { padding-left: 20px !important; padding-right: 20px !important; }
    .meta-stack { display: block !important; width: 100% !important; box-sizing: border-box !important;
      border-left: none !important; border-right: none !important; border-bottom: 1px solid ${ORDER_EMAIL.border} !important;
      padding: 14px 0 !important; }
    .meta-stack-last { border-bottom: none !important; }
    .bill-pay-col { display: block !important; width: 100% !important; box-sizing: border-box !important;
      padding: 0 0 18px 0 !important; }
    .bill-pay-col-last { padding-bottom: 0 !important; padding-left: 0 !important; }
    .oe-cta-pair tr { display: block !important; }
    .oe-cta-pair td { display: block !important; width: 100% !important; box-sizing: border-box !important; padding: 8px 0 !important; }
    .oe-cta-secondary { padding-left: 0 !important; padding-top: 0 !important; }
  }
</style>
</head>
<body class="oe-bg-page" style="margin:0;padding:0;background:${ORDER_EMAIL.pageBg};" data-darkreader-inline-bgcolor="${ORDER_EMAIL.pageBg}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="oe-bg-page" style="background:${ORDER_EMAIL.pageBg};border-collapse:collapse;" data-darkreader-inline-bgcolor="${ORDER_EMAIL.pageBg}">
  <tr>
    <td align="center" class="oe-bg-page" style="padding:24px 16px 40px;" data-darkreader-inline-bgcolor="${ORDER_EMAIL.pageBg}">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="oe-bg-shell" style="max-width:620px;border-collapse:collapse;background:${ORDER_EMAIL.white};" data-darkreader-inline-bgcolor="${ORDER_EMAIL.white}">
        <tr>
          <td class="oe-bg-shell oe-br oe-pad" style="background:${ORDER_EMAIL.white};border-bottom:1px solid ${ORDER_EMAIL.border};padding:28px 32px;text-align:center;" data-darkreader-inline-bgcolor="${ORDER_EMAIL.white}">
            ${logoHeader}
          </td>
        </tr>
        ${adminBannerRow}
        ${heroRow}
        <tr>
          <td class="oe-bg-shell oe-br oe-pad" style="background:${ORDER_EMAIL.white};border-top:1px solid ${ORDER_EMAIL.border};border-bottom:1px solid ${ORDER_EMAIL.border};padding:16px 32px;" data-darkreader-inline-bgcolor="${ORDER_EMAIL.white}">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              <tr>
                <td class="meta-stack oe-br" width="33%" valign="top" style="width:33%;padding:0 16px 0 0;border-right:1px solid ${ORDER_EMAIL.border};vertical-align:top;">
                  <p class="oe-text-sec" style="${lblMetaStyle}">${metaLblOrder}</p>
                  <p class="oe-text" style="${valMetaStyle}">${escapeHtml(order.orderNumber)}</p>
                </td>
                <td class="meta-stack oe-br" width="34%" valign="top" style="width:34%;padding:0 16px;border-right:1px solid ${ORDER_EMAIL.border};vertical-align:top;">
                  <p class="oe-text-sec" style="${lblMetaStyle}">${metaLblDate}</p>
                  <p class="oe-text" style="${valMetaStyle}">${escapeHtml(formatOrderConfirmationDate(order.createdAt))}</p>
                </td>
                <td class="meta-stack meta-stack-last oe-br" width="33%" valign="top" style="width:33%;padding:0 0 0 16px;vertical-align:top;">
                  <p class="oe-text-sec" style="${lblMetaStyle}">${metaLblPay}</p>
                  <p class="oe-text" style="${valMetaStyle}">${payMethodHtml}</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td class="oe-bg-shell oe-pad" style="background:${ORDER_EMAIL.white};padding:24px 32px;" data-darkreader-inline-bgcolor="${ORDER_EMAIL.white}">
            <h2 class="oe-text" style="margin:0 0 20px 0;font-family:${OE_SERIF};font-size:16px;font-weight:400;color:${ORDER_EMAIL.dark};text-align:left;line-height:1.3;">${sectionProducts}</h2>
            ${itemsHtml}
          </td>
        </tr>
        <tr>
          <td class="oe-bg-shell oe-pad" style="background:${ORDER_EMAIL.white};padding:0 32px 28px;" data-darkreader-inline-bgcolor="${ORDER_EMAIL.white}">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="oe-bg-hero" style="background:${ORDER_EMAIL.cream};border-radius:6px;border-collapse:separate;" data-darkreader-inline-bgcolor="${ORDER_EMAIL.cream}">
              <tr>
                <td style="padding:20px 24px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                    <tr>
                      <td class="oe-text-sec" style="padding:10px 0;font-family:${OE_SANS};font-size:13px;color:${ORDER_EMAIL.brown};">${lblSubtotal}</td>
                      <td class="oe-text" align="right" style="padding:10px 0;font-family:${OE_SANS};font-size:13px;font-weight:500;color:${ORDER_EMAIL.dark};">${formatLek(order.subtotal)}</td>
                    </tr>
                    ${discountRow}
                    <tr>
                      <td class="oe-text-sec" style="padding:10px 0;font-family:${OE_SANS};font-size:13px;color:${ORDER_EMAIL.brown};">${lblShipping}</td>
                      <td class="oe-text" align="right" style="padding:10px 0;font-family:${OE_SANS};font-size:13px;font-weight:500;color:${ORDER_EMAIL.dark};">${shipValueHtml}</td>
                    </tr>
                    <tr>
                      <td colspan="2" class="oe-br" style="border-top:1px solid ${ORDER_EMAIL.border};padding:0;line-height:0;font-size:0;">&nbsp;</td>
                    </tr>
                    <tr>
                      <td class="oe-text" style="padding:14px 0 0 0;font-family:${OE_SANS};font-size:16px;font-weight:700;color:${ORDER_EMAIL.dark};">${lblTotal}</td>
                      <td class="oe-text" align="right" style="padding:14px 0 0 0;font-family:${OE_SANS};font-size:16px;font-weight:700;color:${ORDER_EMAIL.dark};">${formatLek(order.total)}</td>
                    </tr>
                  </table>
                  ${surplusNotice}
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td class="oe-bg-shell oe-pad" style="background:${ORDER_EMAIL.white};padding:0 32px 32px;" data-darkreader-inline-bgcolor="${ORDER_EMAIL.white}">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="oe-bg-card oe-br" style="border:1px solid ${ORDER_EMAIL.border};border-radius:6px;border-collapse:separate;background:${ORDER_EMAIL.white};" data-darkreader-inline-bgcolor="${ORDER_EMAIL.white}">
              <tr>
                <td style="padding:20px 24px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                    <tr>
                      <td class="bill-pay-col" width="50%" valign="top" style="width:50%;padding:0 16px 0 0;vertical-align:top;">
                        <p class="oe-text-sec" style="${lblAddrStyle}">${lblBilling}</p>
                        <div class="oe-text" style="font-family:${OE_SANS};font-size:13px;line-height:1.5;color:${ORDER_EMAIL.dark};">${orderEmailAddressLines(billing)}</div>
                      </td>
                      <td class="bill-pay-col bill-pay-col-last" width="50%" valign="top" style="width:50%;padding:0 0 0 16px;vertical-align:top;">
                        <p class="oe-text-sec" style="${lblAddrStyle}">${lblPaymentMethod}</p>
                        <div class="oe-text" style="font-family:${OE_SANS};font-size:13px;color:${ORDER_EMAIL.dark};">${payMethodHtml}</div>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
            ${ctaRow}
          </td>
        </tr>
        <tr>
          <td class="oe-footer-light" style="background:#ffffff !important;border-top:0.5px solid ${ORDER_EMAIL.border};padding:24px 32px;text-align:center;" data-darkreader-inline-bgcolor="#ffffff">
            <p class="oe-footer-copy" style="margin:0;font-family:${OE_SANS};font-size:11px;color:${ORDER_EMAIL.muted};letter-spacing:0.04em;line-height:1.55;text-align:center;">${footerCopyrightHtml}</p>
            ${
              socialRow
                ? `<div class="oe-footer-divider" style="width:80%;max-width:480px;margin:16px auto 0 auto;border-top:0.5px solid ${ORDER_EMAIL.border};font-size:0;line-height:0;">&nbsp;</div>
            <div style="margin:16px 0 0 0;text-align:center;">${socialRow}</div>`
                : ''
            }
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`

  return { html, attachments }
}

/** Any absolute path on the shop (e.g. `/admin/orders/…`). */
function absoluteShopPath(siteOrigin: string, path: string): string {
  const o = normalizeStorefrontOriginForEmail(siteOrigin)
  if (!o) return ''
  const p = path.startsWith('/') ? path : `/${path}`
  try {
    return new URL(p, o).href
  } catch {
    return `${o}${p}`
  }
}

function formatAdminOrderDateTime(d: Date): string {
  const loc = getEmailSendLocale()
  return d.toLocaleString(loc === 'sq' ? 'sq-AL' : 'en-GB', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function addressPhoneField(addr: Record<string, unknown>): string {
  const p = addr.phone ?? addr.phoneNumber
  return typeof p === 'string' ? p.trim() : ''
}

function buildAdminNewOrderTopBanner(
  order: Order,
  ship: Record<string, unknown>,
  adminCopy: Record<string, string>
): string {
  const lbl = (key: string, fallback: string) => escapeHtml(adminCopy[key] ?? fallback)
  const customerEmail = typeof ship.email === 'string' ? ship.email.trim() : ''
  const phone = addressPhoneField(ship)
  const registered = Boolean(order.userId)
  const accountLine = registered
    ? `✓ ${lbl('html.admin_client_registered', 'Registered')}`
    : lbl('html.admin_client_guest', 'Guest')
  const heroSub = escapeHtml(
    fillEmailTemplate(adminCopy['html.admin_hero_sub'] ?? '{orderNumber} · {dateTime}', {
      orderNumber: order.orderNumber,
      dateTime: formatAdminOrderDateTime(order.createdAt),
    })
  )

  const emailPart = customerEmail
    ? `<a href="mailto:${escapeHtml(customerEmail)}" class="oe-text" style="color:${ORDER_EMAIL.accent};text-decoration:none;">${escapeHtml(customerEmail)}</a>`
    : `<span class="oe-text-sec" style="color:${ORDER_EMAIL.brown};">—</span>`
  const phonePart =
    phone !== ''
      ? `<span class="oe-text-sec" style="color:${ORDER_EMAIL.muted};"> · </span><span class="oe-text" style="font-family:${OE_SANS};font-size:12px;color:${ORDER_EMAIL.dark};">${escapeHtml(phone)}</span>`
      : ''

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="oe-admin-banner oe-br oe-bg-hero" style="border-collapse:separate;background:${ORDER_EMAIL.cream};border-radius:6px;border:1px solid ${ORDER_EMAIL.border};border-left:4px solid ${ORDER_EMAIL.accent};">
  <tr>
    <td style="padding:22px 26px 24px;">
      <p class="oe-text-sec" style="margin:0 0 10px 0;font-family:${OE_SANS};font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${ORDER_EMAIL.accent};line-height:1.3;">${lbl('html.admin_badge', 'New order')}</p>
      <p class="oe-text" style="margin:0 0 12px 0;font-family:${OE_SERIF};font-size:24px;font-weight:400;line-height:1.2;color:${ORDER_EMAIL.dark};">${lbl('html.admin_hero_title', 'New order received')}</p>
      <p class="oe-text-sec" style="margin:0 0 16px 0;font-family:${OE_SANS};font-size:13px;line-height:1.5;color:${ORDER_EMAIL.brown};">${heroSub}</p>
      <p style="margin:0;font-family:${OE_SANS};font-size:12px;line-height:1.55;">
        ${emailPart}${phonePart}<span class="oe-text-sec" style="color:${ORDER_EMAIL.muted};"> · </span><span class="oe-text" style="color:${ORDER_EMAIL.dark};">${accountLine}</span>
      </p>
    </td>
  </tr>
</table>`
}

async function buildAdminNewOrderHtml(
  order: Order & { items: OrderItem[]; giftCardSurplusCashbackLek?: number | null },
  ship: Record<string, unknown>,
  branding: { siteUrl: string; logoUrl: string | null },
  storeName: string,
  adminCopy: Record<string, string>
): Promise<BuiltEmail> {
  const customerCopy = await resolveEmailStrings('customer_order_confirmation')
  const mergedCopy: Record<string, string> = {
    ...customerCopy,
    'html.meta_title': fillEmailTemplate(
      adminCopy['html.admin_meta_title'] ?? adminCopy['subject'] ?? 'New order {orderNumber} — {storeName}',
      withStoreNameVars(storeName, { orderNumber: order.orderNumber })
    ),
  }
  const manageUrl = absoluteShopPath(branding.siteUrl, `/admin/orders/${order.id}`)
  return buildCustomerOrderConfirmationHtml(order, ship, branding, storeName, mergedCopy, {
    topBannerHtml: buildAdminNewOrderTopBanner(order, ship, adminCopy),
    omitHero: true,
    secondaryCta:
      manageUrl !== ''
        ? {
            href: manageUrl,
            label: adminCopy['html.admin_btn_manage'] ?? 'Manage order',
          }
        : undefined,
  })
}

type SendCustomerMailResult = { ok: true } | { ok: false; error: string }

/**
 * Sends only the storefront order confirmation (same template as checkout), e.g. from Admin.
 * Does not send the internal admin alert.
 */
export async function sendCustomerOrderConfirmationEmail(
  order: Order & { items: OrderItem[]; giftCardSurplusCashbackLek?: number | null },
  options?: { subjectPrefix?: string }
): Promise<SendCustomerMailResult> {
  const cfg = getSmtpConfig()
  if (!cfg.enabled) {
    return { ok: false, error: 'SMTP is not configured (SMTP_HOST, SMTP_USER, SMTP_PASSWORD).' }
  }

  const ship = order.shippingAddress as Record<string, unknown>
  const customerEmail = typeof ship.email === 'string' ? ship.email.trim() : ''
  if (!customerEmail) {
    return { ok: false, error: 'This order has no customer email on the shipping address.' }
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })

  const storeName = resolveOrderEmailStoreName()
  const branding = await loadEmailBranding()
  const copy = await resolveEmailStrings('customer_order_confirmation')
  const { html, attachments } = await buildCustomerOrderConfirmationHtml(order, ship, branding, storeName, copy)

  const surplusLek = Math.max(0, Math.floor(Number(order.giftCardSurplusCashbackLek ?? 0)))
  const surplusText =
    surplusLek > 0
      ? order.userId
        ? fillEmailTemplate(copy['text.surplus_credited'] ?? '', { amount: formatLek(surplusLek) })
        : fillEmailTemplate(copy['text.surplus_guest'] ?? '', { amount: formatLek(surplusLek) })
      : ''

  const cod = copy['html.payment_cod'] ?? 'Cash on delivery'
  const paymentSummary =
    order.paymentMethod.trim().toUpperCase() === 'COD'
      ? `${cod}.`
      : `${order.paymentMethod.trim()}.`

  const plainBody = fillEmailTemplate(copy['text.body'] ?? '', {
    orderNumber: order.orderNumber,
    total: formatLek(order.total),
    paymentSummary,
    surplusSuffix: surplusText,
  })
  const plainViewUrl = orderConfirmationViewUrl(branding.siteUrl, order.orderNumber)
  const textBody = plainViewUrl ? `${plainBody}\n\n${plainViewUrl}` : plainBody

  try {
    await transporter.sendMail({
      from: cfg.from,
      to: customerEmail,
      subject: `${options?.subjectPrefix ?? ''}${fillEmailTemplate(
        copy['subject'] ?? '{storeName} — {orderNumber}',
        withStoreNameVars(storeName, { orderNumber: order.orderNumber })
      )}`,
      text: textBody,
      html,
      attachments,
    })
    return { ok: true }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Could not send email'
    console.error('[mail] sendCustomerOrderConfirmationEmail:', e)
    return { ok: false, error: msg }
  }
}

export async function sendCustomerOrderCancelledEmail(
  order: Order & { items: OrderItem[]; giftCardSurplusCashbackLek?: number | null }
): Promise<SendCustomerMailResult> {
  const cfg = getSmtpConfig()
  if (!cfg.enabled) {
    return { ok: false, error: 'SMTP is not configured (SMTP_HOST, SMTP_USER, SMTP_PASSWORD).' }
  }

  const ship = order.shippingAddress as Record<string, unknown>
  const customerEmail = typeof ship.email === 'string' ? ship.email.trim() : ''
  if (!customerEmail) {
    return { ok: false, error: 'This order has no customer email on the shipping address.' }
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })

  const storeName = resolveOrderEmailStoreName()
  const branding = await loadEmailBranding()
  const baseCopy = await resolveEmailStrings('customer_order_confirmation')
  const cancelledCopy = await resolveEmailStrings('customer_order_cancelled')
  const copy = { ...baseCopy, ...cancelledCopy }
  const { html, attachments } = await buildCustomerOrderConfirmationHtml(
    order,
    ship,
    branding,
    storeName,
    copy
  )

  const plainBody = fillEmailTemplate(cancelledCopy['text.body'] ?? '', {
    orderNumber: order.orderNumber,
  })
  const plainViewUrl = orderConfirmationViewUrl(branding.siteUrl, order.orderNumber)
  const textBody = plainViewUrl ? `${plainBody}\n\n${plainViewUrl}` : plainBody

  try {
    await transporter.sendMail({
      from: cfg.from,
      to: customerEmail,
      subject: fillEmailTemplate(
        cancelledCopy['subject'] ?? '{storeName} — Order {orderNumber} cancelled',
        withStoreNameVars(storeName, { orderNumber: order.orderNumber })
      ),
      text: textBody,
      html,
      attachments,
    })
    return { ok: true }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Could not send email'
    console.error('[mail] sendCustomerOrderCancelledEmail:', e)
    return { ok: false, error: msg }
  }
}

/** Fire-and-forget safe: failures are logged, not thrown to callers. */
export async function sendOrderEmails(
  order: Order & { items: OrderItem[]; giftCardSurplusCashbackLek?: number | null }
): Promise<void> {
  const cfg = getSmtpConfig()
  if (!cfg.enabled) {
    console.warn('[mail] SMTP not configured (set SMTP_HOST, SMTP_USER, SMTP_PASSWORD); skipping order emails.')
    return
  }

  const ship = order.shippingAddress as Record<string, unknown>
  const customerEmail = typeof ship.email === 'string' ? ship.email.trim() : ''
  if (!customerEmail) {
    console.warn('[mail] No customer email on order; skipping customer confirmation.')
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })

  const adminStrings = await resolveEmailStrings('admin_new_order')
  const adminNotify = await resolveOrderNotifyEmail()
  const storeName = resolveOrderEmailStoreName()
  const branding = await loadEmailBranding()

  const tasks: Promise<unknown>[] = []

  if (customerEmail) {
    tasks.push(
      sendCustomerOrderConfirmationEmail(order).then((r) => {
        if (!r.ok) console.error('[mail] customer confirmation:', r.error)
      })
    )
  }

  if (adminNotify) {
    const adminSubject = fillEmailTemplate(
      adminStrings['subject'] ?? 'New order {orderNumber} — {storeName}',
      withStoreNameVars(storeName, { orderNumber: order.orderNumber })
    )
    const adminTextBase = fillEmailTemplate(adminStrings['text.body'] ?? '', {
      orderNumber: order.orderNumber,
      total: formatLek(order.total),
      customerEmail: customerEmail || 'n/a',
    })
    const adminViewUrl = orderConfirmationViewUrl(branding.siteUrl, order.orderNumber)
    const adminManageUrl = absoluteShopPath(branding.siteUrl, `/admin/orders/${order.id}`)
    const adminText = [adminTextBase, adminViewUrl, adminManageUrl].filter(Boolean).join('\n\n')
    tasks.push(
      buildAdminNewOrderHtml(order, ship, branding, storeName, adminStrings)
        .then(({ html, attachments }) =>
          transporter.sendMail({
            from: cfg.from,
            to: adminNotify,
            subject: adminSubject,
            text: adminText,
            html,
            attachments,
          })
        )
        .catch((e) => console.error('[mail] admin new order:', e))
    )
  } else {
    console.warn(
      '[mail] No shop admin email (Admin → Settings) and ORDER_NOTIFY_EMAIL not set; skipping admin notification.'
    )
  }

  await Promise.all(tasks)
}

export type GiftCardEmailLine = {
  code: string
  amount: number
  productName: string
}

export type GiftCardEmailRecipient = {
  firstName?: string | null
  lastName?: string | null
  message?: string | null
  /** Who offered the gift (sender's name shown in the card). */
  fromName?: string | null
}

export type SendGiftCardEmailResult = { ok: true } | { ok: false; error: string }

function formatGiftCardAmountDigits(n: number): string {
  return Math.round(Number(n)).toLocaleString('sq-AL', { maximumFractionDigits: 0 })
}

function giftCardEmailSiteLink(shopUrl: string): { href: string; label: string } {
  const raw = shopUrl.trim()
  if (!raw) return { href: 'https://dimocenter.al', label: 'dimocenter.al' }
  try {
    const url = /^https?:\/\//i.test(raw) ? new URL(raw) : new URL(`https://${raw}`)
    const host = url.hostname.replace(/^www\./i, '')
    return { href: url.origin, label: host || 'dimocenter.al' }
  } catch {
    return { href: 'https://dimocenter.al', label: 'dimocenter.al' }
  }
}

/** Divider from dimo_perfume_gift_card: horizontal lines + small gold diamond. Email-safe. */
function giftCardDividerRef(borderMuted: string, gold: string): string {
  const line = `<tr><td style="background-color:${borderMuted};height:1px;line-height:1px;font-size:1px;mso-line-height-rule:exactly;">&#8203;</td></tr>`
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0;">
<tr>
<td valign="middle" style="padding:0;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">${line}</table>
</td>
<td width="32" valign="middle" align="center" style="padding:0 10px;line-height:0;">
<span style="font-family:'Cormorant Garamond',Georgia,Times,serif;font-size:11px;line-height:1;color:${gold};opacity:0.72;">◇</span>
</td>
<td valign="middle" style="padding:0;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">${line}</table>
</td>
</tr>
</table>`
}

function buildGiftCardEmailHtml(
  payload: {
    orderNumber: string
    lines: GiftCardEmailLine[]
    recipient?: GiftCardEmailRecipient | null
  },
  storeName: string,
  shopUrl: string,
  logoAbsUrl: string,
  copy: Record<string, string>
): string {
  const GOLD = '#b8974a'
  const serif = `'Cormorant Garamond', Georgia, 'Times New Roman', serif`
  const sans = `'Jost', 'Helvetica Neue', Helvetica, Arial, sans-serif`
  const pageBg = '#f6f6f5'
  const paper = '#ffffff'
  const ink = '#1a1918'
  const inkMuted = '#6e6d6b'
  const borderMuted = '#e8e8e7'
  const borderCard = '#e5e5e4'

  const recipient = payload.recipient ?? null
  const recipientFullName = recipient
    ? [recipient.firstName, recipient.lastName].filter(Boolean).join(' ').trim()
    : ''
  const greetingName = recipient?.firstName?.trim() || recipientFullName
  const fromName = recipient?.fromName?.trim() || ''
  const personalMessage = recipient?.message?.trim() || ''
  const totalAmount = payload.lines.reduce((s, l) => s + Number(l.amount), 0)

  const greetingPart = greetingName ? `${escapeHtml(greetingName)}, ` : ''
  const fromPart = fromName ? `from ${escapeHtml(fromName)} ` : ''
  const preheaderPlain = fillEmailTemplate(copy['html.preheader'] ?? '', {
    greetingPart,
    fromPart,
    amount: escapeHtml(formatLek(totalAmount)),
    storeName: escapeHtml(storeName),
  })
  const preheader = `<div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0;mso-hide:all;">${preheaderPlain}</div>`
  const docTitle = escapeHtml(fillEmailTemplate(copy['html.document_title'] ?? '', { storeName }))

  const heroEyebrow = escapeHtml(copy['html.lux.hero_eyebrow'] ?? '')
  const brandTagline = escapeHtml(copy['html.lux.brand_tagline'] ?? '')
  const recipientLabel = escapeHtml(copy['html.lux.recipient_label'] ?? 'For')
  const currencyLbl = escapeHtml(copy['html.lux.currency_label'] ?? 'Lek')
  const codesHeadingSingle = escapeHtml(copy['html.lux.codes_heading_one'] ?? 'Gift code')
  const checkoutHint = escapeHtml(copy['html.lux.checkout_hint'] ?? '')
  const quoteSignoff = escapeHtml((fromName || storeName || 'Dimo Center').trim())
  const { href: shopHrefNorm, label: siteHostLbl } = giftCardEmailSiteLink(shopUrl)
  const siteHostEscaped = escapeHtml(siteHostLbl)
  const shopHrefEscaped = escapeHtml(shopHrefNorm)

  const orderFooter = escapeHtml(
    fillEmailTemplate(copy['html.lux.footer_order'] ?? 'Order {orderNumber}', {
      orderNumber: payload.orderNumber,
    }),
  )

  const amountDigitsRaw = escapeHtml(formatGiftCardAmountDigits(totalAmount))
  const ornament = `<p style="margin:0;color:${GOLD};font-size:22px;line-height:1;letter-spacing:8px;text-align:center;opacity:0.5;font-family:${serif};">&#8212; &#10022; &#8212;</p>`

  const brandBlock =
    logoAbsUrl.trim() !== ''
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
<tr><td align="center" style="padding:0;">
<img src="${escapeHtml(logoAbsUrl.trim())}" alt="${escapeHtml(storeName)}" width="200" border="0" style="display:block;max-width:200px;width:100%;height:auto;margin:0 auto;border:0;outline:none;line-height:0;" />
</td></tr></table>`
      : `<p style="margin:0;font-family:${serif};font-size:28px;line-height:1.05;font-weight:300;letter-spacing:0.44em;text-transform:uppercase;color:${ink};text-align:center;">${escapeHtml(storeName)}</p>
<p style="margin:3px 0 0;font-family:${sans};font-size:9px;line-height:1.5;color:${GOLD};letter-spacing:0.45em;text-transform:uppercase;">${brandTagline}</p>`

  const dividerPadOuter = `padding:19px 28px`

  const dividerPrimary = `<tr><td style="${dividerPadOuter};">${giftCardDividerRef(borderMuted, GOLD)}</td></tr>`
  const dividerAfterAmount = `<tr><td style="${dividerPadOuter};padding-top:19px;">${giftCardDividerRef(borderMuted, GOLD)}</td></tr>`

  const recipientBlock =
    recipientFullName !== ''
      ? `<tr>
<td align="center" style="padding:22px 32px 0;">
<p style="margin:0;font-family:${sans};font-size:9px;line-height:1.4;letter-spacing:0.34em;text-transform:uppercase;color:${inkMuted};">${recipientLabel}</p>
<p style="margin:2px 0 0;font-family:${serif};font-size:22px;line-height:1.25;font-weight:300;color:${ink};letter-spacing:0.08em;">${escapeHtml(recipientFullName)}</p>
</td>
</tr>`
      : ''

  const messageBlock =
    personalMessage !== ''
      ? `<tr>
<td align="center" style="padding:14px 32px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${borderMuted};max-width:396px;background:${paper}">
<tr><td style="padding:26px 19px 19px;font-family:${serif};position:relative;">
<span style="font-family:${serif};font-size:52px;line-height:1;color:${GOLD};opacity:0.25;text-align:left;display:block;margin:-8px 0 4px">&ldquo;</span>
<p style="margin:0;font-family:${serif};font-style:italic;font-size:15px;font-weight:300;line-height:1.7;color:${inkMuted};position:relative">${escapeHtml(personalMessage).replace(/\r\n|\n/g, '<br />')}</p>
<p style="margin:10px 0 0;text-align:right;font-family:${sans};font-size:10px;line-height:1.3;letter-spacing:0.16em;text-transform:uppercase;color:${GOLD};">${quoteSignoff}</p>
</td></tr>
</table>
</td>
</tr>`
      : ''

  const codesWrapped = payload.lines
      .map((line, idx) => {
        const top = idx === 0 ? '22px' : '23px'
        const lblForLine =
          payload.lines.length === 1
            ? codesHeadingSingle
            : escapeHtml(
                fillEmailTemplate(copy['html.lux.code_line_label'] ?? 'Gift · {amount}', {
                  amount: formatLek(line.amount),
                }),
              )
        const codeEscaped = escapeHtml(line.code)
        return `<tr><td align="center" style="padding:${top} 32px ${idx === payload.lines.length - 1 ? '12px' : '0'};">
<p style="margin:0;font-family:${sans};font-size:9px;line-height:1.4;letter-spacing:0.38em;text-transform:uppercase;color:${inkMuted};">${lblForLine}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:10px auto 0;border-collapse:collapse;">
<tr><td style="border:1px solid ${GOLD};border-radius:1px;padding:14px 20px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="middle" align="center" style="padding:0;">
<span style="font-family:${sans},ui-monospace,monospace;font-size:15px;font-weight:300;letter-spacing:0.22em;color:${ink};word-break:break-all;">${codeEscaped}</span>
</td>
</tr></table>
</td></tr>
</table>
</td></tr>`
      })
    .join('')

  const totalLine =
    payload.lines.length > 1
      ? `<tr><td align="center" style="padding:6px 32px 0;">
<p style="margin:0;font-family:${sans};font-size:12px;line-height:1.5;color:${inkMuted};">${escapeHtml(fillEmailTemplate(copy['html.total_value'] ?? '', { amount: formatLek(totalAmount) }))}</p>
</td></tr>`
      : ''

  const noteRow = `<tr><td align="center" style="padding:8px 32px 4px;">
<p style="margin:8px auto 0;max-width:396px;font-family:${sans};font-size:10px;line-height:1.4;letter-spacing:0.09em;color:${inkMuted};opacity:0.7;">${checkoutHint}</p>
</td></tr>`

  return `<!DOCTYPE html>
<html lang="sq">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${docTitle}</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&family=Jost:wght@200;300;400&display=swap" rel="stylesheet" />
<style type="text/css">body{margin:0;padding:0}a{text-decoration:none}</style>
</head>
<body style="margin:0;padding:0;background:${pageBg};">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${pageBg}">
<tr><td align="center" style="padding:48px 16px;font-family:${sans};box-sizing:border-box;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="460" style="width:100%;max-width:460px;background:${paper};border:1px solid ${borderCard};border-radius:2px;overflow:hidden;">
<tr><td style="padding:32px 24px 0;text-align:center;">${ornament}</td></tr>
<tr><td align="center" style="padding:12px 32px 0;">
${brandBlock}
</td></tr>
${dividerPrimary}
<tr><td align="center" style="padding:0 32px 16px;">
<p style="margin:0;font-family:${sans};font-size:9px;line-height:1.4;letter-spacing:0.39em;text-transform:uppercase;color:${inkMuted};">${heroEyebrow}</p>
<p style="margin:8px 0 0;font-family:${serif};font-size:60px;line-height:1;font-weight:300;color:${ink};letter-spacing:-1px;">${amountDigitsRaw}</p>
<span style="display:block;margin-top:2px;font-family:${serif};font-size:20px;line-height:1;font-weight:300;color:${GOLD};letter-spacing:0.15em;text-align:center;">${currencyLbl}</span>
</td></tr>
${dividerAfterAmount}
${recipientBlock}
${messageBlock}
${codesWrapped}
${totalLine}
${noteRow}
<tr><td style="padding:22px 28px;border-top:1px solid ${borderMuted};vertical-align:middle;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td align="left" valign="middle" width="52%" style="vertical-align:middle;">
<a href="${shopHrefEscaped}" style="display:inline-block;font-family:${sans};font-size:10px;line-height:1;letter-spacing:0.33em;text-transform:uppercase;color:${GOLD};opacity:0.7;">${siteHostEscaped}</a>
</td>
<td align="right" valign="middle" width="48%" style="vertical-align:middle;">
<span style="font-family:${sans};font-size:9px;line-height:1;letter-spacing:0.1em;color:${inkMuted};opacity:0.5;">${orderFooter}</span>
</td></tr>
</table>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

/**
 * Sends gift card code(s) to the customer. Used when an order is marked paid/completed
 * and for admin “Resend”.
 */
export async function sendGiftCardEmail(
  to: string,
  payload: {
    orderNumber: string
    lines: GiftCardEmailLine[]
    recipient?: GiftCardEmailRecipient | null
  },
  options?: { subjectPrefix?: string }
): Promise<SendGiftCardEmailResult> {
  const cfg = getSmtpConfig()
  if (!cfg.enabled) {
    return { ok: false, error: 'SMTP is not configured (SMTP_HOST, SMTP_USER, SMTP_PASSWORD).' }
  }
  const email = to.trim()
  if (!email) {
    return { ok: false, error: 'Recipient email is missing.' }
  }

  const storeName = process.env.SMTP_FROM_NAME?.trim() || 'Dimo Center'
  const branding = await loadEmailBranding()
  const base = branding.siteUrl.replace(/\/+$/, '')
  const shopUrl = base !== '' ? `${base}/shop` : ''
  const logoAbsUrl = branding.logoUrl ? absoluteImageUrlForEmail(base, branding.logoUrl) : ''

  const gc = await resolveEmailStrings('gift_card')
  const html = buildGiftCardEmailHtml(payload, storeName, shopUrl, logoAbsUrl, gc)
  const r = payload.recipient ?? null
  const greetingName =
    r?.firstName?.trim() || [r?.firstName, r?.lastName].filter(Boolean).join(' ').trim()
  const fromLabel = r?.fromName?.trim()
  const msgBlock = r?.message?.trim()
    ? `"${r.message.trim()}"${fromLabel ? `\n— ${fromLabel}` : ''}\n\n`
    : ''
  const codesBlock = payload.lines
    .map((l) => `  ${l.code}   ·   ${formatLek(l.amount)}   ·   ${l.productName}`)
    .join('\n')

  const greetingLine = greetingName
    ? fillEmailTemplate(gc['text.dear'] ?? '', { greetingName })
    : gc['text.hello'] ?? 'Hello,'

  const bodyParagraph = fromLabel
    ? fillEmailTemplate(gc['text.body_from'] ?? '', { fromLabel, storeName })
    : fillEmailTemplate(gc['text.body_anon'] ?? '', { storeName })

  const cardsHeading =
    payload.lines.length > 1 ? gc['text.cards_many'] ?? '' : gc['text.cards_one'] ?? ''

  const shopUrlPart = shopUrl ? ` (${shopUrl})` : ''

  const redeemBlock = [
    gc['text.redeem_title'] ?? '',
    `  1. ${fillEmailTemplate(gc['text.redeem_step1'] ?? '', { storeName, shopUrlPart })}`,
    `  2. ${gc['text.redeem_step2'] ?? ''}`,
    `  3. ${gc['text.redeem_step3'] ?? ''}`,
  ].join('\n')

  const textBody = `${gc['text.opening'] ?? ''}

${greetingLine}

${bodyParagraph}

${msgBlock}${cardsHeading}
${codesBlock}

${redeemBlock}

${gc['text.keep_private'] ?? ''}

${fillEmailTemplate(gc['text.order_line'] ?? '', { orderNumber: payload.orderNumber })}
${fillEmailTemplate(gc['text.signoff'] ?? '', { storeName })}`

  const mailSubject = greetingName
    ? fillEmailTemplate(gc['subject.with_name'] ?? '', { greetingName, storeName })
    : fillEmailTemplate(gc['subject.generic'] ?? '', { storeName })

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })

  try {
    await transporter.sendMail({
      from: cfg.from,
      to: email,
      subject: `${options?.subjectPrefix ?? ''}${mailSubject}`,
      text: textBody,
      html,
    })
    return { ok: true }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Could not send email'
    console.error('[mail] sendGiftCardEmail:', e)
    return { ok: false, error: msg }
  }
}

function formatTestAuthDateSq(d: Date): string {
  return d.toLocaleString('sq-AL', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const TEST_SUBJECT_PREFIX = '[TEST] '

function buildEmailTemplateTestOrder(
  customerEmail: string
): Order & { items: OrderItem[]; giftCardSurplusCashbackLek?: number | null } {
  const ship: Record<string, unknown> = {
    email: customerEmail,
    fullName: 'Alex Customer',
    phone: '+355 69 123 4567',
    street: 'Rruga Dëshmorët e Kombit 1',
    city: 'Tirana',
    postcode: '1001',
    country: 'Albania',
  }
  const line: OrderItem = {
    id: 'email-test-line',
    orderId: 'email-test-order',
    productId: 'email-test-product',
    productName: 'Sample product (email test)',
    variantId: null,
    variantLabel: '50 ml',
    sku: null,
    quantity: 1,
    unitPrice: 12500,
    lineTotal: 12500,
    image: '',
    giftRecipient: null,
  }
  return {
    id: 'email-test-order',
    orderNumber: 'TEST-4242',
    userId: 'email-test-user',
    status: 'paid',
    paymentMethod: 'COD',
    subtotal: 12500,
    shipping: 500,
    tax: 0,
    couponCode: 'SAVE10',
    couponDiscount: 1250,
    firstOrderDiscount: 0,
    cashbackUsed: 0,
    cashbackEarned: 0,
    cashbackCreditProcessed: false,
    giftCardSurplusCashbackLek: 500,
    total: 11750,
    shippingAddress: ship,
    billingAddress: ship,
    notes: null,
    trackingNumber: null,
    createdAt: new Date('2026-01-15T12:00:00.000Z'),
    updatedAt: new Date('2026-01-15T12:00:00.000Z'),
    items: [line],
  } as unknown as Order & { items: OrderItem[]; giftCardSurplusCashbackLek?: number | null }
}

/**
 * Sends one preview message for the given catalog type to {@link resolveOrderNotifyEmail}
 * (Shop admin email on Admin → Settings, else `ORDER_NOTIFY_EMAIL`), using current SMTP +
 * DB email translations. Subjects are prefixed with `[TEST]`.
 */
export async function sendEmailTemplateTest(
  emailType: EmailTypeId
): Promise<{ ok: true; sentTo: string } | { ok: false; error: string }> {
  const cfg = getSmtpConfig()
  if (!cfg.enabled) {
    return { ok: false, error: 'SMTP is not configured (SMTP_HOST, SMTP_USER, SMTP_PASSWORD).' }
  }

  const to = await resolveOrderNotifyEmail()
  if (!to) {
    return {
      ok: false,
      error:
        'No shop admin email configured. Set Shop admin email (order alerts) in Admin → Settings, or set ORDER_NOTIFY_EMAIL.',
    }
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })

  try {
    switch (emailType) {
      case 'customer_order_confirmation': {
        const r = await sendCustomerOrderConfirmationEmail(buildEmailTemplateTestOrder(to), {
          subjectPrefix: TEST_SUBJECT_PREFIX,
        })
        return r.ok ? { ok: true, sentTo: to } : r
      }
      case 'customer_order_cancelled': {
        const r = await sendCustomerOrderCancelledEmail(buildEmailTemplateTestOrder(to))
        if (!r.ok) return r
        return { ok: true, sentTo: to }
      }
      case 'admin_new_order': {
        const order = buildEmailTemplateTestOrder('buyer@example.com')
        const ship = order.shippingAddress as Record<string, unknown>
        const adminStrings = await resolveEmailStrings('admin_new_order')
        const customerEmail = typeof ship.email === 'string' ? ship.email.trim() : 'n/a'
        const storeName = resolveOrderEmailStoreName()
        const branding = await loadEmailBranding()
        const adminSubject = fillEmailTemplate(
          adminStrings['subject'] ?? 'New order {orderNumber} — {storeName}',
          withStoreNameVars(storeName, { orderNumber: order.orderNumber })
        )
        const adminTextBase = fillEmailTemplate(adminStrings['text.body'] ?? '', {
          orderNumber: order.orderNumber,
          total: formatLek(order.total),
          customerEmail,
        })
        const adminViewUrl = orderConfirmationViewUrl(branding.siteUrl, order.orderNumber)
        const adminManageUrl = absoluteShopPath(branding.siteUrl, `/admin/orders/${order.id}`)
        const adminText = [adminTextBase, adminViewUrl, adminManageUrl].filter(Boolean).join('\n\n')
        const { html, attachments } = await buildAdminNewOrderHtml(order, ship, branding, storeName, adminStrings)
        await transporter.sendMail({
          from: cfg.from,
          to,
          subject: `${TEST_SUBJECT_PREFIX}${adminSubject}`,
          text: adminText,
          html,
          attachments,
        })
        return { ok: true, sentTo: to }
      }
      case 'customer_registered': {
        const str = await resolveEmailStrings('customer_registered')
        const branding = await loadTransactionalEmailBranding()
        const siteUrl = branding.siteUrl.trim()
        if (!siteUrl) {
          return {
            ok: false,
            error:
              'Set NEXT_PUBLIC_SITE_URL or SITE_URL so the welcome email test can build account links.',
          }
        }
        const storeName = branding.storeName
        const firstName = 'Test'
        const customerEmail = to
        const registrationDate = formatTestAuthDateSq(new Date())
        const accountUrl = absoluteUrl(siteUrl, '/account')
        const subject = fillEmailTemplate(str['subject'] ?? '', { storeName, firstName })
        const text = fillEmailTemplate(str['text.body'] ?? '', {
          firstName,
          customerEmail,
          registrationDate,
          accountUrl,
        })
        const { html, attachments } = await buildCustomerRegisteredEmailHtml(branding, storeName, {
          firstName,
          customerEmail,
          registrationDate,
          accountUrl,
        })
        await transporter.sendMail({
          from: cfg.from,
          to,
          subject: `${TEST_SUBJECT_PREFIX}${subject}`,
          text,
          html,
          attachments,
        })
        return { ok: true, sentTo: to }
      }
      case 'customer_password_reset': {
        const str = await resolveEmailStrings('customer_password_reset')
        const branding = await loadTransactionalEmailBranding()
        const siteUrl = branding.siteUrl.trim()
        if (!siteUrl) {
          return {
            ok: false,
            error: 'Set NEXT_PUBLIC_SITE_URL or SITE_URL so the reset email test can build links.',
          }
        }
        const storeName = branding.storeName
        const customerEmail = to
        const resetUrl = `${siteUrl.replace(/\/+$/, '')}/reset-password?token=test-token-preview`
        const requestIp = '203.0.113.1'
        const requestDate = formatTestAuthDateSq(new Date())
        const subject = fillEmailTemplate(str['subject'] ?? '', { storeName })
        const text = fillEmailTemplate(str['text.body'] ?? '', {
          resetUrl,
          customerEmail,
          requestIp,
          requestDate,
        })
        const { html, attachments } = await buildCustomerResetPasswordEmailHtml(branding, storeName, {
          customerEmail,
          resetUrl,
          requestIp,
          requestDate,
        })
        await transporter.sendMail({
          from: cfg.from,
          to,
          subject: `${TEST_SUBJECT_PREFIX}${subject}`,
          text,
          html,
          attachments,
        })
        return { ok: true, sentTo: to }
      }
      case 'gift_card': {
        const r = await sendGiftCardEmail(
          to,
          {
            orderNumber: 'TEST-GC-001',
            lines: [
              {
                code: 'DIMO-TEST12ABCDE',
                amount: 5000,
                productName: 'Gift card (email test)',
              },
            ],
            recipient: {
              firstName: 'Jamie',
              lastName: 'Recipient',
              message: 'Enjoy something wonderful — this is a test from Email translations.',
              fromName: 'Dimo Center (test sender)',
            },
          },
          { subjectPrefix: TEST_SUBJECT_PREFIX }
        )
        return r.ok ? { ok: true, sentTo: to } : r
      }
      case 'discovery_tester_low_stock': {
        const items = [
          { id: 'tester-sample-a', name: 'Discovery tester kit A', brandName: 'Sample Maison', stock: 1 },
          { id: 'tester-sample-b', name: 'Discovery tester kit B', brandName: 'Sample Maison', stock: 2 },
        ]
        const str = await resolveEmailStrings('discovery_tester_low_stock')
        const subject =
          items.length === 1
            ? str['subject.one']!
            : fillEmailTemplate(str['subject.many']!, { count: items.length })
        const rows = items
          .map(
            (item) =>
              `<tr><td style="padding:8px;border:1px solid #ddd;">${escapeHtml(item.name)}</td><td style="padding:8px;border:1px solid #ddd;">${escapeHtml(item.id)}</td><td style="padding:8px;border:1px solid #ddd;">${escapeHtml(item.brandName || '-')}</td><td style="padding:8px;border:1px solid #ddd;" align="right">${item.stock}</td></tr>`
          )
          .join('')
        const intro = str['html.intro'] ?? ''
        const thName = escapeHtml(str['html.th_name'] ?? 'Name')
        const thSlug = escapeHtml(str['html.th_slug'] ?? 'Slug')
        const thBrand = escapeHtml(str['html.th_brand'] ?? 'Brand')
        const thStock = escapeHtml(str['html.th_stock'] ?? 'Stock')
        await transporter.sendMail({
          from: cfg.from,
          to,
          subject: `${TEST_SUBJECT_PREFIX}${subject}`,
          text: [
            str['text.lines_intro'] ?? '',
            '',
            ...items.map((item) => `${item.name} (${item.id}) - stock: ${item.stock}`),
          ].join('\n'),
          html: `${intro}<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><thead><tr><th style="padding:8px;border:1px solid #ddd;text-align:left;">${thName}</th><th style="padding:8px;border:1px solid #ddd;text-align:left;">${thSlug}</th><th style="padding:8px;border:1px solid #ddd;text-align:left;">${thBrand}</th><th style="padding:8px;border:1px solid #ddd;text-align:right;">${thStock}</th></tr></thead><tbody>${rows}</tbody></table>`,
        })
        return { ok: true, sentTo: to }
      }
      case 'contact_form_admin': {
        const em = await resolveEmailStrings('contact_form_admin')
        const name = 'Email template test'
        const email = 'visitor@example.com'
        const phone = '+355 69 000 0000'
        const subjectField = 'Test subject (email templates)'
        const message =
          'This is sample body text for the contact form admin notification preview. It is not a real customer message.'
        const html = `
    <div style="font-family: -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; color:#222; max-width:640px;">
      <h2 style="font-family:Georgia,serif; font-weight:400; margin:0 0 8px 0;">${escapeHtml(em['html.title'] ?? '')}</h2>
      <p style="color:#666; margin:0 0 18px 0;">${escapeHtml(
        fillEmailTemplate(em['html.intro'] ?? '', { siteName: SITE_NAME })
      )}</p>
      <table style="border-collapse:collapse; width:100%; font-size:14px;">
        <tbody>
          <tr><td style="padding:8px 0; color:#666; width:120px;">${escapeHtml(em['html.lbl_name'] ?? '')}</td><td style="padding:8px 0;"><strong>${escapeHtml(name)}</strong></td></tr>
          <tr><td style="padding:8px 0; color:#666;">${escapeHtml(em['html.lbl_email'] ?? '')}</td><td style="padding:8px 0;"><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td></tr>
          <tr><td style="padding:8px 0; color:#666;">${escapeHtml(em['html.lbl_phone'] ?? '')}</td><td style="padding:8px 0;">${escapeHtml(phone)}</td></tr>
          <tr><td style="padding:8px 0; color:#666;">${escapeHtml(em['html.lbl_subject'] ?? '')}</td><td style="padding:8px 0;">${escapeHtml(subjectField)}</td></tr>
        </tbody>
      </table>
      <h3 style="font-family:Georgia,serif; font-weight:400; margin:24px 0 8px 0;">${escapeHtml(em['html.message_heading'] ?? '')}</h3>
      <div style="background:#f6f4ef; border:1px solid #e7e4dd; padding:16px 18px; line-height:1.7; white-space:pre-wrap;">${escapeHtml(message)}</div>
    </div>
  `
        const text = [
          fillEmailTemplate(em['text.header'] ?? '', { siteName: SITE_NAME }),
          '',
          `${em['html.lbl_name'] ?? 'Name'}: ${name}`,
          `${em['html.lbl_email'] ?? 'Email'}: ${email}`,
          `${em['html.lbl_phone'] ?? 'Phone'}: ${phone}`,
          `${em['html.lbl_subject'] ?? 'Subject'}: ${subjectField}`,
          '',
          message,
        ].join('\n')
        await transporter.sendMail({
          from: cfg.from,
          to,
          replyTo: email,
          subject: `${TEST_SUBJECT_PREFIX}${fillEmailTemplate(em['subject'] ?? '', { subject: subjectField })}`,
          text,
          html: html.trim(),
        })
        return { ok: true, sentTo: to }
      }
      default: {
        const _exhaustive: never = emailType
        return { ok: false, error: `Unsupported template: ${String(_exhaustive)}` }
      }
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Could not send email'
    console.error('[mail] sendEmailTemplateTest:', emailType, e)
    return { ok: false, error: msg }
  }
}
