import nodemailer from 'nodemailer'
import {
  buildCustomerRegisteredEmailHtml,
  buildCustomerRegisteredEmailText,
} from '@/emails/customer-registered'
import {
  buildCustomerResetPasswordEmailHtml,
  buildCustomerResetPasswordEmailText,
} from '@/emails/customer-reset-password'
import { getSmtpConfig } from '@/lib/mail'
import { absoluteUrl, loadTransactionalEmailBranding } from '@/lib/order-email-transactional'

export function formatAuthEmailDateTimeSq(d: Date): string {
  return d.toLocaleString('sq-AL', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function clientIpFromRequest(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const realIp = req.headers.get('x-real-ip')?.trim()
  return forwarded || realIp || '—'
}

function welcomeFirstName(name: string | null | undefined, email: string): string {
  const fromName = name?.trim().split(/\s+/).filter(Boolean)[0]?.trim()
  if (fromName) return fromName
  const local = email.split('@')[0]?.trim()
  return local || 'Mik'
}

/**
 * Post-registration welcome (Albanian template, order-confirmation shell).
 * No-ops when SMTP or public site URL is missing.
 */
export async function sendCustomerWelcomeEmail(opts: {
  to: string
  name: string | null
  createdAt: Date
}): Promise<void> {
  const cfg = getSmtpConfig()
  if (!cfg.enabled) {
    console.warn('[auth-emails] Welcome email skipped: SMTP not configured.')
    return
  }
  const branding = await loadTransactionalEmailBranding()
  const siteUrl = branding.siteUrl.trim()
  if (!siteUrl) {
    console.warn(
      '[auth-emails] Welcome email skipped: set NEXT_PUBLIC_SITE_URL or SITE_URL so links resolve.'
    )
    return
  }
  const storeName = branding.storeName
  const firstName = welcomeFirstName(opts.name, opts.to)
  const accountUrl = absoluteUrl(siteUrl, '/account')
  const registrationDate = formatAuthEmailDateTimeSq(opts.createdAt)
  const subject = `Mirë se vini në ${storeName}, ${firstName}!`

  const { html, attachments } = await buildCustomerRegisteredEmailHtml(branding, storeName, {
    firstName,
    customerEmail: opts.to,
    registrationDate,
    accountUrl,
  })

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })

  try {
    await transporter.sendMail({
      from: cfg.from,
      to: opts.to,
      subject,
      text: buildCustomerRegisteredEmailText({
        firstName,
        customerEmail: opts.to,
        registrationDate,
        accountUrl,
      }),
      html,
      attachments,
    })
  } catch (e) {
    console.error('[auth-emails] Welcome email failed:', e)
  }
}

/**
 * Password reset link (Albanian template). Call only when the user exists.
 */
export async function sendCustomerPasswordResetEmail(
  req: Request,
  opts: { to: string; resetUrl: string }
): Promise<void> {
  const cfg = getSmtpConfig()
  if (!cfg.enabled) {
    console.warn('[auth-emails] Reset email skipped: SMTP not configured.')
    return
  }
  const branding = await loadTransactionalEmailBranding()
  const storeName = branding.storeName
  const subject = `Rivendosni fjalëkalimin tuaj — ${storeName}`
  const requestIp = clientIpFromRequest(req)
  const requestDate = formatAuthEmailDateTimeSq(new Date())

  const { html, attachments } = await buildCustomerResetPasswordEmailHtml(branding, storeName, {
    customerEmail: opts.to,
    resetUrl: opts.resetUrl,
    requestIp,
    requestDate,
  })

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })

  try {
    await transporter.sendMail({
      from: cfg.from,
      to: opts.to,
      subject,
      text: buildCustomerResetPasswordEmailText(storeName, {
        customerEmail: opts.to,
        resetUrl: opts.resetUrl,
        requestIp,
        requestDate,
      }),
      html,
      attachments,
    })
  } catch (e) {
    console.error('[auth-emails] Password reset email failed:', e)
  }
}
