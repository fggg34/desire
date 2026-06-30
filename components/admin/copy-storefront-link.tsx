'use client'

import { useState } from 'react'
import { Check, Link2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = {
  /** Path starting with `/` (e.g. `/category/perfumes` or `/shop?attr.x=y`) */
  href: string
  className?: string
  size?: 'default' | 'sm' | 'icon'
}

export function CopyStorefrontLink({ href, className, size = 'sm' }: Props) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* ignore */
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      className={cn('shrink-0 gap-1.5', className)}
      title={href}
      onClick={copy}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <Link2 className="h-3.5 w-3.5" aria-hidden />
      )}
      <span className="text-xs">{copied ? 'Copied' : 'Copy link'}</span>
    </Button>
  )
}
