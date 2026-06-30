'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, CreditCard, Mail, MapPin, Package, Save, Trash2, Truck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { Order, OrderStatus } from '@/lib/admin/types'
import { formatDateTime, formatPrice } from '@/lib/admin/types'
import { cn } from '@/lib/utils'
import {
  ADMIN_ORDER_WORKFLOW_STATUSES,
  adminOrderStatusBadge,
  adminOrderWorkflowSelectLabel,
  orderStatusToWorkflowStatus,
  workflowStatusToOrderStatus,
  type OrderWorkflowStatus,
} from '@/lib/admin/order-status-ui'

type Props = {
  order: Order
}

export function OrderDetailPage({ order }: Props) {
  const router = useRouter()
  const [status, setStatus] = useState<OrderStatus>(order.status)
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber || '')
  const [notes, setNotes] = useState(order.notes || '')
  const [saving, setSaving] = useState(false)
  const [resending, setResending] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    setStatus(order.status)
    setTrackingNumber(order.trackingNumber || '')
    setNotes(order.notes || '')
  }, [order])

  const statusUi = adminOrderStatusBadge(status)
  const workflowStatus = orderStatusToWorkflowStatus(status)

  const handleResendConfirmation = async () => {
    setResending(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/resend-confirmation`, {
        method: 'POST',
      })
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !data.ok) {
        alert(data.error || 'Could not send confirmation email')
        return
      }
      alert('Confirmation email sent to the customer.')
    } finally {
      setResending(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, trackingNumber, notes }),
      })
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string }
        alert(err.error || 'Could not update order')
        return
      }
      router.refresh()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, { method: 'DELETE' })
      const err = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        alert(err.error || 'Could not delete order')
        return
      }
      setDeleteOpen(false)
      router.push('/admin/orders')
      router.refresh()
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-2xl text-foreground md:text-3xl">Order {order.orderNumber}</h1>
            <Badge variant="outline" className={cn(statusUi.className)}>
              {statusUi.label}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{formatDateTime(order.date)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-w-36 border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete order
          </Button>
          <Button onClick={() => void handleSave()} disabled={saving} className="min-w-36">
            <Save className="mr-2 h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="space-y-6 rounded-xl border bg-card p-5 md:p-6">
          <div>
            <h2 className="font-medium text-foreground">Order items</h2>
            <p className="text-sm text-muted-foreground">
              {order.items.length} item{order.items.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="space-y-3">
            {order.items.map((item, index) => (
              <div key={index} className="flex gap-3 rounded-lg border bg-background p-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
                  <Image src={item.image} alt={item.productName} fill className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{item.productName}</p>
                  {item.variation && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {Object.entries(item.variation)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(', ')}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.quantity} x {formatPrice(item.price)}
                  </p>
                  {item.giftRecipient && (
                    <div className="mt-2 rounded-md border border-dashed border-muted-foreground/40 bg-muted/30 px-2 py-1.5 text-[11px] leading-snug text-muted-foreground">
                      <span className="font-medium text-foreground">Gift recipient · </span>
                      {item.giftRecipient.firstName} {item.giftRecipient.lastName}
                      {item.giftRecipient.phone ? (
                        <>
                          <br />
                          <span className="text-muted-foreground">Tel: </span>
                          {item.giftRecipient.phone}
                        </>
                      ) : null}
                      {item.giftRecipient.email ? (
                        <>
                          <br />
                          <span className="break-all">{item.giftRecipient.email}</span>
                        </>
                      ) : null}
                    </div>
                  )}
                </div>
                <div className="text-sm font-medium text-foreground">{formatPrice(item.total)}</div>
              </div>
            ))}
          </div>

          <Separator />

          <div className="rounded-lg bg-muted/40 p-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              {(order.couponDiscount ?? 0) > 0 && (
                <div className="flex justify-between text-green-700">
                  <span className="text-muted-foreground">
                    Coupon{order.couponCode ? ` (${order.couponCode})` : ''}
                  </span>
                  <span>-{formatPrice(order.couponDiscount ?? 0)}</span>
                </div>
              )}
              {(order.firstOrderDiscount ?? 0) > 0 && (
                <div className="flex justify-between text-green-700">
                  <span className="text-muted-foreground">First order (10%)</span>
                  <span>-{formatPrice(order.firstOrderDiscount ?? 0)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>{order.shipping === 0 ? 'Free' : formatPrice(order.shipping)}</span>
              </div>
              {(order.cashbackUsed ?? 0) > 0 && (
                <div className="flex justify-between text-green-800">
                  <span className="text-muted-foreground">Cashback applied</span>
                  <span>−{formatPrice(order.cashbackUsed ?? 0)}</span>
                </div>
              )}
              {(order.giftCardBalanceUsed ?? 0) > 0 && (
                <div className="flex justify-between text-green-800">
                  <span className="text-muted-foreground">Gift card balance applied</span>
                  <span>−{formatPrice(order.giftCardBalanceUsed ?? 0)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
              {(order.cashbackEarned ?? 0) > 0 && (
                <p className="text-xs text-muted-foreground">
                  Cashback credited to customer: {formatPrice(order.cashbackEarned ?? 0)}
                </p>
              )}
              {(order.giftCardSurplusCashbackLek ?? 0) > 0 && (
                <p className="text-xs text-green-800">
                  Gift card remainder credited to customer: {formatPrice(order.giftCardSurplusCashbackLek ?? 0)}
                </p>
              )}
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <section className="rounded-xl border bg-card p-5 md:p-6">
            <h3 className="mb-3 font-medium text-foreground">Order workflow</h3>
            <div className="space-y-3">
              <Label>Status</Label>
              <Select
                value={workflowStatus}
                onValueChange={(v: OrderWorkflowStatus) =>
                  setStatus(workflowStatusToOrderStatus(v, status))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ADMIN_ORDER_WORKFLOW_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {adminOrderWorkflowSelectLabel(s)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label className="pt-2">Tracking number</Label>
              <Input
                placeholder="Enter tracking number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
              />
              {order.isGiftOrder && (
                <div className="rounded-lg border border-dashed border-amber-300/60 bg-amber-50/50 px-3 py-3 text-sm">
                  <p className="font-medium text-foreground">Gift order</p>
                  {order.giftMessage ? (
                    <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{order.giftMessage}</p>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">No gift message provided.</p>
                  )}
                </div>
              )}
              <Label className="pt-2">Internal notes</Label>
              <Textarea
                placeholder="Add notes for your team..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>
          </section>

          <section className="space-y-4 rounded-xl border bg-card p-5 md:p-6">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Package className="h-4 w-4" />
              Customer
            </div>
            <div className="rounded-lg border bg-background p-3 text-sm">
              <p className="font-medium">{order.customer.name}</p>
              <p className="text-muted-foreground">{order.customer.email}</p>
              <p className="text-muted-foreground">{order.customer.phone}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={resending || !order.customer.email}
              onClick={() => void handleResendConfirmation()}
            >
              <Mail className="mr-2 h-4 w-4" />
              {resending ? 'Sending...' : 'Resend confirmation email'}
            </Button>

            <Separator />

            <div className="flex items-center gap-2 text-sm font-medium">
              <MapPin className="h-4 w-4" />
              Shipping address
            </div>
            <div className="rounded-lg border bg-background p-3 text-sm text-muted-foreground">
              <p>{order.shippingAddress.street}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postcode}
              </p>
              <p>{order.shippingAddress.country}</p>
            </div>

            <div className="flex items-center gap-2 text-sm font-medium">
              <CreditCard className="h-4 w-4" />
              Payment
            </div>
            <div className="rounded-lg border bg-background p-3 text-sm text-muted-foreground">
              {order.paymentMethod}
            </div>

            <div className="flex items-center gap-2 text-sm font-medium">
              <Truck className="h-4 w-4" />
              Shipping method
            </div>
            <div className="rounded-lg border bg-background p-3 text-sm text-muted-foreground">
              Standard shipping
            </div>
          </section>
        </aside>
      </div>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete order {order.orderNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the order, its line items, and any gift cards issued from this
              purchase. Cashback ledger rows linked to this order will be detached. This cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault()
                void handleDelete()
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting…' : 'Delete order'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
