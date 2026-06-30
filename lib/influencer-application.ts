export const INFLUENCER_CONTENT_CATEGORIES = [
  { value: 'beauty', label: 'Beauty' },
  { value: 'perfume', label: 'Perfume' },
  { value: 'luxury-lifestyle', label: 'Luxury Lifestyle' },
  { value: 'fashion', label: 'Fashion' },
  { value: 'travel', label: 'Travel' },
  { value: 'makeup', label: 'Makeup' },
  { value: 'skincare', label: 'Skincare' },
  { value: 'family', label: 'Family' },
  { value: 'other', label: 'Other' },
] as const

export const INFLUENCER_AGE_GROUPS = [
  { value: '18-24', label: '18–24' },
  { value: '25-34', label: '25–34' },
  { value: '35-44', label: '35–44' },
  { value: '45+', label: '45+' },
] as const

export const INFLUENCER_CONTENT_TYPES = [
  { value: 'reel', label: 'Reel' },
  { value: 'story', label: 'Story' },
  { value: 'tiktok-video', label: 'TikTok Video' },
  { value: 'youtube-video', label: 'YouTube Video' },
  { value: 'blog-review', label: 'Blog Review' },
] as const

export type InfluencerApplicationStatus = 'pending' | 'approved' | 'rejected'

export type InfluencerApplicationRecord = {
  id: string
  createdAt: string
  status: InfluencerApplicationStatus
  fullName: string
  email: string
  phone: string
  city: string | null
  age: number | null
  profession: string | null
  instagramUrl: string
  tiktokUrl: string
  youtubeUrl: string | null
  websiteUrl: string | null
  instagramFollowers: number | null
  instagramReelsViews: number | null
  instagramStoryViews: number | null
  instagramAvgLikes: number | null
  instagramAvgComments: number | null
  tiktokFollowers: number | null
  tiktokAvgViews: number | null
  tiktokEngagement: string | null
  screenshotPaths: string[]
  audienceFemalePct: number | null
  audienceMalePct: number | null
  audienceAgeGroups: string[]
  audienceTopCountries: string | null
  contentCategories: string[]
  pastBrands: string | null
  collabLink1: string | null
  collabLink2: string | null
  collabLink3: string | null
  perfume1: string | null
  perfume2: string | null
  perfume3: string | null
  prBoxWilling: string | null
  contentTypes: string[]
}

export function extractInstagramHandle(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return '—'
  if (trimmed.startsWith('@')) return trimmed
  try {
    const normalized = trimmed.startsWith('http') ? trimmed : `https://instagram.com/${trimmed.replace(/^@/, '')}`
    const u = new URL(normalized)
    const segment = u.pathname.split('/').filter(Boolean)[0]
    if (segment) return `@${segment.replace(/^@/, '')}`
  } catch {
    // fall through
  }
  return trimmed.startsWith('@') ? trimmed : `@${trimmed.replace(/^@/, '')}`
}

export function labelForCategory(value: string): string {
  return INFLUENCER_CONTENT_CATEGORIES.find((c) => c.value === value)?.label ?? value
}

export function labelForAgeGroup(value: string): string {
  return INFLUENCER_AGE_GROUPS.find((g) => g.value === value)?.label ?? value
}

export function labelForContentType(value: string): string {
  return INFLUENCER_CONTENT_TYPES.find((t) => t.value === value)?.label ?? value
}

export function parseStringArrayJson(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
}
