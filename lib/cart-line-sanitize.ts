import type { CartLine } from '@/lib/cart-store'
import type { Product, ProductVariant } from '@/lib/data'

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null
}

/** True when a persisted cart line has the minimum fields pricing / UI need. */
export function isValidCartLine(raw: unknown): raw is CartLine {
  if (!isRecord(raw)) return false
  if (!isRecord(raw.product) || !isRecord(raw.variant)) return false

  const productId = raw.product.id
  const variantId = raw.variant.id
  if (typeof productId !== 'string' || !productId.trim()) return false
  if (typeof variantId !== 'string' || !variantId.trim()) return false

  const price = Number(raw.variant.price)
  if (!Number.isFinite(price)) return false

  const qty = Number(raw.quantity)
  if (!Number.isFinite(qty) || qty < 1) return false

  const slug = raw.product.slug
  if (typeof slug !== 'string' || !slug.trim()) return false

  const name = raw.product.name
  if (typeof name !== 'string' || !name.trim()) return false

  return true
}

/** Drop corrupt lines from persisted cart JSON so client components never throw. */
export function sanitizeCartItems(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return []
  return raw.filter(isValidCartLine).map((line) => ({
    ...line,
    quantity:
      line.product.isGiftCard === true || line.giftRecipient
        ? 1
        : Math.max(1, Math.floor(Number(line.quantity))),
    variant: {
      ...line.variant,
      price: Number(line.variant.price),
      inStock: line.variant.inStock !== false,
    } as ProductVariant,
    product: {
      ...line.product,
      images:
        Array.isArray(line.product.images) &&
        line.product.images.some((x) => typeof x === 'string' && x.length > 0)
          ? line.product.images.filter((x): x is string => typeof x === 'string' && x.length > 0)
          : ['/images/product-1.jpg'],
    } as Product,
  }))
}
