import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { jsonError } from '@/lib/api-helpers'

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

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return jsonError('Unauthorized', 401)
  const addresses = await prisma.address.findMany({
    where: { userId: session.user.id },
    orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
  })
  return NextResponse.json({ addresses })
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return jsonError('Unauthorized', 401)
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return jsonError('Invalid body')
  const parsed = parseAddress(body as AddressInput)
  if (!parsed) return jsonError('All address fields are required')

  const userId = session.user.id
  const address = await prisma.$transaction(async (tx) => {
    const existingCount = await tx.address.count({ where: { userId } })
    const shouldBeDefault = parsed.isDefault || existingCount === 0
    if (shouldBeDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      })
    }
    return tx.address.create({
      data: {
        userId,
        ...parsed,
        isDefault: shouldBeDefault,
      },
    })
  })

  return NextResponse.json({ address })
}
