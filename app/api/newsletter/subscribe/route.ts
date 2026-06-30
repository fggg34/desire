import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { SUPPORTED_LOCALES, type AppLocale } from '@/lib/i18n/string-catalog'

function isAppLocale(s: string): s is AppLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(s)
}

/**
 * Public: save an email from the newsletter form (e.g. footer). Idempotent
 * for duplicate addresses (returns 200 with duplicate: true).
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    email?: unknown
    source?: unknown
  } | null
  if (!body || typeof body !== 'object') return jsonError('Invalid JSON', 400)

  const emailRaw = typeof body.email === 'string' ? body.email.trim() : ''
  if (!emailRaw) return jsonError('Email is required', 400)
  const email = emailRaw.toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonError('Please enter a valid email address', 400)
  }

  const sourceRaw = typeof body.source === 'string' ? body.source.trim() : ''
  const source = sourceRaw || 'footer'

  const c = (await cookies()).get('locale')?.value
  const locale: string | null = c && isAppLocale(c) ? c : null

  try {
    await prisma.newsletterSubscriber.create({
      data: {
        email,
        locale,
        source,
      },
    })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return NextResponse.json({ ok: true, duplicate: true })
    }
    throw e
  }

  return NextResponse.json({ ok: true, duplicate: false })
}
