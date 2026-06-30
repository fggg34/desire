'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Package, Truck, MapPin, CreditCard, Save, Mail, Trash2 } from 'lucide-react'
import type { Order, OrderStatus } from '@/lib/admin/types'
import { formatPrice, formatDateTime } from '@/lib/admin/types'
import { cn } from '@/lib/utils'
import {
  adminOrderStatusBadge,
  ADMIN_ORDER_WORKFLOW_STATUSES,
  adminOrderWorkflowSelectLabel,
  orderStatusToWorkflowStatus,
  workflowStatusToOrderStatus,
  type OrderWorkflowStatus,
} from '@/lib/admin/order-status-ui'

interface OrderDetailSheetProps {
  order: Order | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function OrderDetailSheet({ order, open, onOpenChange }: OrderDetailSheetProps) {
  const router = useRouter()
  const [status, setStatus] = useState<OrderStatus>(order?.status || 'pending')
  const [trackingNumber, setTrackingNumber] = useState(order?.trackingNumber || '')
  const [notes, setNotes] = useState(order?.notes || '')
  const [saving, setSaving] = useState(false)
  const [resending, setResending] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!order) return
    setStatus(order.status)
    setTrackingNumber(order.trackingNumber || '')
    setNotes(order.notes || '')
  }, [order])

  if (!order) return null

  const config = adminOrderStatusBadge(status)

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
      onOpenChange(false)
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
      onOpenChange(false)
      router.refresh()
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="space-y-1">
          <div className="flex items-center gap-3">
            <SheetTitle className="font-serif text-xl">Order {order.orderNumber}</SheetTitle>
            <Badge variant="outline" className={cn(config.className)}>
              {config.label}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{formatDateTime(order.date)}</p>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Status update */}
          <div className="space-y-2">
            <Label>Order Status</Label>
            <Select
              value={orderStatusToWorkflowStatus(status)}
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
          </div>

          <Separator />

          {/* Customer info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Package className="h-4 w-4" />
              Customer
            </div>
            <div className="rounded-lg border p-3 text-sm">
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
              {resending ? 'Sending…' : 'Resend order confirmation email'}
            </Button>
          </div>

          {/* Shipping address */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <MapPin className="h-4 w-4" />
              Shipping Address
            </div>
            <div className="rounded-lg border p-3 text-sm text-muted-foreground">
              <p>{order.shippingAddress.street}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postcode}
              </p>
              <p>{order.shippingAddress.country}</p>
            </div>
          </div>

          {/* Payment */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <CreditCard className="h-4 w-4" />
              Payment
            </div>
            <div className="rounded-lg border p-3 text-sm">
              <p className="text-muted-foreground">{order.paymentMethod}</p>
            </div>
          </div>

          <Separator />

          {/* Order items */}
          <div className="space-y-3">
            <h4 className="font-medium">Order Items</h4>
            <div className="space-y-3">
              {order.items.map((item, index) => (
                <div key={index} className="flex gap-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-muted">
                    <Image src={item.image} alt={item.productName} fill className="object-cover" />
                  </div>
                  <div className="flex-1 text-sm">
                    <p className="font-medium">{item.productName}</p>
                    {item.variation && (
                      <p className="text-muted-foreground">
                        {Object.entries(item.variation)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(', ')}
                      </p>
                    )}
                    <p className="text-muted-foreground">
                      {item.quantity} x {formatPrice(item.price)}
                    </p>
                    {item.giftRecipient && (
                      <p className="mt-1.5 rounded border border-dashed border-muted-foreground/40 bg-muted/30 p-1.5 text-[11px] text-muted-foreground">
                        <span className="font-medium text-foreground">Gift: </span>
                        {item.giftRecipient.firstName} {item.giftRecipient.lastName}
                        {item.giftRecipient.phone ? ` · ${item.giftRecipient.phone}` : ''}
                        {item.giftRecipient.email ? (
                          <span className="block break-all">{item.giftRecipient.email}</span>
                        ) : null}
                      </p>
                    )}
                  </div>
                  <div className="text-sm font-medium">{formatPrice(item.total)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="rounded-lg bg-muted/50 p-4">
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
                  <span>−{formatPrice(order.couponDiscount ?? 0)}</span>
                </div>
              )}
              {(order.firstOrderDiscount ?? 0) > 0 && (
                <div className="flex justify-between text-green-700">
                  <span className="text-muted-foreground">First order (10%)</span>
                  <span>−{formatPrice(order.firstOrderDiscount ?? 0)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>{order.shipping === 0 ? 'Free' : formatPrice(order.shipping)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-medium">
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Tracking */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Truck className="h-4 w-4" />
              Tracking
            </div>
            <Input
              placeholder="Enter tracking number"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
            />
          </div>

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

          {/* Notes */}
          <div className="space-y-2">
            <Label>Order Notes</Label>
            <Textarea
              placeholder="Add internal notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {/* Save / delete */}
          <div className="flex flex-col gap-2">
            <Button onClick={() => void handleSave()} disabled={saving} className="w-full">
              <Save className="mr-2 h-4 w-4" />
              {saving ? 'Saving…' : 'Save Changes'}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete order
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>

    <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete order {order.orderNumber}?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes the order, line items, and gift cards issued from this purchase.
            Cashback ledger rows linked to this order will be detached. This cannot be undone.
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
    </>
  )
}
