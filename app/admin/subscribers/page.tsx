import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 500

export default async function NewsletterSubscribersPage() {
  const rows = await prisma.newsletterSubscriber.findMany({
    orderBy: { createdAt: 'desc' },
    take: PAGE_SIZE,
  })
  return (
    <div className="max-w-5xl space-y-2">
      <h1 className="font-serif text-2xl font-semibold">Newsletter subscribers</h1>
      <p className="text-sm text-muted-foreground text-balance">
        Emails submitted through the site footer (and the same public API) are listed here, newest
        first. At most the latest {PAGE_SIZE} rows are shown; export from your database for a full
        list if needed.
      </p>
      <Card>
        <CardHeader>
          <CardTitle>Subscribers</CardTitle>
          <CardDescription>{rows.length} row{rows.length === 1 ? '' : 's'}</CardDescription>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sign-ups yet.</p>
          ) : (
            <div className="max-h-[min(70vh,32rem)] overflow-auto rounded border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Locale</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Date (UTC)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="max-w-[240px] break-all font-mono text-sm">{r.email}</TableCell>
                      <TableCell className="text-sm">{r.locale ?? '—'}</TableCell>
                      <TableCell className="text-sm">{r.source}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {r.createdAt.toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
