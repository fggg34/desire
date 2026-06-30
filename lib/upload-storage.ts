import path from 'node:path'

/**
 * Directory where uploaded images are stored.
 * Default: `<cwd>/public/uploads` (served as `/uploads/...` or via `/api/uploads/...`).
 * On some hosts set `UPLOAD_DIR` to an absolute path that is writable (e.g. outside the deploy tmp dir).
 */
export function getUploadsDir(): string {
  const env = process.env.UPLOAD_DIR?.trim()
  if (env) {
    return path.resolve(env)
  }
  return path.join(process.cwd(), 'public', 'uploads')
}
