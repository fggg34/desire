/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  /** If `public/uploads` is not served by the host, fall back to the API route (see `app/api/uploads/[...path]/route.ts`). */
  async rewrites() {
    return {
      afterFiles: [
        { source: '/uploads/:path*', destination: '/api/uploads/:path*' },
      ],
    }
  },
  /** Avoid stale HTML caching admin routes (prevents ChunkLoadError after deploy when chunk hashes change). */
  async headers() {
    return [
      {
        source: '/admin/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-cache, no-store, must-revalidate',
          },
        ],
      },
    ]
  },
}

export default nextConfig
