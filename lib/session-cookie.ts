import type { NextResponse } from 'next/server'
import { ADMIN_SESSION_COOKIE } from '@/lib/auth-constants'

/** Same options for set/clear so browsers reliably drop the cookie on logout. */
export function adminSessionCookieBase() {
  const secure =
    process.env.NODE_ENV === 'production' && process.env.ADMIN_COOKIE_INSECURE !== '1'
  return {
    httpOnly: true as const,
    secure,
    sameSite: 'lax' as const,
    path: '/',
  }
}

export function setAdminSessionCookie(res: NextResponse, token: string, maxAgeSeconds: number) {
  res.cookies.set(ADMIN_SESSION_COOKIE, token, {
    ...adminSessionCookieBase(),
    maxAge: maxAgeSeconds,
  })
}

export function clearAdminSessionCookie(res: NextResponse) {
  const base = adminSessionCookieBase()
  res.cookies.set(ADMIN_SESSION_COOKIE, '', {
    ...base,
    maxAge: 0,
    expires: new Date(0),
  })
  res.cookies.delete(ADMIN_SESSION_COOKIE)
}
