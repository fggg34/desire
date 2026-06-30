import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import { getAdminJwtSecretKeyBytes, hasAdminJwtSecretConfigured } from '@/lib/admin-jwt-secret'

export { ADMIN_SESSION_COOKIE } from '@/lib/auth-constants'

export { hasAdminJwtSecretConfigured as hasAdminJwtSecret }

function getSecretKey() {
  const key = getAdminJwtSecretKeyBytes()
  if (!key) {
    throw new Error('ADMIN_JWT_SECRET is required')
  }
  return key
}

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 12)
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash)
}

export async function createSessionToken(userId: string) {
  return await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey())
}

export async function verifySessionToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey())
    const sub = payload.sub
    return typeof sub === 'string' ? sub : null
  } catch {
    return null
  }
}
