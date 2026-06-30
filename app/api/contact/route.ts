import { NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import { z } from 'zod'
import { jsonError } from '@/lib/api-helpers'
import { getSmtpConfig, resolveOrderNotifyEmail } from '@/lib/mail'
import { SITE_NAME } from '@/lib/site'
import { fillEmailTemplate, resolveEmailStrings } from '@/lib/email-translations'

export const dynamic = 'force-dynamic'

const schema = z.object({
  name: z.string().trim().min(2, 'Please tell us your name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  subject: z.string().trim().min(2).max(120),
  message: z.string().trim().min(10, 'Please write a little more.').max(4000),
})

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? 'Invalid form'
    return jsonError(first)
  }
  const { name, email, phone, subject, message } = parsed.data

  const cfg = getSmtpConfig()
  if (!cfg.enabled) {
    console.warn(
      '[contact] SMTP not configured — logging message instead of sending.',
      { name, email, subject },
    )
    return NextResponse.json({ ok: true, delivered: false })
  }

  const to = await resolveOrderNotifyEmail()
  if (!to) {
    console.warn('[contact] No admin notify email configured.')
    return NextResponse.json({ ok: true, delivered: false })
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })

  const em = await resolveEmailStrings('contact_form_admin')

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
          ${phone ? `<tr><td style="padding:8px 0; color:#666;">${escapeHtml(em['html.lbl_phone'] ?? '')}</td><td style="padding:8px 0;">${escapeHtml(phone)}</td></tr>` : ''}
          <tr><td style="padding:8px 0; color:#666;">${escapeHtml(em['html.lbl_subject'] ?? '')}</td><td style="padding:8px 0;">${escapeHtml(subject)}</td></tr>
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
    phone ? `${em['html.lbl_phone'] ?? 'Phone'}: ${phone}` : '',
    `${em['html.lbl_subject'] ?? 'Subject'}: ${subject}`,
    '',
    message,
  ]
    .filter(Boolean)
    .join('\n')

  try {
    await transporter.sendMail({
      from: cfg.from,
      to,
      replyTo: email,
      subject: fillEmailTemplate(em['subject'] ?? '', { subject }),
      text,
      html: html.trim(),
    })
    return NextResponse.json({ ok: true, delivered: true })
  } catch (e: unknown) {
    console.error('[contact] send failed', e)
    return jsonError('Could not send your message right now. Please try again.', 500)
  }
}
