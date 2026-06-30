const DEV_FALLBACK = 'dev-only-admin-jwt-secret-change-me'

/**
 * Key bytes for signing/verifying admin session JWTs.
 * In production, returns null when ADMIN_JWT_SECRET is unset (fail closed).
 */
export function getAdminJwtSecretKeyBytes(): Uint8Array | null {
  const s = process.env.ADMIN_JWT_SECRET?.trim()
  if (s) {
    return new TextEncoder().encode(s)
  }
  if (process.env.NODE_ENV === 'production') {
    return null
  }
  return new TextEncoder().encode(DEV_FALLBACK)
}

export function hasAdminJwtSecretConfigured() {
  return Boolean(process.env.ADMIN_JWT_SECRET?.trim())
}
