import { sanitizeStorefrontTranslationHtml } from '@/lib/sanitize-html'
import { cn } from '@/lib/utils'

function escapeHtmlText(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Opening HTML tag (e.g. `<br>`, `<p>`) — not plain `<` in text. */
const LOOKS_LIKE_HTML_TAG = /<\s*[a-z][a-z0-9]*\b/i

type Props = {
  children: string
  className?: string
}

/**
 * Renders catalog / translation strings with optional HTML (`<br>`, `<p>`, `<strong>`, …)
 * or line breaks from newlines in the admin textarea. Output is sanitized (see
 * `sanitizeStorefrontTranslationHtml`).
 */
export function RichStorefrontText({ children, className }: Props) {
  if (children == null || children === '') return null

  const raw = children
  const hasTag = LOOKS_LIKE_HTML_TAG.test(raw)
  const hasNl = /\r|\n/.test(raw)

  if (!hasTag && !hasNl) {
    return <span className={className}>{raw}</span>
  }

  const html = hasTag
    ? sanitizeStorefrontTranslationHtml(raw)
    : sanitizeStorefrontTranslationHtml(
        raw.split(/\r?\n/).map(escapeHtmlText).join('<br />'),
      )

  return (
    <div
      className={cn(
        '[&_a]:underline [&_a]:underline-offset-2 [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-4 [&_li]:mt-0.5',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
