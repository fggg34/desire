'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Search, ArrowUpDown, Mail, Phone, Trash2 } from 'lucide-react'
import { CustomerDetailSheet } from './customer-detail-sheet'
import type { Customer } from '@/lib/admin/types'
import { formatPrice, formatDate } from '@/lib/admin/types'
import { cn } from '@/lib/utils'

interface CustomersTableProps {
  customers: Customer[]
}

type SortField = 'name' | 'totalSpent' | 'totalOrders' | 'registeredAt'
type SortOrder = 'asc' | 'desc'

export function CustomersTable({ customers: initialCustomers }: CustomersTableProps) {
  const router = useRouter()
  const [customers, setCustomers] = useState(initialCustomers)
  const [search, setSearch] = useState('')
  const [sortField, setSortField] = useState<SortField>('registeredAt')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  useEffect(() => {
    setCustomers(initialCustomers)
    setSelectedIds(new Set())
  }, [initialCustomers])

  const filteredCustomers = useMemo(() => {
    let filtered = customers.filter(
      (customer) =>
        customer.name.toLowerCase().includes(search.toLowerCase()) ||
        customer.email.toLowerCase().includes(search.toLowerCase()) ||
        customer.phone.includes(search)
    )

    filtered.sort((a, b) => {
      let comparison = 0
      switch (sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name)
          break
        case 'totalSpent':
          comparison = a.totalSpent - b.totalSpent
          break
        case 'totalOrders':
          comparison = a.totalOrders - b.totalOrders
          break
        case 'registeredAt':
          comparison = a.registeredAt.getTime() - b.registeredAt.getTime()
          break
      }
      return sortOrder === 'asc' ? comparison : -comparison
    })

    return filtered
  }, [customers, search, sortField, sortOrder])

  const selectedCustomers = useMemo(
    () => customers.filter((c) => selectedIds.has(c.id)),
    [customers, selectedIds]
  )

  const filteredSelectedCount = filteredCustomers.filter((c) => selectedIds.has(c.id)).length
  const allFilteredSelected =
    filteredCustomers.length > 0 && filteredSelectedCount === filteredCustomers.length
  const someFilteredSelected =
    filteredSelectedCount > 0 && filteredSelectedCount < filteredCustomers.length

  const blockedRegisteredCount = selectedCustomers.filter(
    (c) => !c.isGuest && c.totalOrders > 0
  ).length
  const deletableCount = selectedCustomers.length - blockedRegisteredCount

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
  }

  const toggleOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const toggleAllFiltered = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filteredCustomers.map((c) => c.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return
    setBulkDeleting(true)
    try {
      const res = await fetch('/api/admin/customers/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [...selectedIds] }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        error?: string
        deletedCount?: number
        failedCount?: number
        results?: { id: string; ok: boolean; error?: string }[]
      }

      if (!res.ok) {
        alert(data.error || 'Could not delete customers')
        return
      }

      const deletedIds = new Set(
        (data.results ?? []).filter((r) => r.ok).map((r) => r.id)
      )
      setCustomers((prev) => prev.filter((c) => !deletedIds.has(c.id)))
      setSelectedIds((prev) => {
        const next = new Set(prev)
        for (const id of deletedIds) next.delete(id)
        return next
      })
      if (selectedCustomer && deletedIds.has(selectedCustomer.id)) {
        setSelectedCustomer(null)
      }

      setBulkDeleteOpen(false)
      router.refresh()

      if ((data.failedCount ?? 0) > 0) {
        const errors = (data.results ?? [])
          .filter((r) => !r.ok)
          .slice(0, 3)
          .map((r) => r.error)
          .filter(Boolean)
        alert(
          `Deleted ${data.deletedCount ?? 0} customer(s). ${data.failedCount} could not be deleted.${
            errors.length ? `\n\n${errors.join('\n')}` : ''
          }`
        )
      }
    } finally {
      setBulkDeleting(false)
    }
  }

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)

  const totalCustomers = customers.length
  const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0)
  const totalOrderCount = customers.reduce((sum, c) => sum + c.totalOrders, 0)
  const avgOrderValue = totalOrderCount > 0 ? totalRevenue / totalOrderCount : 0

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total Customers</p>
          <p className="mt-1 text-2xl font-semibold">{totalCustomers.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total Revenue</p>
          <p className="mt-1 text-2xl font-semibold">{formatPrice(totalRevenue)}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Avg. Order Value</p>
          <p className="mt-1 text-2xl font-semibold">{formatPrice(avgOrderValue)}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        {selectedIds.size > 0 ? (
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {selectedIds.size} selected
            </span>
            <Button
              type="button"
              variant="outline"
              className="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setBulkDeleteOpen(true)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete selected
            </Button>
          </div>
        ) : null}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  aria-label="Select all customers on this page"
                  checked={allFilteredSelected ? true : someFilteredSelected ? 'indeterminate' : false}
                  onCheckedChange={(checked) => toggleAllFiltered(checked === true)}
                  disabled={filteredCustomers.length === 0}
                />
              </TableHead>
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8 font-medium"
                  onClick={() => handleSort('name')}
                >
                  Customer
                  <ArrowUpDown className="ml-2 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8 font-medium"
                  onClick={() => handleSort('totalOrders')}
                >
                  Orders
                  <ArrowUpDown className="ml-2 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8 font-medium"
                  onClick={() => handleSort('totalSpent')}
                >
                  Total Spent
                  <ArrowUpDown className="ml-2 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8 font-medium"
                  onClick={() => handleSort('registeredAt')}
                >
                  Since
                  <ArrowUpDown className="ml-2 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>Last Order</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCustomers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  No customers found.
                </TableCell>
              </TableRow>
            ) : (
              filteredCustomers.map((customer) => {
                const isSelected = selectedIds.has(customer.id)
                return (
                  <TableRow
                    key={customer.id}
                    className={cn('cursor-pointer', isSelected && 'bg-muted/40')}
                    onClick={() => setSelectedCustomer(customer)}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        aria-label={`Select ${customer.name}`}
                        checked={isSelected}
                        onCheckedChange={(checked) => toggleOne(customer.id, checked === true)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          {customer.avatar && (
                            <AvatarImage src={customer.avatar} alt={customer.name} />
                          )}
                          <AvatarFallback className="bg-muted text-xs">
                            {getInitials(customer.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium">{customer.name}</p>
                            {customer.isGuest && (
                              <Badge variant="outline" className="text-[10px] font-normal">
                                Guest
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {[customer.address.city, customer.address.country]
                              .filter(Boolean)
                              .join(', ') || '—'}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Mail className="h-3 w-3" />
                          {customer.email}
                        </div>
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Phone className="h-3 w-3" />
                          {customer.phone}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{customer.totalOrders}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatPrice(customer.totalSpent)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(customer.registeredAt)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {customer.lastOrderAt ? formatDate(customer.lastOrderAt) : '-'}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      <CustomerDetailSheet
        customer={selectedCustomer}
        open={!!selectedCustomer}
        onOpenChange={(open) => !open && setSelectedCustomer(null)}
        onDeleted={(customerId) => {
          setCustomers((prev) => prev.filter((c) => c.id !== customerId))
          setSelectedIds((prev) => {
            const next = new Set(prev)
            next.delete(customerId)
            return next
          })
          setSelectedCustomer(null)
          router.refresh()
        }}
      />

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size} customer{selectedIds.size === 1 ? '' : 's'}?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  {deletableCount > 0
                    ? `${deletableCount} customer${deletableCount === 1 ? '' : 's'} will be deleted. Guest checkouts will also remove their orders.`
                    : 'None of the selected customers can be deleted.'}
                </p>
                {blockedRegisteredCount > 0 ? (
                  <p>
                    {blockedRegisteredCount} registered customer
                    {blockedRegisteredCount === 1 ? ' has' : 's have'} orders and will be skipped.
                    Remove their orders from Orders first.
                  </p>
                ) : null}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={bulkDeleting || deletableCount === 0}
              onClick={(e) => {
                e.preventDefault()
                void handleBulkDelete()
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {bulkDeleting ? 'Deleting…' : `Delete ${deletableCount || selectedIds.size}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
