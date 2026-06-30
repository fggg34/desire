import { prisma } from '@/lib/prisma'
import type { Address, Customer } from '@/lib/admin/types'
import { isInternalReviewUserEmail } from '@/lib/review-author'

function fieldsFromShipping(json: unknown): {
  email: string
  fullName: string
  phone: string
  street: string
  city: string
  state: string
  postcode: string
  country: string
} {
  const o = json && typeof json === 'object' ? (json as Record<string, unknown>) : {}
  return {
    email: typeof o.email === 'string' ? o.email : '',
    fullName: typeof o.fullName === 'string' ? o.fullName : '',
    phone: typeof o.phone === 'string' ? o.phone : '',
    street: typeof o.street === 'string' ? o.street : '',
    city: typeof o.city === 'string' ? o.city : '',
    state: typeof o.state === 'string' ? o.state : '',
    postcode: typeof o.postcode === 'string' ? o.postcode : '',
    country: typeof o.country === 'string' ? o.country : '',
  }
}

function toAddress(json: unknown): Address {
  const f = fieldsFromShipping(json)
  return {
    street: f.street,
    city: f.city,
    state: f.state,
    postcode: f.postcode,
    country: f.country,
  }
}

type OrderRow = {
  total: number
  createdAt: Date
  shippingAddress: unknown
}

type Agg = {
  kind: 'user' | 'guest'
  userId: string | null
  email: string
  name: string
  phone: string
  userCreatedAt?: Date
  orders: OrderRow[]
}

/**
 * Builds customer rows from registered Users (including those with zero orders)
 * and guest checkouts (orders with no userId), grouped by email. Guest orders whose
 * email matches a User are merged into that user's totals.
 */
export async function getAdminCustomers(): Promise<Customer[]> {
  const users = (await prisma.user.findMany({ orderBy: { createdAt: 'desc' } })).filter(
    (u) => !isInternalReviewUserEmail(u.email),
  )
  const usersByEmail = new Map(users.map((u) => [u.email.toLowerCase(), u]))
  const userById = new Map(users.map((u) => [u.id, u]))

  const orders = await prisma.order.findMany({
    select: {
      userId: true,
      total: true,
      createdAt: true,
      shippingAddress: true,
    },
    orderBy: { createdAt: 'asc' },
  })

  const aggs = new Map<string, Agg>()

  function ensureUserAgg(user: (typeof users)[0]): Agg {
    const k = `user:${user.id}`
    let a = aggs.get(k)
    if (!a) {
      a = {
        kind: 'user',
        userId: user.id,
        email: user.email,
        name: user.name?.trim() || 'Customer',
        phone: user.phone ?? '',
        userCreatedAt: user.createdAt,
        orders: [],
      }
      aggs.set(k, a)
    }
    return a
  }

  for (const u of users) {
    ensureUserAgg(u)
  }

  for (const o of orders) {
    if (o.userId) {
      const user = userById.get(o.userId)
      if (!user) continue
      const agg = ensureUserAgg(user)
      agg.orders.push({
        total: o.total,
        createdAt: o.createdAt,
        shippingAddress: o.shippingAddress,
      })
    } else {
      const f = fieldsFromShipping(o.shippingAddress)
      const emailNorm = f.email.trim().toLowerCase()
      if (!emailNorm) continue
      const registered = usersByEmail.get(emailNorm)
      if (registered) {
        const agg = ensureUserAgg(registered)
        agg.orders.push({
          total: o.total,
          createdAt: o.createdAt,
          shippingAddress: o.shippingAddress,
        })
      } else {
        const k = `guest:${emailNorm}`
        let agg = aggs.get(k)
        if (!agg) {
          agg = {
            kind: 'guest',
            userId: null,
            email: f.email.trim(),
            name: f.fullName.trim() || 'Guest',
            phone: f.phone,
            orders: [],
          }
          aggs.set(k, agg)
        }
        agg.orders.push({
          total: o.total,
          createdAt: o.createdAt,
          shippingAddress: o.shippingAddress,
        })
      }
    }
  }

  const customers: Customer[] = []

  for (const agg of aggs.values()) {
    if (agg.kind === 'guest' && agg.orders.length === 0) continue

    const sorted = [...agg.orders].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    const totalSpent = agg.orders.reduce((s, x) => s + x.total, 0)
    const totalOrders = agg.orders.length
    const lastOrderAt = sorted[0]?.createdAt
    let firstOrderAt: Date | undefined
    for (const row of agg.orders) {
      if (!firstOrderAt || row.createdAt < firstOrderAt) firstOrderAt = row.createdAt
    }

    const latestShip = sorted[0]?.shippingAddress
    const latestFields = fieldsFromShipping(latestShip)
    const address: Address = latestShip
      ? toAddress(latestShip)
      : { street: '', city: '', state: '', postcode: '', country: '' }

    const phone =
      (latestFields.phone || '').trim() || (agg.kind === 'user' ? agg.phone : agg.phone) || ''

    if (agg.kind === 'user') {
      const displayName =
        (latestFields.fullName || '').trim() || agg.name || 'Customer'
      customers.push({
        id: agg.userId!,
        name: displayName,
        email: agg.email,
        phone,
        address,
        totalOrders,
        totalSpent,
        registeredAt: agg.userCreatedAt!,
        lastOrderAt,
        isGuest: false,
      })
    } else {
      const displayName = (latestFields.fullName || '').trim() || agg.name || 'Guest'
      customers.push({
        id: `guest:${agg.email.toLowerCase()}`,
        name: displayName,
        email: agg.email,
        phone,
        address,
        totalOrders,
        totalSpent,
        registeredAt: firstOrderAt ?? new Date(0),
        lastOrderAt,
        isGuest: true,
      })
    }
  }

  return customers.sort((a, b) => b.registeredAt.getTime() - a.registeredAt.getTime())
}
