import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/auth'
import { jsonError } from '@/lib/api-helpers'
import { sendCustomerWelcomeEmail } from '@/lib/auth-emails'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const name = typeof body.name === 'string' ? body.name.trim() : ''

  if (!email || !password || password.length < 8) {
    return jsonError('Valid email and password (min 8 characters) are required', 400)
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return jsonError('An account with this email already exists', 409)
  }

  const marketingOptIn = Boolean(body.marketingOptIn)

  const passwordHash = await hashPassword(password)
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: name || null,
      marketingOptIn,
    },
  })

  void sendCustomerWelcomeEmail({
    to: email,
    name: user.name,
    createdAt: user.createdAt,
  })

  return NextResponse.json({ ok: true })
}
