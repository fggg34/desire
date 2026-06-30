import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { hashPassword, verifyPassword } from '@/lib/auth'
import { jsonError } from '@/lib/api-helpers'

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return jsonError('Unauthorized', 401)

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const current = typeof body.currentPassword === 'string' ? body.currentPassword : ''
  const next = typeof body.newPassword === 'string' ? body.newPassword : ''

  if (!current || !next) return jsonError('Current and new password are required')
  if (next.length < 8) return jsonError('New password must be at least 8 characters')

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return jsonError('Not found', 404)

  const ok = await verifyPassword(current, user.passwordHash)
  if (!ok) return jsonError('Current password is incorrect', 400)

  const passwordHash = await hashPassword(next)
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  })

  return NextResponse.json({ ok: true })
}
