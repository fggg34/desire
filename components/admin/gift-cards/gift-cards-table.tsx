'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatPrice, formatDateTime } from '@/lib/admin/types'

export type GiftCardRow = {
  id: string
  code: string
  amount: number
  isActivated: boolean
  emailSentAt: string | null
  orderNumber: string
  productName: string
  redeemedAt: string | null
  redeemedOrderNumber: string | null
}

export function GiftCardsTable({ rows }: { rows: GiftCardRow[] }) {
  const router = useRouter()
  const [busyId, setBusyId] = useState<string | null>(null)

  const resend = async (id: string) => {
    setBusyId(id)
    try {
      const res = await fetch(`/api/admin/gift-cards/${id}/resend`, { method: 'POST' })
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !data.ok) {
        alert(data.error || 'Could not resend email')
        return
      }
      alert('Gift card email sent.')
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Order</TableHead>
            <TableHead>Product</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Email sent</TableHead>
            <TableHead>Redeemed</TableHead>
            <TableHead className="text-right"> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center text-muted-foreground">
                No gift cards yet.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-sm font-medium">{r.code}</TableCell>
                <TableCell className="text-sm">{r.orderNumber}</TableCell>
                <TableCell className="max-w-[200px] truncate text-sm">{r.productName}</TableCell>
                <TableCell className="text-right text-sm">{formatPrice(r.amount)}</TableCell>
                <TableCell>
                  {r.isActivated ? (
                    <Badge variant="outline" className="border-green-200 bg-green-50 text-green-800">
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                      Inactive
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {r.emailSentAt ? formatDateTime(new Date(r.emailSentAt)) : '—'}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {r.redeemedAt ? (
                    <>
                      {formatDateTime(new Date(r.redeemedAt))}
                      {r.redeemedOrderNumber ? (
                        <span className="mt-0.5 block text-xs">on {r.redeemedOrderNumber}</span>
                      ) : null}
                    </>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyId === r.id || !!r.redeemedAt}
                    title={r.redeemedAt ? 'Cannot resend a redeemed gift card' : undefined}
                    onClick={() => void resend(r.id)}
                  >
                    {busyId === r.id ? 'Sending…' : 'Resend email'}
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
