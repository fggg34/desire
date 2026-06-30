import type {
  Order as PrismaOrderRow,
  OrderItem as PrismaOrderItemRow,
  User as PrismaUser,
} from '@prisma/client'
import type { Order, OrderItem, OrderStatus, Address } from '@/lib/admin/types'

type GiftRecipientSnapshot = {
  firstName: string
  lastName: string
  email?: string
  phone?: string
  message?: string
}

function jsonToAddress(json: unknown): Address {
  if (!json || typeof json !== 'object') {
    return { street: '', city: '', state: '', postcode: '', country: '' }
  }
  const o = json as Record<string, unknown>
  return {
    street: String(o.street ?? ''),
    city: String(o.city ?? ''),
    state: String(o.state ?? ''),
    postcode: String(o.postcode ?? ''),
    country: String(o.country ?? ''),
  }
}

function mapStatus(db: string): OrderStatus {
  const s = db.toLowerCase()
  const allowed: OrderStatus[] = [
    'pending',
    'paid',
    'processing',
    'on-hold',
    'completed',
    'delivered',
    'refunded',
    'cancelled',
  ]
  return (allowed.includes(s as OrderStatus) ? s : 'pending') as OrderStatus
}

function parseGiftRecipientSnapshot(raw: unknown): GiftRecipientSnapshot | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const firstName = typeof r.firstName === 'string' ? r.firstName.trim() : ''
  const lastName = typeof r.lastName === 'string' ? r.lastName.trim() : ''
  if (!firstName || !lastName) return null
  const email = typeof r.email === 'string' && r.email.trim() ? r.email.trim() : undefined
  const phone = typeof r.phone === 'string' && r.phone.trim() ? r.phone.trim() : undefined
  const message = typeof r.message === 'string' && r.message.trim() ? r.message.trim() : undefined
  return { firstName, lastName, email, phone, message }
}

function mapItem(i: PrismaOrderItemRow): OrderItem {
  const variation =
    i.variantLabel && i.variantLabel.trim()
      ? { Variant: i.variantLabel }
      : undefined
  return {
    productId: i.productId,
    productName: i.productName,
    sku: i.sku ?? '',
    quantity: i.quantity,
    price: i.unitPrice,
    total: i.lineTotal,
    image: i.image || '/images/product-1.jpg',
    variation,
    giftRecipient: parseGiftRecipientSnapshot(i.giftRecipient),
  }
}

type OrderWithRelations = PrismaOrderRow & {
  user: PrismaUser | null
  items: PrismaOrderItemRow[]
}

export function prismaOrderToAdmin(order: OrderWithRelations): Order {
  const ship = jsonToAddress(order.shippingAddress)
  const bill = order.billingAddress ? jsonToAddress(order.billingAddress) : ship
  const shipJson = order.shippingAddress as Record<string, unknown>
  const emailFromAddr =
    typeof shipJson.email === 'string' ? shipJson.email : ''
  const fullName =
    typeof shipJson.fullName === 'string'
      ? shipJson.fullName
      : order.user?.name ?? 'Customer'
  const phone =
    typeof shipJson.phone === 'string' ? shipJson.phone : order.user?.phone ?? ''
  const email = emailFromAddr || order.user?.email || ''

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customer: {
      id: order.user?.id ?? `guest:${order.id}`,
      name: fullName,
      email,
      phone,
    },
    billingAddress: bill,
    shippingAddress: ship,
    items: order.items.map(mapItem),
    subtotal: order.subtotal,
    shipping: order.shipping,
    tax: order.tax,
    total: order.total,
    couponCode: order.couponCode,
    couponDiscount: order.couponDiscount,
    firstOrderDiscount: order.firstOrderDiscount,
    cashbackUsed: order.cashbackUsed,
    cashbackEarned: order.cashbackEarned,
    giftCardBalanceUsed: order.giftCardBalanceUsed,
    giftCardSurplusCashbackLek: order.giftCardSurplusCashbackLek,
    status: mapStatus(order.status),
    paymentMethod: order.paymentMethod,
    date: order.createdAt,
    trackingNumber: order.trackingNumber ?? undefined,
    notes: order.notes ?? undefined,
    isGiftOrder: order.isGiftOrder ?? false,
    giftMessage: order.giftMessage ?? undefined,
  }
}
