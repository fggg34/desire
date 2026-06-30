import DOMPurify from 'isomorphic-dompurify'
import { normalizeBreakingSpacesInHtml } from '@/lib/normalize-plain-text'

/**
 * Word processors and imports often insert NBSP between every word. That prevents normal
 * soft wraps and forces `break-word` to split mid-word. Replace with regular spaces so
 * wrapping happens between words (blog, CMS HTML, etc.).
 */
function normalizeBreakingSpaces(html: string): string {
  return normalizeBreakingSpacesInHtml(html)
}

export function sanitizeProductHtml(html: string): string {
  if (!html?.trim()) return ''
  const normalized = normalizeBreakingSpaces(html)
  return DOMPurify.sanitize(normalized, {
    USE_PROFILES: { html: true },
  })
}

/** Admin-edited storefront strings (Translations): safe inline formatting only. */
export function sanitizeStorefrontTranslationHtml(html: string): string {
  if (!html?.trim()) return ''
  const normalized = normalizeBreakingSpaces(html)
  return DOMPurify.sanitize(normalized, {
    ALLOWED_TAGS: [
      'br',
      'p',
      'strong',
      'em',
      'b',
      'i',
      'u',
      'span',
      'a',
      'ul',
      'ol',
      'li',
      'small',
      'div',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'class'],
  })
}
