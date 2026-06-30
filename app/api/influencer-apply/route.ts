import { NextResponse } from 'next/server'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import nodemailer from 'nodemailer'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { getSmtpConfig } from '@/lib/mail'
import {
  extractInstagramHandle,
  labelForCategory,
  labelForContentType,
} from '@/lib/influencer-application'
import { getUploadsDir } from '@/lib/upload-storage'
import { absoluteStorefrontPath } from '@/lib/seo/site-url'

export const dynamic = 'force-dynamic'

const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL?.trim() || 'info@dimocenter.al'

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function getStrings(form: FormData, key: string): string[] {
  return form
    .getAll(key)
    .map((v) => String(v).trim())
    .filter(Boolean)
}

function getOptionalString(form: FormData, key: string): string | null {
  const v = String(form.get(key) ?? '').trim()
  return v || null
}

function getRequiredString(form: FormData, key: string): string {
  return String(form.get(key) ?? '').trim()
}

function parseOptionalInt(form: FormData, key: string): number | null {
  const raw = getOptionalString(form, key)
  if (raw == null) return null
  const n = Number.parseInt(raw, 10)
  return Number.isFinite(n) ? n : null
}

function parseOptionalPct(form: FormData, key: string): number | null {
  const n = parseOptionalInt(form, key)
  if (n == null) return null
  if (n < 0 || n > 100) return null
  return n
}

async function saveScreenshots(files: File[]): Promise<string[]> {
  const influencerDir = path.join(getUploadsDir(), 'influencer')
  await mkdir(influencerDir, { recursive: true })
  const paths: string[] = []

  for (const file of files) {
    if (!(file instanceof File) || file.size <= 0) continue
    if (!file.type.startsWith('image/')) continue

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'screenshot.jpg'
    const filename = `${Date.now()}-${safeName}`
    await writeFile(path.join(influencerDir, filename), buffer)
    paths.push(`/uploads/influencer/${filename}`)
  }

  return paths
}

