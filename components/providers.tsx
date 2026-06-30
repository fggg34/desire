'use client'

import { SessionProvider } from 'next-auth/react'

export function Providers({
  dictionary: _dictionary,
  children,
}: {
  dictionary: Record<string, string>
  children: React.ReactNode
}) {
  return <SessionProvider refetchOnWindowFocus>{children}</SessionProvider>
}
