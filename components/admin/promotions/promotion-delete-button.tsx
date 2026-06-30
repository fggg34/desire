'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function PromotionDeleteButton({ id }: { id: string }) {
  const router = useRouter()

  async function onDelete() {
    if (!window.confirm('Delete this promotion?')) return
    const res = await fetch(`/api/admin/promotions/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string }
      alert(err.error || 'Could not delete')
      return
    }
    router.refresh()
  }

  return (
    <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={onDelete}>
      Delete
    </Button>
  )
}
