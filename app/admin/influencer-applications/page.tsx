import { prisma } from '@/lib/prisma'
import {
  parseStringArrayJson,
  type InfluencerApplicationRecord,
  type InfluencerApplicationStatus,
} from '@/lib/influencer-application'
import { InfluencerApplicationsTable } from '@/components/admin/influencer-applications/applications-table'

export const dynamic = 'force-dynamic'

function mapRow(row: {
  id: string
  createdAt: Date
  status: string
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
  screenshotPaths: unknown
  audienceFemalePct: number | null
  audienceMalePct: number | null
  audienceAgeGroups: unknown
  audienceTopCountries: string | null
  contentCategories: unknown
  pastBrands: string | null
  collabLink1: string | null
  collabLink2: string | null
  collabLink3: string | null
  perfume1: string | null
  perfume2: string | null
  perfume3: string | null
  prBoxWilling: string | null
  contentTypes: unknown
}): InfluencerApplicationRecord {
  const status = (['pending', 'approved', 'rejected'].includes(row.status)
    ? row.status
    : 'pending') as InfluencerApplicationStatus

  return {
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    status,
    fullName: row.fullName,
    email: row.email,
    phone: row.phone,
    city: row.city,
    age: row.age,
    profession: row.profession,
    instagramUrl: row.instagramUrl,
    tiktokUrl: row.tiktokUrl,
    youtubeUrl: row.youtubeUrl,
    websiteUrl: row.websiteUrl,
    instagramFollowers: row.instagramFollowers,
    instagramReelsViews: row.instagramReelsViews,
    instagramStoryViews: row.instagramStoryViews,
    instagramAvgLikes: row.instagramAvgLikes,
    instagramAvgComments: row.instagramAvgComments,
    tiktokFollowers: row.tiktokFollowers,
    tiktokAvgViews: row.tiktokAvgViews,
    tiktokEngagement: row.tiktokEngagement,
    screenshotPaths: parseStringArrayJson(row.screenshotPaths),
    audienceFemalePct: row.audienceFemalePct,
    audienceMalePct: row.audienceMalePct,
    audienceAgeGroups: parseStringArrayJson(row.audienceAgeGroups),
    audienceTopCountries: row.audienceTopCountries,
    contentCategories: parseStringArrayJson(row.contentCategories),
    pastBrands: row.pastBrands,
    collabLink1: row.collabLink1,
    collabLink2: row.collabLink2,
    collabLink3: row.collabLink3,
    perfume1: row.perfume1,
    perfume2: row.perfume2,
    perfume3: row.perfume3,
    prBoxWilling: row.prBoxWilling,
    contentTypes: parseStringArrayJson(row.contentTypes),
  }
}

export default async function AdminInfluencerApplicationsPage() {
  let rows: InfluencerApplicationRecord[] = []
  let loadError: string | null = null

  try {
    const list = await prisma.influencerApplication.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
    })
    rows = list.map(mapRow)
  } catch (e) {
    console.error('[admin/influencer-applications]', e)
    loadError =
      'Could not load applications. Apply the InfluencerApplication migration, run `npx prisma generate`, and restart the app.'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold tracking-tight">PR Box applications</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review influencer PR Box submissions from the storefront form.
        </p>
      </div>

      {loadError ? (
        <p className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {loadError}
        </p>
      ) : (
        <InfluencerApplicationsTable applications={rows} />
      )}
    </div>
  )
}
