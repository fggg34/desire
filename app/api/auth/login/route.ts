import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createSessionToken, hasAdminJwtSecret, verifyPassword } from '@/lib/auth'
import { setAdminSessionCookie } from '@/lib/session-cookie'

export async function POST(req: Request) {
  if (process.env.NODE_ENV === 'production' && !hasAdminJwtSecret()) {
    return NextResponse.json(
      { error: 'Sign-in is not configured. Set ADMIN_JWT_SECRET on the server.' },
      { status: 503 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
  }
  const email =
    typeof (body as { email?: unknown }).email === 'string'
      ? (body as { email: string }).email.trim().toLowerCase()
      : ''
  const password =
    typeof (body as { password?: unknown }).password === 'string'
      ? (body as { password: string }).password
      : ''
  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
  }

  const user = await prisma.adminUser.findUnique({ where: { email } })
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
  }

  const token = await createSessionToken(user.id)
  const res = NextResponse.json({ ok: true })
  setAdminSessionCookie(res, token, 60 * 60 * 24 * 7)
  return res
}
