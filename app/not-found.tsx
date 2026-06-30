import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <div className="max-w-md space-y-4">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="text-sm text-muted-foreground">The page you requested does not exist.</p>
        <div className="flex justify-center gap-3">
          <Link href="/" className="text-sm font-medium text-primary hover:underline">
            Home
          </Link>
          <Link href="/admin" className="text-sm font-medium text-primary hover:underline">
            Admin
          </Link>
        </div>
      </div>
    </main>
  )
}
