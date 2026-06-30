'use client'

export { useCart, useCartStore } from '@/lib/cart-store'
export type { CartLine, CartItem, AppliedCoupon, CartLineMeta } from '@/lib/cart-store'

/** No-op wrapper — cart state lives in Zustand (persisted). */
export function CartProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
