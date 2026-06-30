import { NextResponse } from 'next/server'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { getUploadsDir } from '@/lib/upload-storage'

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
])

const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'video/x-msvideo',
])

const VIDEO_EXT = new Set(['.mp4', '.webm', '.mov', '.m4v'])

/** Max upload size for video (images stay unrestricted here; platform limits may still apply). */
const MAX_VIDEO_BYTES = 80 * 1024 * 1024

function extOf(file: File): string {
  return path.extname(file.name).toLowerCase()
}

function isAllowedImage(file: File): boolean {
  if (ALLOWED_IMAGE_TYPES.has(file.type)) return true
  const ext = extOf(file)
  if (ext === '.svg' && (!file.type || file.type === 'application/octet-stream')) {
    return true
  }
  return false
}

function isAllowedVideo(file: File): boolean {
  if (ALLOWED_VIDEO_TYPES.has(file.type)) return true
  const ext = extOf(file)
  if (VIDEO_EXT.has(ext) && (!file.type || file.type === 'application/octet-stream')) {
    return true
  }
  return false
}

function isVideoFile(file: File): boolean {
  return file.type.startsWith('video/') || VIDEO_EXT.has(extOf(file))
}

export async function POST(req: Request) {
  const form = await req.formData()
  const file = form.get('file')

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  if (!isAllowedImage(file) && !isAllowedVideo(file)) {
    return NextResponse.json(
      { error: 'Unsupported file type (images: jpeg, png, webp, gif, svg — videos: mp4, webm, mov)' },
      { status: 400 }
    )
  }

  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)

  if (isVideoFile(file) && buffer.byteLength > MAX_VIDEO_BYTES) {
    return NextResponse.json({ error: 'Video is too large (max 80 MB)' }, { status: 413 })
  }

  let ext = path.extname(file.name)
  if (!ext) {
    if (file.type === 'image/svg+xml') ext = '.svg'
    else if (file.type === 'video/webm') ext = '.webm'
    else if (file.type === 'video/quicktime') ext = '.mov'
    else if (file.type.startsWith('video/')) ext = '.mp4'
    else ext = '.jpg'
  }
  const safeExt = ext.replace(/[^a-zA-Z0-9.]/g, '') || '.jpg'
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${safeExt}`

  const uploadDir = getUploadsDir()
  await mkdir(uploadDir, { recursive: true })
  await writeFile(path.join(uploadDir, filename), buffer)

  return NextResponse.json({ url: `/uploads/${filename}` })
}
