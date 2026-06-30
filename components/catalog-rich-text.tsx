'use client'

import { useT } from '@/lib/i18n/use-t'
import { RichStorefrontText } from '@/components/rich-storefront-text'

/** Renders a dictionary string by key with HTML / newline support (see `RichStorefrontText`). */
export function CatalogRichText({ k, className }: { k: string; className?: string }) {
  const t = useT()
  return <RichStorefrontText className={className}>{t(k)}</RichStorefrontText>
}
