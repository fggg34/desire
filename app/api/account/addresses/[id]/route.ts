import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'

type Ctx = { params: Promise<{ id: string }> }

type AddressInput = {
  fullName?: unknown
  phone?: unknown
  street?: unknown
  city?: unknown
  state?: unknown
  postcode?: unknown
  country?: unknown
  isDefault?: unknown
}

function parseAddress(body: AddressInput) {
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : ''
  const street = typeof body.street === 'string' ? body.street.trim() : ''
  const city = typeof body.city === 'string' ? body.city.trim() : ''
  const state = typeof body.state === 'string' ? body.state.trim() : ''
  const postcode = typeof body.postcode === 'string' ? body.postcode.trim() : ''
  const country = typeof body.country === 'string' ? body.country.trim() : ''
  const phone =
    typeof body.phone === 'string' ? (body.phone.trim() || null) : null
  const isDefault = Boolean(body.isDefault)

  if (!fullName || !street || !city || !state || !postcode || !country) {
    return null
  }
  return { fullName, phone, street, city, state, postcode, country, isDefault }
}

export async function GET(_req: Request, ctx: Ctx) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return jsonError('Unauthorized', 401)
  const { id } = await ctx.params
  const address = await prisma.address.findFirst({
    where: { id, userId: session.user.id },
  })
  if (!address) return jsonError('Not found', 404)
  return NextResponse.json({ address })
}

export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return jsonError('Unauthorized', 401)
  const { id } = await ctx.params

  const existing = await prisma.address.findFirst({
    where: { id, userId: session.user.id },
  })
  if (!existing) return jsonError('Not found', 404)

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')
  const parsed = parseAddress(body as AddressInput)
  if (!parsed) return jsonError('All address fields are required')

  const userId = session.user.id
  const address = await prisma.$transaction(async (tx) => {
    if (parsed.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, NOT: { id } },
        data: { isDefault: false },
      })
    }
    return tx.address.update({
      where: { id },
      data: parsed,
    })
  })

  return NextResponse.json({ address })
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return jsonError('Unauthorized', 401)
  const { id } = await ctx.params
  const existing = await prisma.address.findFirst({
    where: { id, userId: session.user.id },
  })
  if (!existing) return jsonError('Not found', 404)

  await prisma.$transaction(async (tx) => {
    await tx.address.delete({ where: { id } })
    if (existing.isDefault) {
      const next = await tx.address.findFirst({
        where: { userId: session.user!.id },
        orderBy: { updatedAt: 'desc' },
      })
      if (next) {
        await tx.address.update({
          where: { id: next.id },
          data: { isDefault: true },
        })
      }
    }
  })

  return NextResponse.json({ ok: true })
}
