import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { prisma } from '@/lib/prisma'
import { verifyPassword } from '@/lib/auth'

/**
 * NextAuth requires a non-empty `secret` in production or every auth request
 * returns 500 / "Configuration" (see next-auth/core/lib/assert.js MissingSecret).
 * Support both names: NEXTAUTH_SECRET (NextAuth v4) and AUTH_SECRET (Auth.js / docs).
 */
const authSecret =
  process.env.NEXTAUTH_SECRET?.trim() ||
  process.env.AUTH_SECRET?.trim() ||
  ''

/** During `next build`, NODE_ENV is production but secrets may be unset in CI — avoid noisy/false alarms. */
const isNextProductionBuild =
  process.env.NEXT_PHASE === 'phase-production-build' ||
  process.env.npm_lifecycle_event === 'build'

if (process.env.NODE_ENV === 'production' && !authSecret && !isNextProductionBuild) {
  console.error(
    '[next-auth] Missing NEXTAUTH_SECRET or AUTH_SECRET. Set one in your server environment (e.g. cPanel Node.js → Environment Variables). Generate: openssl rand -base64 32'
  )
}

/**
 * Session cookies: tie `Secure` to NEXTAUTH_URL so plain-HTTP hosts still get a session.
 */
const nextAuthUrl = process.env.NEXTAUTH_URL ?? ''
const useSecureCookies = /^https:/i.test(nextAuthUrl)

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        const email = String(credentials.email).trim().toLowerCase()
        const password = String(credentials.password)
        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) return null
        const ok = await verifyPassword(password, user.passwordHash)
        if (!ok) return null
        return {
          id: user.id,
          email: user.email,
          name: user.name ?? undefined,
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60 * 24 * 30,
  },
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.email = user.email
        token.name = user.name
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.email = (token.email as string) ?? session.user.email
        session.user.name = (token.name as string | null) ?? session.user.name
      }
      return session
    },
  },
  secret: authSecret || undefined,
  useSecureCookies,
}
