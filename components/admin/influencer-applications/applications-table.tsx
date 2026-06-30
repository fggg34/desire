'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  extractInstagramHandle,
  labelForAgeGroup,
  labelForCategory,
  labelForContentType,
  type InfluencerApplicationRecord,
  type InfluencerApplicationStatus,
} from '@/lib/influencer-application'

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

function statusBadge(status: InfluencerApplicationStatus) {
  if (status === 'approved') {
    return <Badge className="bg-emerald-600 hover:bg-emerald-600">Approved</Badge>
  }
  if (status === 'rejected') {
    return <Badge variant="destructive">Rejected</Badge>
  }
  return <Badge variant="secondary">Pending</Badge>
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-border/60 py-3 sm:grid-cols-[180px_1fr]">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{value || '—'}</dd>
    </div>
  )
}

export function InfluencerApplicationsTable({
  applications: initial,
}: {
  applications: InfluencerApplicationRecord[]
}) {
  const router = useRouter()
  const [applications, setApplications] = useState(initial)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    setApplications(initial)
  }, [initial])

  const expanded = applications.find((a) => a.id === expandedId) ?? null

  async function updateStatus(id: string, status: InfluencerApplicationStatus) {
    setBusyId(id)
    try {
      const res = await fetch(`/api/influencer-apply/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        alert(data.error || 'Could not update status')
        return
      }
      setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)))
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  async function deleteApplication(id: string) {
    setDeleting(true)
    try {
      const res = await fetch(`/api/influencer-apply/${id}`, { method: 'DELETE' })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        alert(data.error || 'Could not delete application')
        return
      }
      setApplications((prev) => prev.filter((a) => a.id !== id))
      setExpandedId((prev) => (prev === id ? null : prev))
      setDeleteOpen(false)
      router.refresh()
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Instagram</TableHead>
              <TableHead>Followers</TableHead>
              <TableHead>City</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {applications.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  No applications yet.
                </TableCell>
              </TableRow>
            ) : (
              applications.map((app) => (
                <TableRow
                  key={app.id}
                  className="cursor-pointer"
                  onClick={() => setExpandedId((prev) => (prev === app.id ? null : app.id))}
                >
                  <TableCell className="font-medium">{app.fullName}</TableCell>
                  <TableCell>{extractInstagramHandle(app.instagramUrl)}</TableCell>
                  <TableCell>{app.instagramFollowers ?? '—'}</TableCell>
                  <TableCell>{app.city ?? '—'}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatWhen(app.createdAt)}
                  </TableCell>
                  <TableCell>{statusBadge(app.status)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {expanded && (
        <div className="rounded-md border bg-card p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold">{expanded.fullName}</h2>
              <p className="text-sm text-muted-foreground">
                {extractInstagramHandle(expanded.instagramUrl)} · {formatWhen(expanded.createdAt)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={busyId === expanded.id}
                onClick={(e) => {
                  e.stopPropagation()
                  void updateStatus(expanded.id, 'approved')
                }}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={busyId === expanded.id}
                onClick={(e) => {
                  e.stopPropagation()
                  void updateStatus(expanded.id, 'rejected')
                }}
              >
                Reject
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busyId === expanded.id}
                onClick={(e) => {
                  e.stopPropagation()
                  void updateStatus(expanded.id, 'pending')
                }}
              >
                Mark as Pending
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={busyId === expanded.id || deleting}
                onClick={(e) => {
                  e.stopPropagation()
                  setDeleteOpen(true)
                }}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </div>

          <dl>
            <DetailRow label="Email" value={<a href={`mailto:${expanded.email}`}>{expanded.email}</a>} />
            <DetailRow label="Phone" value={expanded.phone} />
            <DetailRow label="City" value={expanded.city} />
            <DetailRow label="Age" value={expanded.age} />
            <DetailRow label="Profession" value={expanded.profession} />
            <DetailRow label="Instagram" value={expanded.instagramUrl} />
            <DetailRow label="TikTok" value={expanded.tiktokUrl} />
            <DetailRow label="YouTube" value={expanded.youtubeUrl} />
            <DetailRow label="Website" value={expanded.websiteUrl} />
            <DetailRow label="IG Followers" value={expanded.instagramFollowers} />
            <DetailRow label="IG Reels views" value={expanded.instagramReelsViews} />
            <DetailRow label="IG Story views" value={expanded.instagramStoryViews} />
            <DetailRow label="IG Avg likes" value={expanded.instagramAvgLikes} />
            <DetailRow label="IG Avg comments" value={expanded.instagramAvgComments} />
            <DetailRow label="TikTok Followers" value={expanded.tiktokFollowers} />
            <DetailRow label="TikTok Avg views" value={expanded.tiktokAvgViews} />
            <DetailRow label="TikTok Engagement" value={expanded.tiktokEngagement} />
            <DetailRow label="Female %" value={expanded.audienceFemalePct} />
            <DetailRow label="Male %" value={expanded.audienceMalePct} />
            <DetailRow
              label="Age groups"
              value={expanded.audienceAgeGroups.map(labelForAgeGroup).join(', ')}
            />
            <DetailRow label="Top countries" value={expanded.audienceTopCountries} />
            <DetailRow
              label="Content categories"
              value={expanded.contentCategories.map(labelForCategory).join(', ')}
            />
            <DetailRow label="Past brands" value={expanded.pastBrands} />
            <DetailRow label="Collab link 1" value={expanded.collabLink1} />
            <DetailRow label="Collab link 2" value={expanded.collabLink2} />
            <DetailRow label="Collab link 3" value={expanded.collabLink3} />
            <DetailRow
              label="Favorite perfumes"
              value={[expanded.perfume1, expanded.perfume2, expanded.perfume3].filter(Boolean).join(', ')}
            />
            <DetailRow
              label="PR Box willing"
              value={
                expanded.prBoxWilling === 'yes'
                  ? 'Po'
                  : expanded.prBoxWilling === 'no'
                    ? 'Jo'
                    : expanded.prBoxWilling
              }
            />
            <DetailRow
              label="Content types"
              value={expanded.contentTypes.map(labelForContentType).join(', ')}
            />
          </dl>

          {expanded.screenshotPaths.length > 0 && (
            <div className="mt-6">
              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Screenshots
              </p>
              <div className="flex flex-wrap gap-3">
                {expanded.screenshotPaths.map((src) => (
                  <a
                    key={src}
                    href={src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block overflow-hidden rounded border"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="Insight screenshot" className="h-24 w-24 object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {expanded && (
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete application?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes the PR Box application from{' '}
                <span className="font-medium text-foreground">{expanded.fullName}</span>, including
                any uploaded screenshots. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={(e) => {
                  e.preventDefault()
                  void deleteApplication(expanded.id)
                }}
              >
                {deleting ? 'Deleting…' : 'Delete application'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
