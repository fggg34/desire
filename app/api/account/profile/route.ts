import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return jsonError('Unauthorized', 401)
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      gender: true,
      birthday: true,
      marketingOptIn: true,
    },
  })
  if (!user) return jsonError('Not found', 404)
  return NextResponse.json({ user })
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return jsonError('Unauthorized', 401)

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')

  const data: {
    name?: string | null
    phone?: string | null
    gender?: string | null
    birthday?: Date | null
    marketingOptIn?: boolean
  } = {}

  if ('name' in body) {
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    data.name = name || null
  }
  if ('phone' in body) {
    const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
    data.phone = phone || null
  }
  if ('gender' in body) {
    const gender = typeof body.gender === 'string' ? body.gender.trim() : ''
    data.gender = gender || null
  }
  if ('birthday' in body) {
    const raw = typeof body.birthday === 'string' ? body.birthday.trim() : ''
    if (!raw) {
      data.birthday = null
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const parsed = new Date(`${raw}T00:00:00.000Z`)
      if (Number.isNaN(parsed.getTime())) return jsonError('Invalid birthday')
      data.birthday = parsed
    } else {
      return jsonError('Invalid birthday')
    }
  }
  if ('marketingOptIn' in body) {
    data.marketingOptIn = Boolean(body.marketingOptIn)
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      gender: true,
      birthday: true,
      marketingOptIn: true,
    },
  })
  return NextResponse.json({ user })
}
