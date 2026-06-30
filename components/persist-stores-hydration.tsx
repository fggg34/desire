'use client'

import { useEffect } from 'react'
import { useCartStore } from '@/lib/cart-store'
import { useWishlistStore } from '@/lib/wishlist-store'

/**
 * Zustand `persist` must not read `localStorage` during SSR. With
 * `skipHydration: true` on each store, we rehydrate once on the client after
 * mount — the supported pattern for Next.js App Router.
 */
export function PersistStoresHydration() {
  useEffect(() => {
    void useWishlistStore.persist.rehydrate()
    void useCartStore.persist.rehydrate()
  }, [])
  return null
}
