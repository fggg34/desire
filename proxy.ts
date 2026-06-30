import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'
import { ADMIN_SESSION_COOKIE } from '@/lib/auth-constants'
import { getAdminJwtSecretKeyBytes } from '@/lib/admin-jwt-secret'

async function isValidSession(token: string | undefined): Promise<boolean> {
  if (!token) return false
  const key = getAdminJwtSecretKeyBytes()
  if (!key) return false
  try {
    await jwtVerify(token, key)
    return true
  } catch {
    return false
  }
}

function normalizePath(pathname: string) {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1)
  }
  return pathname
}

export async function proxy(request: NextRequest) {
  try {
    const pathname = normalizePath(request.nextUrl.pathname)
    const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value

    if (pathname === '/admin/login') {
      if (await isValidSession(token)) {
        return NextResponse.redirect(new URL('/admin', request.url))
      }
      return NextResponse.next()
    }

    if (pathname.startsWith('/admin')) {
      if (!(await isValidSession(token))) {
        return NextResponse.redirect(new URL('/admin/login', request.url))
      }
      return NextResponse.next()
    }

    if (pathname.startsWith('/api/admin')) {
      if (!(await isValidSession(token))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      return NextResponse.next()
    }

    return NextResponse.next()
  } catch (e) {
    console.error('[proxy]', e)
    return NextResponse.next()
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|ico|png|jpg|jpeg|gif|webp|avif|woff|woff2|ttf|eot)$).*)',
  ],
}
