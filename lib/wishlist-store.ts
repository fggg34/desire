'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Product } from '@/lib/data'

type WishlistState = {
  items: Product[]
  add: (product: Product) => void
  remove: (productId: string) => void
  toggle: (product: Product) => void
  clear: () => void
  has: (productId: string) => boolean
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (product) =>
        set((state) =>
          state.items.some((p) => p.id === product.id)
            ? state
            : { items: [product, ...state.items] }
        ),
      remove: (productId) =>
        set((state) => ({ items: state.items.filter((p) => p.id !== productId) })),
      toggle: (product) => {
        const exists = get().items.some((p) => p.id === product.id)
        if (exists) get().remove(product.id)
        else get().add(product)
      },
      clear: () => set({ items: [] }),
      has: (productId) => get().items.some((p) => p.id === productId),
    }),
    {
      name: 'dimocenter-wishlist',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      skipHydration: true,
    }
  )
)

export function useWishlist() {
  const items = useWishlistStore((s) => s.items)
  const add = useWishlistStore((s) => s.add)
  const remove = useWishlistStore((s) => s.remove)
  const toggle = useWishlistStore((s) => s.toggle)
  const clear = useWishlistStore((s) => s.clear)
  return {
    items,
    count: items.length,
    add,
    remove,
    toggle,
    clear,
    has: (productId: string) => items.some((p) => p.id === productId),
  }
}
