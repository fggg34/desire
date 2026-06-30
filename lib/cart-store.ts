'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Product, ProductVariant } from '@/lib/data'
import {
  couponEligibleMerchandiseSubtotal,
  giftCardRedemptionEligibleMerchandiseSubtotal,
} from '@/lib/coupon-brand-rules'
import { orderCouponDiscountAmount, orderGiftCardCreditAmount, roundMoney } from '@/lib/pricing'
import { sanitizeCartItems } from '@/lib/cart-line-sanitize'

function isGiftCardLine(line: Pick<CartLine, 'product' | 'giftRecipient'>): boolean {
  return line.product.isGiftCard === true || !!line.giftRecipient
}

function capGiftCardQuantity(
  line: Pick<CartLine, 'product' | 'giftRecipient'>,
  quantity: number
): number {
  const qty = Math.max(1, Math.floor(quantity))
  return isGiftCardLine(line) ? 1 : qty
}

/** Collected on the product page when the item is a gift card. */
export type GiftRecipient = {
  firstName: string
  lastName: string
  /** Optional — admin may deliver the code by phone instead. */
  email?: string
  phone: string
  message?: string
}

export type DiscoverySetSelection = {
  testerIds: string[]
  testerNames?: string[]
}

export type CartLineMeta = {
  discoverySet?: DiscoverySetSelection
}

export type CartLine = {
  product: Product
  variant: ProductVariant
  quantity: number
  /** Only set for gift-card products. */
  giftRecipient?: GiftRecipient
  /** Optional per-line metadata (e.g. discovery-set tester picks). */
  lineMeta?: CartLineMeta
}

/** @deprecated use CartLine */
export type CartItem = CartLine

export type AppliedCoupon =
  | {
      kind: 'coupon'
      code: string
      discountPercent: number
      includedBrandIds: string[]
      excludedBrandIds: string[]
    }
  | {
      kind: 'giftCard'
      code: string
      amount: number
    }

function normalizeAppliedCoupon(raw: unknown): AppliedCoupon | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  if (o.kind === 'giftCard' && typeof o.code === 'string' && typeof o.amount === 'number') {
    return { kind: 'giftCard', code: o.code, amount: o.amount }
  }
  if (typeof o.code === 'string' && typeof o.discountPercent === 'number') {
    return {
      kind: 'coupon',
      code: o.code,
      discountPercent: o.discountPercent,
      includedBrandIds: Array.isArray(o.includedBrandIds)
        ? o.includedBrandIds.filter((x): x is string => typeof x === 'string')
        : [],
      excludedBrandIds: Array.isArray(o.excludedBrandIds)
        ? o.excludedBrandIds.filter((x): x is string => typeof x === 'string')
        : [],
    }
  }
  return null
}

