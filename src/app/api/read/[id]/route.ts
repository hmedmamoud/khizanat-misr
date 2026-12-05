import { NextResponse } from 'next/server';
import { getBookById } from '@/lib/catalog';
import { canBookExposePdf } from '@/lib/rights';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function handlePdfRangeRequest(request: Request, id: string, method: 'GET' | 'HEAD') {
  const book = await getBookById(id);

  if (!book) {
    return NextResponse.json({ error: 'Book not found' }, { status: 404 });
  }

  if (!canBookExposePdf(book) || !book.readUrl) {
    return NextResponse.json(
      { error: 'This record is catalog-only and not authorized for PDF reading.' },
      { status: 403 }
    );
  }

  const upstreamHeaders: Record<string, string> = {
    'User-Agent': 'KhizanatMisr/2.0',
  };
  const range = request.headers.get('range');
  if (range) {
    upstreamHeaders.Range = range;
  }

  try {
    const upstream = await fetch(book.readUrl, {
      method,
      headers: upstreamHeaders,
      redirect: 'follow',
    });

    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: `Upstream PDF returned HTTP ${upstream.status}` },
        { status: 502 }
      );
    }

    const headers = new Headers();
    headers.set('Content-Type', 'application/pdf');
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Encoding', 'identity');
    headers.set('Cache-Control', 'public, max-age=3600');

    const contentLength = upstream.headers.get('content-length');
    if (contentLength) headers.set('Content-Length', contentLength);

    const contentRange = upstream.headers.get('content-range');
    if (contentRange) headers.set('Content-Range', contentRange);

    if (method === 'HEAD') {
      return new NextResponse(null, { status: upstream.status, headers });
    }

    // For 206 Partial Content Range chunks (~64 KB), return exact byte buffer so
    // Next.js preserves Content-Length and never falls back to chunked encoding.
    if (upstream.status === 206) {
      const buf = await upstream.arrayBuffer();
      headers.set('Content-Length', String(buf.byteLength));
      return new NextResponse(buf, { status: 206, headers });
    }

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: 'PDF reader stream temporarily unavailable.' },
      { status: 502 }
    );
  }
}

export async function HEAD(request: Request, { params }: RouteContext) {
  const { id } = await params;
  return handlePdfRangeRequest(request, id, 'HEAD');
}

export async function GET(request: Request, { params }: RouteContext) {
  const { id } = await params;
  return handlePdfRangeRequest(request, id, 'GET');
}
