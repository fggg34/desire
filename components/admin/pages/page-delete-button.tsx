'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { isReservedCmsPageSlug } from '@/lib/cms-structured-pages'

export function PageDeleteButton({ id, title, slug }: { id: string; title: string; slug: string }) {
  const router = useRouter()

  if (isReservedCmsPageSlug(slug)) {
    return (
      <span className="text-xs text-muted-foreground" title="Reserved system page">
        —
      </span>
    )
  }

  async function onDelete() {
    if (!window.confirm(`Delete "${title}"?`)) return
    const res = await fetch(`/api/admin/pages/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string }
      alert(err.error || 'Could not delete page')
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
