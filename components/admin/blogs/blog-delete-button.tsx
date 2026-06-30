'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function BlogDeleteButton({ id, title }: { id: string; title: string }) {
  const router = useRouter()

  async function onDelete() {
    if (!window.confirm(`Delete "${title}"?`)) return
    const res = await fetch(`/api/admin/blogs/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string }
      alert(err.error || 'Could not delete blog post')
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
