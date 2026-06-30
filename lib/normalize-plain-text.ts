/**
 * Clean plain-text fields imported from WordPress/WooCommerce or pasted from HTML.
 * Strips tags, decodes entities (including &nbsp;), and collapses whitespace.
 */
export function normalizePlainText(raw?: string | null): string {
  const input = raw ?? ''
  if (!input.trim()) return ''

  let text = input.replace(/<[^>]*>/g, ' ')

  for (let pass = 0; pass < 2; pass++) {
    text = text
      .replace(/&nbsp;|&#160;|&#xA0;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
  }

  return text
    .replace(/\u00A0/g, ' ')
    .replace(/\u202F/g, ' ')
    .replace(/\u00AD/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Same entity/space cleanup for HTML strings before sanitization. */
export function normalizeBreakingSpacesInHtml(html: string): string {
  return html
    .replace(/\u00A0/g, ' ')
    .replace(/\u202F/g, ' ')
    .replace(/&nbsp;|&#160;|&#xA0;/gi, ' ')
}
