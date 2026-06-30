import { notFound } from 'next/navigation'
import { OrderDetailPage } from '@/components/admin/orders/order-detail-page'
import { prisma } from '@/lib/prisma'
import { prismaOrderToAdmin } from '@/lib/order-mapper'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ id: string }>
}

export default async function AdminOrderDetailRoute({ params }: Props) {
  const { id } = await params
  const row = await prisma.order.findUnique({
    where: { id },
    include: { user: true, items: true },
  })

  if (!row) notFound()

  const order = prismaOrderToAdmin(row)
  return <OrderDetailPage order={order} />
}
