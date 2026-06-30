import { prisma } from '@/lib/prisma'

function emailFromShipping(json: unknown): string {
  const o = json && typeof json === 'object' ? (json as Record<string, unknown>) : {}
  return typeof o.email === 'string' ? o.email.trim().toLowerCase() : ''
}

export function parseAdminCustomerId(rawId: string):
  | { kind: 'user'; userId: string }
  | { kind: 'guest'; email: string }
  | null {
  const id = decodeURIComponent(rawId.trim())
  if (id.startsWith('guest:')) {
    const email = id.slice('guest:'.length).trim().toLowerCase()
    return email ? { kind: 'guest', email } : null
  }
  return id ? { kind: 'user', userId: id } : null
}

export async function deleteAdminCustomer(rawId: string): Promise<{ mode: 'user' | 'guest'; ordersRemoved: number }> {
  const parsed = parseAdminCustomerId(rawId)
  if (!parsed) throw new Error('Invalid customer id')

  if (parsed.kind === 'user') {
    const user = await prisma.user.findUnique({
      where: { id: parsed.userId },
      select: { id: true, _count: { select: { orders: true } } },
    })
    if (!user) throw new Error('Customer not found')
    if (user._count.orders > 0) {
      throw new Error('Cannot delete a customer with orders. Remove their orders first from Orders.')
    }
    await prisma.user.delete({ where: { id: parsed.userId } })
    return { mode: 'user', ordersRemoved: 0 }
  }

  const guestOrders = await prisma.order.findMany({
    where: { userId: null },
    select: { id: true, shippingAddress: true },
  })
  const matchingIds = guestOrders
    .filter((o) => emailFromShipping(o.shippingAddress) === parsed.email)
    .map((o) => o.id)

  if (matchingIds.length === 0) throw new Error('Customer not found')

  await prisma.$transaction(async (tx) => {
    for (const orderId of matchingIds) {
      await tx.order.delete({ where: { id: orderId } })
    }
  })

  return { mode: 'guest', ordersRemoved: matchingIds.length }
}

export type CustomerDeleteResult = {
  id: string
  ok: boolean
  error?: string
  ordersRemoved?: number
}

export async function deleteAdminCustomers(ids: string[]): Promise<CustomerDeleteResult[]> {
  const uniqueIds = [...new Set(ids.map((id) => id.trim()).filter(Boolean))]
  const results: CustomerDeleteResult[] = []

  for (const id of uniqueIds) {
    try {
      const result = await deleteAdminCustomer(id)
      results.push({ id, ok: true, ordersRemoved: result.ordersRemoved })
    } catch (e) {
      results.push({
        id,
        ok: false,
        error: e instanceof Error ? e.message : 'Could not delete customer',
      })
    }
  }

  return results
}
