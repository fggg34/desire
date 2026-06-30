/**
 * Card / PDP: show a short volume label (e.g. `100 ML`) when the stored variant
 * label is a dot-separated list (`100 ML · Spray · Man · …`).
 * If no volume segment is found, returns the original label trimmed.
 */
export function variantLabelHasVolumeMl(fullLabel: string): boolean {
  const raw = (fullLabel ?? '').trim()
  if (!raw) return false
  const volumeRe = /(\d+(?:[.,]\d+)?)\s*(ML|ml|Ml)\b/
  if (volumeRe.test(raw)) return true
  const parts = raw.split(/\s*[·•|]\s*/).map((p) => p.trim()).filter(Boolean)
  return parts.some((p) => volumeRe.test(p))
}

/** Cart / checkout: show variant line only for millilitre sizes; hide Default and other labels. */
export function cartLineVariantLabel(fullLabel: string): string | null {
  const raw = (fullLabel ?? '').trim()
  if (!raw || raw.toLowerCase() === 'default') return null
  if (!variantLabelHasVolumeMl(raw)) return null
  return variantVolumeDisplayLabel(raw)
}

export function variantVolumeDisplayLabel(fullLabel: string): string {
  const raw = (fullLabel ?? '').trim()
  if (!raw) return raw

  const volumeRe = /(\d+(?:[.,]\d+)?)\s*(ML|ml|Ml)\b/
  const direct = raw.match(volumeRe)
  if (direct) {
    const num = direct[1].replace(',', '.')
    return `${num} ML`
  }

  const parts = raw.split(/\s*[·•|]\s*/).map((p) => p.trim()).filter(Boolean)
  for (const p of parts) {
    if (volumeRe.test(p)) {
      const m = p.match(volumeRe)
      if (m) return `${m[1].replace(',', '.')} ML`
    }
  }

  return raw
}
