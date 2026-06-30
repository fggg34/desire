import { NextResponse } from 'next/server'
import { clearAdminSessionCookie } from '@/lib/session-cookie'

/** JSON for fetch() from the admin UI */
export async function POST() {
  const res = NextResponse.json({ ok: true })
  clearAdminSessionCookie(res)
  return res
}

/** Full-page sign out (browser navigation); clears cookie and redirects */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const origin = `${url.protocol}//${url.host}`
  const res = NextResponse.redirect(new URL('/admin/login', origin))
  clearAdminSessionCookie(res)
  return res
}