type CartState = {
  items: CartLine[]
  appliedCoupon: AppliedCoupon | null
  isCartOpen: boolean
  addItem: (
    product: Product,
    variant: ProductVariant,
    quantity?: number,
    giftRecipient?: GiftRecipient,
    lineMeta?: CartLineMeta
  ) => void
  removeItem: (productId: string, variantId: string) => void
  updateQuantity: (productId: string, variantId: string, quantity: number) => void
  clearCart: () => void
  setAppliedCoupon: (coupon: AppliedCoupon | null) => void
  setIsCartOpen: (open: boolean) => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      appliedCoupon: null,
      isCartOpen: false,
      addItem: (product, variant, quantity = 1, giftRecipient, lineMeta) => {
        if (!variant.inStock) return
        const discoveryIds = (lineMeta?.discoverySet?.testerIds ?? []).filter(Boolean).sort()
        const incomingDiscoveryKey = discoveryIds.join('|')
        const lineQty = capGiftCardQuantity({ product, giftRecipient }, quantity)
        set((state) => {
          // Gift-card lines keep recipient metadata and never merge with
          // existing lines — each recipient is its own entry.
          if (giftRecipient) {
            return {
              items: [
                ...state.items,
                { product, variant, quantity: lineQty, giftRecipient, lineMeta },
              ],
              isCartOpen: true,
            }
          }
          const existing = state.items.find(
            (i) =>
              i.product.id === product.id &&
              i.variant.id === variant.id &&
              !i.giftRecipient &&
              ((i.lineMeta?.discoverySet?.testerIds ?? []).filter(Boolean).sort().join('|') ===
                incomingDiscoveryKey)
          )
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.product.id === product.id &&
                i.variant.id === variant.id &&
                !i.giftRecipient &&
                ((i.lineMeta?.discoverySet?.testerIds ?? []).filter(Boolean).sort().join('|') ===
                  incomingDiscoveryKey)
                  ? { ...i, quantity: i.quantity + lineQty, lineMeta }
                  : i
              ),
              isCartOpen: true,
            }
          }
          return {
            items: [...state.items, { product, variant, quantity: lineQty, lineMeta }],
            isCartOpen: true,
          }
        })
      },
      removeItem: (productId, variantId) =>
        set((state) => ({
          items: state.items.filter(
            (i) => !(i.product.id === productId && i.variant.id === variantId)
          ),
        })),
      updateQuantity: (productId, variantId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId, variantId)
          return
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.product.id === productId && i.variant.id === variantId
              ? { ...i, quantity: capGiftCardQuantity(i, quantity) }
              : i
          ),
        }))
      },
      clearCart: () => set({ items: [], appliedCoupon: null }),
      setAppliedCoupon: (coupon) => set({ appliedCoupon: coupon }),
      setIsCartOpen: (open) => set({ isCartOpen: open }),
    }),
    {
      name: 'dimocenter-cart',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        appliedCoupon: state.appliedCoupon,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<CartState> | undefined
        return {
          ...current,
          ...p,
          items: sanitizeCartItems(p?.items),
          appliedCoupon: normalizeAppliedCoupon(p?.appliedCoupon) ?? current.appliedCoupon,
        }
      },
      skipHydration: true,
    }
  )
)

export function useCart() {
  const items = useCartStore((s) => s.items)
  const appliedCoupon = useCartStore((s) => s.appliedCoupon)
  const isCartOpen = useCartStore((s) => s.isCartOpen)
  const addItem = useCartStore((s) => s.addItem)
  const removeItem = useCartStore((s) => s.removeItem)
  const updateQuantity = useCartStore((s) => s.updateQuantity)
  const clearCart = useCartStore((s) => s.clearCart)
  const setAppliedCoupon = useCartStore((s) => s.setAppliedCoupon)
  const setIsCartOpen = useCartStore((s) => s.setIsCartOpen)
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0)
  const subtotal = items.reduce((sum, i) => sum + i.variant.price * i.quantity, 0)
  const couponDiscountAmount = (() => {
    if (!appliedCoupon) return 0
    if (appliedCoupon.kind === 'giftCard') {
      const eligible = giftCardRedemptionEligibleMerchandiseSubtotal(
        items.map((i) => ({
          lineTotal: i.variant.price * i.quantity,
          isGiftCard: i.product.isGiftCard === true,
        }))
      )
      return orderGiftCardCreditAmount(eligible, appliedCoupon.amount)
    }
    const eligible = couponEligibleMerchandiseSubtotal(
      items.map((i) => ({
        lineTotal: i.variant.price * i.quantity,
        brandId: i.product.brandId ?? null,
        isGiftCard: i.product.isGiftCard === true,
      })),
      appliedCoupon.includedBrandIds ?? [],
      appliedCoupon.excludedBrandIds ?? []
    )
    return orderCouponDiscountAmount(eligible, appliedCoupon.discountPercent)
  })()
  /** Shipping is chosen at checkout (country + city). */
  const shipping = 0
  const estimatedTotal = roundMoney(Math.max(0, subtotal - couponDiscountAmount))

  return {
    items,
    appliedCoupon,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    setAppliedCoupon,
    totalItems,
    subtotal,
    couponDiscountAmount,
    shipping,
    estimatedTotal,
    isCartOpen,
    setIsCartOpen,
  }
}
