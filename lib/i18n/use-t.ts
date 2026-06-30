'use client'

import { useContext } from 'react'
import { StorefrontCopyContext } from '@/components/storefront-copy'

/** Client-only: uses dictionary from the nearest `StorefrontCopyProvider`. */
export function useT() {
  const d = useContext(StorefrontCopyContext)
  return (key: string) => d[key] ?? key
}
