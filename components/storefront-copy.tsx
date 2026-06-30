'use client'

import { createContext, type ReactNode, useMemo } from 'react'

export const StorefrontCopyContext = createContext<Record<string, string>>({})

export function StorefrontCopyProvider({
  dictionary,
  children,
}: {
  dictionary: Record<string, string>
  children: ReactNode
}) {
  const v = useMemo(() => dictionary, [dictionary])
  return (
    <StorefrontCopyContext.Provider value={v}>{children}</StorefrontCopyContext.Provider>
  )
}
