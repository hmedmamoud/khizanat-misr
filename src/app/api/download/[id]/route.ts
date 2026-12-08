import { NextResponse } from 'next/server';
import { getAuthorizedDownloadTarget, getBookById } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Branded same-origin download endpoint (`/api/download/[id]`).
 * - Enforces legal authorization via `canBookExposePdf`.
 * - Resolves GitHub Releases' redirect server-side so visitors download
 *   directly from the anonymous `release-assets.githubusercontent.com` CDN
 *   without ever exposing the personal GitHub username in public HTML or URLs.
 */
export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const target = await getAuthorizedDownloadTarget(id);

  if (!target) {
    const exists = await getBookById(id);
    if (!exists) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }
    return NextResponse.json(
      { error: 'This record is catalog-only and not authorized for PDF download.' },
      { status: 403 }
    );
  }

  const { book, upstreamUrl } = target;

  // For public institutional Open Access hosts (e.g. ISAC AWS S3, Archive.org) that do not
  // contain personal usernames, redirect directly so Vercel consumes 0 KB bandwidth.
  if (!upstreamUrl.toLowerCase().includes('github.com/')) {
    return NextResponse.redirect(upstreamUrl, {
      status: 302,
      headers: {
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': 'KhizanatMisr/2.0',
      },
    });

    const location = upstream.headers.get('location');
    if (upstream.status >= 300 && upstream.status < 400 && location) {
      return NextResponse.redirect(location, {
        status: 302,
        headers: {
          'Cache-Control': 'private, no-store',
        },
      });
    }

    if (upstream.ok && upstream.body) {
      const headers = new Headers();
      headers.set('Content-Type', upstream.headers.get('content-type') || 'application/pdf');
      headers.set('Content-Disposition', `attachment; filename="${book.id}.pdf"`);
      const contentLength = upstream.headers.get('content-length');
      if (contentLength) headers.set('Content-Length', contentLength);
      headers.set('Cache-Control', 'private, no-store');
      return new NextResponse(upstream.body, { status: 200, headers });
    }

    return NextResponse.json(
      { error: 'Unable to resolve download asset at this time.' },
      { status: 502 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Download service temporarily unavailable.' },
      { status: 502 }
    );
  }
}
