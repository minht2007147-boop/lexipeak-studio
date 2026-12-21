import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MiB max per HTTP 206 response
const SAFE_FILENAME_RE = /^[a-zA-Z0-9._-]+\.(mp3|m4a|wav|ogg)$/i;

const MIME_MAP: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

function resolveAudioPath(rawFilename: string): { filePath: string; mimeType: string } | null {
  const safeName = path.basename(decodeURIComponent(rawFilename || ''));
  if (!SAFE_FILENAME_RE.test(safeName)) {
    return null;
  }

  const ext = path.extname(safeName).toLowerCase();
  const mimeType = MIME_MAP[ext] || 'audio/mpeg';

  const candidates = [
    path.join(process.cwd(), 'public', 'audio', safeName),
    path.join(process.cwd(), '..', '..', 'public', 'audio', safeName),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const stat = fs.statSync(candidate);
      if (stat.isFile()) {
        return { filePath: candidate, mimeType };
      }
    }
  }

  return null;
}

export async function HEAD(
  _req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const resolved = resolveAudioPath(filename);
  if (!resolved) {
    return new NextResponse(null, { status: 404 });
  }
  const stat = fs.statSync(resolved.filePath);
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Content-Type': resolved.mimeType,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(stat.size),
      'Cache-Control': 'public, max-age=86400',
    },
  });
}

export async function GET(
  req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const resolved = resolveAudioPath(filename);
  if (!resolved) {
    return NextResponse.json({ error: 'Audio file not found' }, { status: 404 });
  }

  const { filePath, mimeType } = resolved;
  const stat = fs.statSync(filePath);
  const totalSize = stat.size;
  const rangeHeader = req.headers.get('range');

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (!match) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${totalSize}`,
          'Accept-Ranges': 'bytes',
        },
      });
    }

    const startStr = match[1];
    const endStr = match[2];

    let start: number;
    let requestedEnd: number | null;

    if (startStr === '' && endStr !== '') {
      // Suffix range: bytes=-500
      const suffix = parseInt(endStr, 10);
      if (!Number.isFinite(suffix) || suffix <= 0) {
        return new NextResponse(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${totalSize}` },
        });
      }
      start = Math.max(0, totalSize - suffix);
      requestedEnd = totalSize - 1;
    } else {
      start = startStr === '' ? 0 : parseInt(startStr, 10);
      requestedEnd = endStr === '' ? null : parseInt(endStr, 10);
    }

    if (!Number.isFinite(start) || start < 0 || start >= totalSize) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${totalSize}`,
          'Accept-Ranges': 'bytes',
        },
      });
    }

    const maxEnd = start + MAX_CHUNK_BYTES - 1;
    const end = Math.min(
      requestedEnd !== null && Number.isFinite(requestedEnd) ? requestedEnd : maxEnd,
      maxEnd,
      totalSize - 1
    );

    if (end < start) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${totalSize}`,
          'Accept-Ranges': 'bytes',
        },
      });
    }

    const nodeStream = fs.createReadStream(filePath, { start, end });
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;
    const chunkSize = end - start + 1;

    return new NextResponse(webStream, {
      status: 206,
      headers: {
        'Content-Type': mimeType,
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${end}/${totalSize}`,
        'Content-Length': String(chunkSize),
        'Cache-Control': 'public, max-age=86400',
      },
    });
  }

  // Non-range fallback: stream entire file
  const nodeStream = fs.createReadStream(filePath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream;
  return new NextResponse(webStream, {
    status: 200,
    headers: {
      'Content-Type': mimeType,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(totalSize),
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
