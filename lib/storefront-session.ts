import { getServerSession } from 'next-auth/next'
import { getToken } from 'next-auth/jwt'
import { cookies } from 'next/headers'
import { authOptions } from '@/lib/auth-options'

const nextAuthUrl = process.env.NEXTAUTH_URL ?? ''
const useSecureCookies = /^https:/i.test(nextAuthUrl)

const authSecret =
  process.env.NEXTAUTH_SECRET?.trim() || process.env.AUTH_SECRET?.trim() || ''

/**
 * Customer id for storefront API routes / server code.
 * Prefer getServerSession; fall back to decoding the session JWT from cookies
 * when the session probe fails in some Route Handler contexts.
 */
export async function getStorefrontUserId(): Promise<string | null> {
  try {
    const session = await getServerSession(authOptions)
    if (session?.user?.id) return session.user.id
  } catch {
    /* continue to JWT */
  }

  if (!authSecret) return null

  try {
    const cookieStore = await cookies()
    const token = await getToken({
      // SessionStore supports Next.js cookies() (getAll)
      req: { headers: new Headers(), cookies: cookieStore } as never,
      secret: authSecret,
      secureCookie: useSecureCookies,
    })
    if (!token) return null
    if (typeof token.id === 'string' && token.id) return token.id
    if (typeof token.sub === 'string' && token.sub) return token.sub
  } catch {
    return null
  }

  return null
}
