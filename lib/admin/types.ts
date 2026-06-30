import type { GiftCardPdpContent } from '@/lib/gift-card-pdp'

export type OrderStatus = 
  | 'pending'
  | 'paid'
  | 'processing'
  | 'on-hold'
  | 'completed'
  | 'delivered'
  | 'refunded'
  | 'cancelled'

export type StockStatus = 'in-stock' | 'low-stock' | 'out-of-stock'

export type ProductType = 'simple' | 'variable'

export type ProductStatus = 'draft' | 'published'

export interface Address {
  street: string
  city: string
  state: string
  postcode: string
  country: string
}

export interface Variation {
  id: string
  attributes: Record<string, string>
  sku?: string | null
  price: number
  salePrice?: number
  stock: number
}

export interface Product {
  id: string
  name: string
  description: string
  shortDescription: string
  sku?: string | null
  type: ProductType
  price: number
  salePrice?: number
  category: string
  brand: string
  categoryIds: string[]
  brandId?: string
  slug?: string
  stock: number
  manageStock: boolean
  backorders: 'allow' | 'notify' | 'disallow'
  attributes: Record<string, string[]>
  variations?: Variation[]
  image: string
  gallery: string[]
  howToUse?: string
  topNotes?: string
  middleNotes?: string
  baseNotes?: string
  showIngredients?: boolean
  ingredients?: string
  tags?: string[]
  isNew?: boolean
  isBestseller?: boolean
  /** Digital gift card — codes emailed when order is paid/completed */
  isGiftCard?: boolean
  /** Storefront gift card blocks (hero + quote + ritual); optional, defaults applied on read */
  giftCardPdp?: GiftCardPdpContent
  status: ProductStatus
  createdAt: Date
  updatedAt: Date
}

/** Admin dashboard: one row per fully OOS product, or per OOS variation when other variations still have stock. */
export type DashboardOutOfStockRow = {
  product: Product
  variation?: { id: string; label: string; sku: string | null }
}

/** Snapshot from checkout gift-card lines (stored on OrderItem.giftRecipient JSON). */
export type GiftRecipientSnapshot = {
  firstName: string
  lastName: string
  email?: string
  phone?: string
  message?: string
}

export interface OrderItem {
  productId: string
  productName: string
  sku: string
  quantity: number
  price: number
  total: number
  image: string
  variation?: Record<string, string>
  giftRecipient?: GiftRecipientSnapshot | null
}

export interface Order {
  id: string
  orderNumber: string
  customer: {
    id: string
    name: string
    email: string
    phone: string
  }
  billingAddress: Address
  shippingAddress: Address
  items: OrderItem[]
  subtotal: number
  shipping: number
  tax: number
  total: number
  couponCode?: string | null
  couponDiscount?: number
  firstOrderDiscount?: number
  /** Cashback store credit applied at checkout (ALL). */
  cashbackUsed?: number
  /** Cashback credited when order was completed (ALL). */
  cashbackEarned?: number
  /** Gift-card wallet applied at checkout (ALL). */
  giftCardBalanceUsed?: number
  /** Gift card face value that exceeded the order discount; credited to account balance when signed in. */
  giftCardSurplusCashbackLek?: number
  status: OrderStatus
  paymentMethod: string
  date: Date
  trackingNumber?: string
  notes?: string
  isGiftOrder?: boolean
  giftMessage?: string | null
}

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  avatar?: string
  address: Address
  totalOrders: number
  totalSpent: number
  registeredAt: Date
  lastOrderAt?: Date
  /** Set when the row is built only from guest (no User account) orders */
  isGuest?: boolean
}

export interface ProductAttribute {
  id: string
  name: string
  slug: string
  type: 'select' | 'text' | 'color'
  terms: AttributeTerm[]
}

export interface AttributeTerm {
  id: string
  name: string
  slug: string
  count: number
}

export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  parent?: string
  image?: string
  productCount: number
  /** Parent › Child breadcrumb for admin pickers */
  pathLabel?: string
}

export interface Brand {
  id: string
  name: string
  slug: string
  description?: string
  image?: string
  /** Hero image on brand single page (right column) */
  pageImage?: string
  website?: string
  productCount: number
}

export function getStockStatus(stock: number): StockStatus {
  if (stock <= 0) return 'out-of-stock'
  if (stock <= 5) return 'low-stock'
  return 'in-stock'
}

/** Store currency: Albanian Lek (ALL). */
export function formatPrice(amount: number, currency = 'ALL'): string {
  const numeric = new Intl.NumberFormat('sq-AL', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)

  if (currency === 'ALL') return `${numeric} Lek`
  return `${numeric} ${currency}`
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
