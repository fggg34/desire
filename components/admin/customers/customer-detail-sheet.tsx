'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
import { User, Mail, Phone, MapPin, ShoppingBag, Calendar, Trash2 } from 'lucide-react'
import type { Customer } from '@/lib/admin/types'
import { formatPrice, formatDate } from '@/lib/admin/types'

interface CustomerDetailSheetProps {
  customer: Customer | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted?: (customerId: string) => void
}

export function CustomerDetailSheet({
  customer,
  open,
  onOpenChange,
  onDeleted,
}: CustomerDetailSheetProps) {
  const router = useRouter()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (!customer) return null

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)

  const avgOrderValue = customer.totalOrders > 0 ? customer.totalSpent / customer.totalOrders : 0
  const addressLine = [
    customer.address.street,
    [customer.address.city, customer.address.state, customer.address.postcode].filter(Boolean).join(', '),
    customer.address.country,
  ].filter(Boolean)

  const deleteDescription = customer.isGuest
    ? `This permanently deletes ${customer.totalOrders} guest order${
        customer.totalOrders === 1 ? '' : 's'
      } for ${customer.email}. This cannot be undone.`
    : customer.totalOrders > 0
      ? 'This customer has orders on file. Remove their orders from Orders before deleting the account.'
      : `This permanently removes the account for ${customer.email}. This cannot be undone.`

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/customers/${encodeURIComponent(customer.id)}`, {
        method: 'DELETE',
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        alert(data.error || 'Could not delete customer')
        return
      }
      setDeleteOpen(false)
      onOpenChange(false)
      onDeleted?.(customer.id)
      router.refresh()
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-lg">
          <SheetHeader className="space-y-4 border-b px-6 py-6 pr-14">
            <div className="flex items-start gap-4">
              <Avatar className="h-14 w-14 shrink-0">
                {customer.avatar && <AvatarImage src={customer.avatar} alt={customer.name} />}
                <AvatarFallback className="bg-muted text-base">
                  {getInitials(customer.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 space-y-1">
                <SheetTitle className="font-serif text-xl leading-tight">{customer.name}</SheetTitle>
                <p className="text-sm text-muted-foreground">
                  {customer.isGuest
                    ? `Guest · first order ${formatDate(customer.registeredAt)}`
                    : `Customer since ${formatDate(customer.registeredAt)}`}
                </p>
              </div>
            </div>
          </SheetHeader>

          <div className="space-y-6 px-6 py-6">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border bg-muted/30 p-3 text-center">
                <p className="text-xl font-semibold tabular-nums">{customer.totalOrders}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  Orders
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3 text-center">
                <p className="text-xl font-semibold tabular-nums">{formatPrice(customer.totalSpent)}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  Spent
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3 text-center">
                <p className="text-xl font-semibold tabular-nums">{formatPrice(avgOrderValue)}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  Avg. order
                </p>
              </div>
            </div>

            <section className="space-y-3">
              <h4 className="flex items-center gap-2 text-sm font-medium">
                <User className="h-4 w-4" />
                Contact
              </h4>
              <div className="space-y-3 rounded-lg border p-4 text-sm">
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <a href={`mailto:${customer.email}`} className="break-all hover:underline">
                    {customer.email}
                  </a>
                </div>
                {customer.phone ? (
                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <a href={`tel:${customer.phone}`} className="hover:underline">
                      {customer.phone}
                    </a>
                  </div>
                ) : null}
              </div>
            </section>

            {addressLine.length > 0 ? (
              <section className="space-y-3">
                <h4 className="flex items-center gap-2 text-sm font-medium">
                  <MapPin className="h-4 w-4" />
                  Address
                </h4>
                <div className="rounded-lg border p-4 text-sm text-muted-foreground">
                  {addressLine.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="space-y-3">
              <h4 className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4" />
                Activity
              </h4>
              <div className="space-y-3 rounded-lg border p-4 text-sm">
                {customer.lastOrderAt ? (
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <div>
                        <p className="font-medium">Last order</p>
                        <p className="text-muted-foreground">{formatDate(customer.lastOrderAt)}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground">No orders yet.</p>
                )}
              </div>
            </section>

            <Separator />

            <div className="flex flex-col gap-2">
              <Button variant="outline" className="w-full" asChild>
                <a href={`mailto:${customer.email}`}>
                  <Mail className="mr-2 h-4 w-4" />
                  Send email
                </a>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/admin/orders">
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  View orders
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete customer
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {customer.name}?</AlertDialogTitle>
            <AlertDialogDescription>{deleteDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting || (!customer.isGuest && customer.totalOrders > 0)}
              onClick={(e) => {
                e.preventDefault()
                void handleDelete()
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting…' : 'Delete customer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
