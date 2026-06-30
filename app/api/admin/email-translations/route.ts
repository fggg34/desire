import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import {
  getEmailCatalogDefault,
  isValidEmailCatalogKey,
  isValidEmailType,
  type EmailTypeId,
} from '@/lib/i18n/email-string-catalog'
import type { AppLocale } from '@/lib/i18n/string-catalog'
import { SUPPORTED_LOCALES } from '@/lib/i18n/string-catalog'

type PutBody = { entries?: unknown }

export async function GET() {
  const rows = await prisma.emailTranslation
    .findMany({
      orderBy: [{ emailType: 'asc' }, { key: 'asc' }, { locale: 'asc' }],
    })
    .catch(() => [] as { id: string; emailType: string; key: string; locale: string; value: string }[])
  return NextResponse.json({ rows })
}

export async function PUT(req: Request) {
  const body = (await req.json().catch(() => null)) as PutBody
  if (!body || !Array.isArray(body.entries)) {
    return jsonError('Expected { entries: { emailType, key, locale, value }[] }')
  }

  const toUpsert: { emailType: string; key: string; locale: string; value: string }[] = []
  const toDelete: { emailType: string; key: string; locale: string }[] = []

  for (const item of body.entries) {
    if (!item || typeof item !== 'object') return jsonError('Invalid entry')
    const r = item as Record<string, unknown>
    const emailType = typeof r.emailType === 'string' ? r.emailType.trim() : ''
    const key = typeof r.key === 'string' ? r.key.trim() : ''
    const locale = typeof r.locale === 'string' ? r.locale.trim() : ''
    if (!isValidEmailType(emailType)) {
      return jsonError(`Unknown email type: ${emailType}`)
    }
    if (!isValidEmailCatalogKey(emailType as EmailTypeId, key)) {
      return jsonError(`Unknown key for ${emailType}: ${key}`)
    }
    if (!SUPPORTED_LOCALES.includes(locale as AppLocale)) {
      return jsonError(`Unsupported locale: ${locale}`)
    }
    const valRaw = r.value
    const value = typeof valRaw === 'string' ? valRaw.trim() : valRaw == null ? '' : String(valRaw)
    const def = getEmailCatalogDefault(emailType as EmailTypeId, key, locale as AppLocale)
    if (!value || value === def) {
      toDelete.push({ emailType, key, locale })
      continue
    }
    toUpsert.push({ emailType, key, locale, value })
  }

  try {
    await prisma.$transaction(async (tx) => {
      for (const d of toDelete) {
        await tx.emailTranslation.deleteMany({
          where: { emailType: d.emailType, key: d.key, locale: d.locale },
        })
      }
      for (const u of toUpsert) {
        await tx.emailTranslation.upsert({
          where: {
            emailType_key_locale: {
              emailType: u.emailType,
              key: u.key,
              locale: u.locale,
            },
          },
          create: {
            emailType: u.emailType,
            key: u.key,
            locale: u.locale,
            value: u.value,
          },
          update: { value: u.value, updatedAt: new Date() },
        })
      }
    })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2021') {
      return jsonError('EmailTranslation table is missing. Run: npx prisma migrate deploy', 503)
    }
    console.error(e)
    return jsonError('Save failed', 500)
  }

  return NextResponse.json({ ok: true })
}
