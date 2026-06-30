import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })
}

/**
 * Singleton avoids exhausting DB connections in dev. After changing `schema.prisma`,
 * run `npx prisma generate` and restart `next dev` so the query engine matches the DB
 * (otherwise nullable columns like optional `sku` can throw at runtime).
 */
export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
