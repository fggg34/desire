import type { DiscoveryTester } from '@/lib/discovery-testers'
import { discoveryTesters } from '@/lib/discovery-testers'

export const DISCOVERY_TESTERS_SECTION_KEY = 'discovery-testers'

function asString(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function asInt(value: unknown, fallback: number) {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(0, Math.floor(n))
}

function normalizeTester(raw: unknown, index: number): DiscoveryTester | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const name = asString(o.name)
  if (!name) return null
  const id = asString(o.id) || `tester-${index + 1}`
  const brandId = asString(o.brandId) || undefined
  const brandName = asString(o.brandName) || asString(o.family)
  const legacyDescription = asString(o.description)
  const topNotes = asString(o.topNotes)
  const heartNotes = asString(o.heartNotes) || (!topNotes ? legacyDescription : '')
  const baseNotes = asString(o.baseNotes)
  const image = asString(o.image) || undefined
  const bottleNumber = asString(o.bottleNumber) || String(index + 1).padStart(2, '0')
  const stock = asInt(o.stock, 12)
  return {
    id,
    name,
    brandId,
    brandName,
    topNotes,
    heartNotes,
    baseNotes,
    image,
    bottleNumber,
    stock,
  }
}

export function parseDiscoveryTesters(raw: unknown): DiscoveryTester[] {
  const source = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { testers?: unknown }).testers)
      ? (raw as { testers: unknown[] }).testers
      : null
  if (!source) return discoveryTesters
  const list = source
    .map((item, index) => normalizeTester(item, index))
    .filter((item): item is DiscoveryTester => Boolean(item))
  return list.length ? list : discoveryTesters
}

export function serializeDiscoveryTesters(testers: DiscoveryTester[]) {
  return { testers }
}
