/**
 * One-time / maintenance: set stock to 0 for variations whose effective unit price is not positive
 * (regular price 0, or sale price 0 when set). Run after deploy: pnpm db:sync-zero-variation-stock
 */
import { PrismaClient } from '@prisma/client'
import { variationIsSellable } from '../lib/pricing'

const prisma = new PrismaClient()

async function main() {
  const rows = await prisma.productVariation.findMany({ select: { id: true, price: true, salePrice: true, stock: true } })
  const ids: string[] = []
  for (const v of rows) {
    if (!variationIsSellable(v.price, v.salePrice) && v.stock > 0) ids.push(v.id)
  }
  if (ids.length === 0) {
    console.log(`No variations needed updates (scanned ${rows.length}).`)
    return
  }
  const res = await prisma.productVariation.updateMany({
    where: { id: { in: ids } },
    data: { stock: 0 },
  })
  console.log(`Set stock=0 on ${res.count} variation(s) with zero/invalid sell price (scanned ${rows.length}).`)
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e)
    prisma.$disconnect()
    process.exit(1)
  })
