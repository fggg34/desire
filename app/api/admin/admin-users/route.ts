import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'
import { hashPassword } from '@/lib/auth'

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

function validatePassword(value: unknown): string | null {
  if (typeof value !== 'string' || value.length < 8) return null
  return value
}

export async function GET() {
  const rows = await prisma.adminUser.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, email: true, createdAt: true, updatedAt: true },
  })
  return NextResponse.json(rows.map(serializeAdminUser))
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const email = normalizeEmail((body as { email?: unknown }).email)
  if (!email) return jsonError('A valid email is required')

  const password = validatePassword((body as { password?: unknown }).password)
  if (!password) return jsonError('Password must be at least 8 characters')

  try {
    const passwordHash = await hashPassword(password)
    const user = await prisma.adminUser.create({
      data: { email, passwordHash },
      select: { id: true, email: true, createdAt: true, updatedAt: true },
    })
    return NextResponse.json(serializeAdminUser(user), { status: 201 })
  } catch (e: unknown) {
    const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : ''
    if (code === 'P2002') return jsonError('An admin with this email already exists', 409)
    console.error('[admin-users] POST', e)
    return jsonError('Could not create admin user', 500)
  }
}
