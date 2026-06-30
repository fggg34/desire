import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { hashPassword } from '@/lib/auth'
import { getAdminUserIdFromCookie } from '@/lib/admin-cookie-session'

type Ctx = { params: Promise<{ id: string }> }

function serializeAdminUser(row: {
  id: string
  email: string
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: row.id,
    email: row.email,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return email
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  if (!id?.trim()) return jsonError('Invalid id', 400)

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const existing = await prisma.adminUser.findUnique({ where: { id } })
  if (!existing) return jsonError('Admin user not found', 404)

  const email =
    (body as { email?: unknown }).email !== undefined
      ? normalizeEmail((body as { email?: unknown }).email)
      : existing.email
  if (!email) return jsonError('A valid email is required', 400)

  const rawPassword = (body as { password?: unknown }).password
  let passwordHash: string | undefined
  if (rawPassword !== undefined && rawPassword !== null && String(rawPassword).trim() !== '') {
    if (typeof rawPassword !== 'string' || rawPassword.length < 8) {
      return jsonError('Password must be at least 8 characters', 400)
    }
    passwordHash = await hashPassword(rawPassword)
  }

  try {
    const user = await prisma.adminUser.update({
      where: { id },
      data: {
        email,
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: { id: true, email: true, createdAt: true, updatedAt: true },
    })
    return NextResponse.json(serializeAdminUser(user))
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
    if (code === 'P2002') return jsonError('An admin with this email already exists', 409)
    console.error('[admin-users] PATCH', e)
    return jsonError('Could not update admin user', 500)
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params
  if (!id?.trim()) return jsonError('Invalid id', 400)

  const currentAdminId = await getAdminUserIdFromCookie()
  if (currentAdminId === id) {
    return jsonError('You cannot delete your own admin account while signed in', 400)
  }

  const count = await prisma.adminUser.count()
  if (count <= 1) {
    return jsonError('At least one admin user must remain', 400)
  }

  try {
    await prisma.adminUser.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
    if (code === 'P2025') return jsonError('Admin user not found', 404)
    console.error('[admin-users] DELETE', e)
    return jsonError('Could not delete admin user', 500)
  }
}
