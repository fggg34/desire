import { normalizePlainText } from '@/lib/normalize-plain-text'

export function archiveDescriptionPlain(html?: string | null): string {
  return normalizePlainText(html ?? '')
}

export function archiveFirstSentence(plain: string): string {
  if (!plain.trim()) return ''
  return plain.split(/[.!?]/)[0]?.trim() || plain.slice(0, 200)
}

export function archiveAudienceSentence(plain: string): string {
  const sentences = plain
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10)
  if (sentences.length >= 2) return sentences[1]
  return sentences[0] ?? ''
}
