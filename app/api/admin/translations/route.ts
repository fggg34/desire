import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import {
  getCatalogDefaultString,
  type AppLocale,
  SUPPORTED_LOCALES,
  STRING_CATALOG,
} from '@/lib/i18n/string-catalog'
import { revalidateAfterTranslationSave } from '@/lib/i18n/dictionary'

type PutBody = { entries?: unknown }

export async function GET() {
  const rows = await prisma.storefrontTranslation.findMany({
    orderBy: [{ key: 'asc' }, { locale: 'asc' }],
  })
  return NextResponse.json({
    catalog: STRING_CATALOG,
    locales: SUPPORTED_LOCALES,
    rows,
  })
}

export async function PUT(req: Request) {
  const body = (await req.json().catch(() => null)) as PutBody
  if (!body || !Array.isArray(body.entries)) {
    return jsonError('Expected { entries: { key, locale, value }[] }')
  }

  const keySet = new Set(STRING_CATALOG.map((e) => e.key))
  const toUpsert: { key: string; locale: string; value: string }[] = []
  const toDelete: { key: string; locale: string }[] = []

  for (const item of body.entries) {
    if (!item || typeof item !== 'object') return jsonError('Invalid entry')
    const r = item as Record<string, unknown>
    const key = typeof r.key === 'string' ? r.key.trim() : ''
    const locale = typeof r.locale === 'string' ? r.locale.trim() : ''
    if (!keySet.has(key)) {
      return jsonError(`Unknown key: ${key}`)
    }
    if (!SUPPORTED_LOCALES.includes(locale as AppLocale)) {
      return jsonError(`Unsupported locale: ${locale}`)
    }
    const valRaw = r.value
    const value = typeof valRaw === 'string' ? valRaw.trim() : valRaw == null ? '' : String(valRaw)
    // Explicit empty = hide text for this locale (persist empty string; do not delete the row).
    if (!value) {
      toUpsert.push({ key, locale, value: '' })
      continue
    }
    const defDefault = getCatalogDefaultString(key, locale as AppLocale)
    if (value === defDefault) {
      toDelete.push({ key, locale })
      continue
    }
    toUpsert.push({ key, locale, value })
  }

  try {
    await prisma.$transaction(async (tx) => {
      for (const d of toDelete) {
        await tx.storefrontTranslation.deleteMany({
          where: { key: d.key, locale: d.locale },
        })
      }
      for (const u of toUpsert) {
        await tx.storefrontTranslation.upsert({
          where: {
            key_locale: { key: u.key, locale: u.locale },
          },
          create: { key: u.key, locale: u.locale, value: u.value },
          update: { value: u.value, updatedAt: new Date() },
        })
      }
    })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2021') {
      return jsonError('Translations table is missing. Run: npx prisma migrate deploy', 503)
    }
    console.error(e)
    return jsonError('Save failed', 500)
  }

  revalidateAfterTranslationSave()
  return NextResponse.json({ ok: true })
}
