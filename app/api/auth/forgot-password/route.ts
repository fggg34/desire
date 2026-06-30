import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { sendCustomerPasswordResetEmail } from '@/lib/auth-emails'
import { publicSiteBaseUrl } from '@/lib/order-email-transactional'

const TOKEN_TTL_MINUTES = 30

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!email) return jsonError('Email is required')

  const user = await prisma.user.findUnique({ where: { email } })
  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = hashToken(rawToken)
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MINUTES * 60 * 1000)

    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    })

    const originRaw = req.headers.get('origin')?.trim() || publicSiteBaseUrl().replace(/\/+$/, '')
    const resetUrl = `${originRaw}/reset-password?token=${rawToken}`

    await sendCustomerPasswordResetEmail(req, { to: email, resetUrl })
  }

  // Always succeed to avoid leaking whether an email is registered.
  return NextResponse.json({ ok: true })
}