function buildNotifyEmailHtml(data: {
  fullName: string
  email: string
  phone: string
  city: string | null
  age: number | null
  instagramUrl: string
  instagramFollowers: number | null
  tiktokUrl: string
  tiktokFollowers: number | null
  contentCategories: string[]
  perfume1: string | null
  perfume2: string | null
  perfume3: string | null
  pastBrands: string | null
  contentTypes: string[]
  prBoxWilling: string | null
  adminUrl: string
}): string {
  const perfumes = [data.perfume1, data.perfume2, data.perfume3].filter(Boolean).join(', ') || '—'
  const categories =
    data.contentCategories.map((c) => labelForCategory(c)).join(', ') || '—'
  const contentTypes =
    data.contentTypes.map((t) => labelForContentType(t)).join(', ') || '—'
  const prBox =
    data.prBoxWilling === 'yes' ? 'Po' : data.prBoxWilling === 'no' ? 'Jo' : '—'

  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#222;max-width:640px;line-height:1.5;">
      <h2 style="font-family:Georgia,serif;font-weight:400;margin:0 0 12px 0;">Aplikim i ri PR Box</h2>
      <table style="border-collapse:collapse;width:100%;font-size:14px;">
        <tbody>
          <tr><td style="padding:6px 0;color:#666;width:140px;">Emri</td><td style="padding:6px 0;"><strong>${escapeHtml(data.fullName)}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#666;">Email</td><td style="padding:6px 0;"><a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a></td></tr>
          <tr><td style="padding:6px 0;color:#666;">Telefon</td><td style="padding:6px 0;">${escapeHtml(data.phone)}</td></tr>
          <tr><td style="padding:6px 0;color:#666;">Qyteti</td><td style="padding:6px 0;">${escapeHtml(data.city ?? '—')}</td></tr>
          <tr><td style="padding:6px 0;color:#666;">Mosha</td><td style="padding:6px 0;">${data.age ?? '—'}</td></tr>
          <tr><td style="padding:6px 0;color:#666;">Instagram</td><td style="padding:6px 0;">${escapeHtml(data.instagramUrl)} (${data.instagramFollowers ?? '—'} ndjekës)</td></tr>
          <tr><td style="padding:6px 0;color:#666;">TikTok</td><td style="padding:6px 0;">${escapeHtml(data.tiktokUrl)} (${data.tiktokFollowers ?? '—'} ndjekës)</td></tr>
          <tr><td style="padding:6px 0;color:#666;">Kategori</td><td style="padding:6px 0;">${escapeHtml(categories)}</td></tr>
          <tr><td style="padding:6px 0;color:#666;">Parfume</td><td style="padding:6px 0;">${escapeHtml(perfumes)}</td></tr>
          <tr><td style="padding:6px 0;color:#666;">Bashkëpunime</td><td style="padding:6px 0;white-space:pre-wrap;">${escapeHtml(data.pastBrands ?? '—')}</td></tr>
          <tr><td style="padding:6px 0;color:#666;">Lloji përmbajtjeje</td><td style="padding:6px 0;">${escapeHtml(contentTypes)}</td></tr>
          <tr><td style="padding:6px 0;color:#666;">PR Box</td><td style="padding:6px 0;">${escapeHtml(prBox)}</td></tr>
        </tbody>
      </table>
      <p style="margin:20px 0 0 0;font-size:13px;color:#666;">Shikoni aplikimin e plotë në panelin e adminit: <a href="${escapeHtml(data.adminUrl)}">${escapeHtml(data.adminUrl)}</a></p>
    </div>
  `.trim()
}

async function sendNotifyEmail(data: {
  fullName: string
  email: string
  phone: string
  city: string | null
  age: number | null
  instagramUrl: string
  instagramFollowers: number | null
  tiktokUrl: string
  tiktokFollowers: number | null
  contentCategories: string[]
  perfume1: string | null
  perfume2: string | null
  perfume3: string | null
  pastBrands: string | null
  contentTypes: string[]
  prBoxWilling: string | null
}): Promise<{ delivered: boolean }> {
  const cfg = getSmtpConfig()
  if (!cfg.enabled) {
    console.warn('[influencer-apply] SMTP not configured — logging application instead of sending email.', {
      fullName: data.fullName,
      email: data.email,
      instagram: data.instagramUrl,
    })
    return { delivered: false }
  }

  const handle = extractInstagramHandle(data.instagramUrl)
  const adminUrl = absoluteStorefrontPath('/admin/influencer-applications')
  const subject = `[PR Box] Aplikim i ri nga ${data.fullName} - ${handle}`
  const html = buildNotifyEmailHtml({ ...data, adminUrl })

  const text = [
    `Aplikim i ri PR Box nga ${data.fullName}`,
    `Email: ${data.email}`,
    `Telefon: ${data.phone}`,
    `Instagram: ${data.instagramUrl}`,
    `Admin: ${adminUrl}`,
  ].join('\n')

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })

  await transporter.sendMail({
    from: cfg.from,
    to: NOTIFY_EMAIL,
    replyTo: data.email,
    subject,
    text,
    html,
  })

  return { delivered: true }
}

export async function POST(req: Request) {
  try {
    const form = await req.formData()

    const fullName = getRequiredString(form, 'fullName')
    const email = getRequiredString(form, 'email')
    const phone = getRequiredString(form, 'phone')
    const instagramUrl = getRequiredString(form, 'instagramUrl')
    const tiktokUrl = getRequiredString(form, 'tiktokUrl')

    if (fullName.length < 2) return jsonError('Ju lutemi shkruani emrin dhe mbiemrin.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError('Ju lutemi shkruani një email të vlefshëm.')
    if (!phone) return jsonError('Ju lutemi shkruani numrin e telefonit.')
    if (!instagramUrl) return jsonError('Ju lutemi shkruani profilin Instagram.')
    if (!tiktokUrl) return jsonError('Ju lutemi shkruani profilin TikTok.')

    const screenshotFiles = form
      .getAll('screenshots')
      .filter((f): f is File => f instanceof File && f.size > 0)

    const screenshotPaths = await saveScreenshots(screenshotFiles)

    const payload = {
      fullName,
      email,
      phone,
      city: getOptionalString(form, 'city'),
      age: parseOptionalInt(form, 'age'),
      profession: getOptionalString(form, 'profession'),
      instagramUrl,
      tiktokUrl,
      youtubeUrl: getOptionalString(form, 'youtubeUrl'),
      websiteUrl: getOptionalString(form, 'websiteUrl'),
      instagramFollowers: parseOptionalInt(form, 'instagramFollowers'),
      instagramReelsViews: parseOptionalInt(form, 'instagramReelsViews'),
      instagramStoryViews: parseOptionalInt(form, 'instagramStoryViews'),
      instagramAvgLikes: parseOptionalInt(form, 'instagramAvgLikes'),
      instagramAvgComments: parseOptionalInt(form, 'instagramAvgComments'),
      tiktokFollowers: parseOptionalInt(form, 'tiktokFollowers'),
      tiktokAvgViews: parseOptionalInt(form, 'tiktokAvgViews'),
      tiktokEngagement: getOptionalString(form, 'tiktokEngagement'),
      screenshotPaths,
      audienceFemalePct: parseOptionalPct(form, 'audienceFemalePct'),
      audienceMalePct: parseOptionalPct(form, 'audienceMalePct'),
      audienceAgeGroups: getStrings(form, 'audienceAgeGroups'),
      audienceTopCountries: getOptionalString(form, 'audienceTopCountries'),
      contentCategories: getStrings(form, 'contentCategories'),
      pastBrands: getOptionalString(form, 'pastBrands'),
      collabLink1: getOptionalString(form, 'collabLink1'),
      collabLink2: getOptionalString(form, 'collabLink2'),
      collabLink3: getOptionalString(form, 'collabLink3'),
      perfume1: getOptionalString(form, 'perfume1'),
      perfume2: getOptionalString(form, 'perfume2'),
      perfume3: getOptionalString(form, 'perfume3'),
      prBoxWilling: getOptionalString(form, 'prBoxWilling'),
      contentTypes: getStrings(form, 'contentTypes'),
    }

    let record
    try {
      record = await prisma.influencerApplication.create({
        data: {
          ...payload,
          screenshotPaths: payload.screenshotPaths,
          audienceAgeGroups: payload.audienceAgeGroups,
          contentCategories: payload.contentCategories,
          contentTypes: payload.contentTypes,
        },
      })
    } catch (e) {
      console.error('[influencer-apply] DB save failed', e)
      return jsonError('Aplikimi nuk u ruajt. Ju lutemi provoni përsëri.', 500)
    }

    let emailDelivered = false
    let emailWarning: string | undefined
    try {
      const result = await sendNotifyEmail(payload)
      emailDelivered = result.delivered
    } catch (e) {
      console.error('[influencer-apply] Email send failed after DB save', e)
      emailWarning = 'Aplikimi u ruajt, por njoftimi me email dështoi.'
    }

    return NextResponse.json({
      ok: true,
      id: record.id,
      emailDelivered,
      emailWarning,
      fullName: record.fullName,
      instagramHandle: extractInstagramHandle(record.instagramUrl),
    })
  } catch (e) {
    console.error('[influencer-apply] Unexpected error', e)
    return jsonError('Ndodhi një gabim. Ju lutemi provoni përsëri.', 500)
  }
}
