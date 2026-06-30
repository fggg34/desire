import { prisma } from '@/lib/prisma'
import { GiftCardsTable } from '@/components/admin/gift-cards/gift-cards-table'

export const dynamic = 'force-dynamic'

export default async function AdminGiftCardsPage() {
  const rows = await prisma.giftCard.findMany({
    orderBy: { createdAt: 'desc' },
    take: 300,
    include: {
      order: { select: { orderNumber: true } },
      orderItem: { select: { productName: true } },
      redeemedOrder: { select: { orderNumber: true } },
    },
  })

  const data = rows.map((r) => ({
    id: r.id,
    code: r.code,
    amount: r.amount,
    isActivated: r.isActivated,
    emailSentAt: r.emailSentAt?.toISOString() ?? null,
    orderNumber: r.order.orderNumber,
    productName: r.orderItem.productName,
    redeemedAt: r.redeemedAt?.toISOString() ?? null,
    redeemedOrderNumber: r.redeemedOrder?.orderNumber ?? null,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl text-foreground md:text-3xl">Gift cards</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Codes issued when orders with gift-card products are set to Paid or Completed. Use resend if
          the customer did not receive the email.
        </p>
      </div>
      <GiftCardsTable rows={data} />
    </div>
  )
}
