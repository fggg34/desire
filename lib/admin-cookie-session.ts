import { cookies } from 'next/headers'
import { ADMIN_SESSION_COOKIE } from '@/lib/auth-constants'
import { verifySessionToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function getAdminUserIdFromCookie(): Promise<string | null> {
  try {
    const jar = await cookies()
    const token = jar.get(ADMIN_SESSION_COOKIE)?.value
    if (!token) return null
    return verifySessionToken(token)
  } catch {
    return null
  }
}

export async function getAdminUserEmailFromCookie(): Promise<string | null> {
  try {
    const id = await getAdminUserIdFromCookie()
    if (!id) return null
    const row = await prisma.adminUser.findUnique({ where: { id }, select: { email: true } })
    return row?.email?.trim() || null
  } catch {
    return null
  }
}
