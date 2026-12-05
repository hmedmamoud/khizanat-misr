'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Download,
  ExternalLink,
  FileText,
  BookOpen,
  ChevronRight,
  ChevronLeft,
  ZoomIn,
  ZoomOut,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { canBookExposePdf } from '@/lib/rights';
import type { Book } from '@/types/catalog';

interface PdfReaderModalProps {
  book: Book | null;
  onClose: () => void;
}

type PdfDocumentProxy = {
  numPages: number;
  getPage: (pageNumber: number) => Promise<{
    getViewport: (opts: { scale: number }) => { width: number; height: number };
    render: (opts: {
      canvasContext: CanvasRenderingContext2D;
      viewport: { width: number; height: number };
      canvas?: HTMLCanvasElement;
    }) => { promise: Promise<void>; cancel: () => void };
  }>;
  destroy: () => Promise<void>;
};

export default function PdfReaderModal({ book, onClose }: PdfReaderModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<PdfDocumentProxy | null>(null);

  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [zoom, setZoom] = useState(1);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [renderingPage, setRenderingPage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const authorized = Boolean(book && canBookExposePdf(book) && book.readUrl);

  // Load PDF document via same-origin Range-streaming endpoint using PDF.js
  useEffect(() => {
    if (!book || !authorized) return;

    let cancelled = false;
    setLoadingDoc(true);
    setErrorMsg(null);
    setNumPages(0);
    setPageNumber(1);
    setPageInput('1');
    setZoom(1);

    void (async () => {
      try {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const loadingTask = pdfjsLib.getDocument({
          url: `/api/read/${encodeURIComponent(book.id)}`,
          rangeChunkSize: 65536,
          disableAutoFetch: true,
          disableStream: true,
        });

        const doc = (await loadingTask.promise) as unknown as PdfDocumentProxy;
        if (cancelled) {
          void doc.destroy();
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
      } catch {
        if (!cancelled) {
          setErrorMsg('تعذّر تحميل صفحات الكتاب في القارئ المدمج حالياً.');
        }
      } finally {
        if (!cancelled) {
          setLoadingDoc(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (pdfDocRef.current) {
        void pdfDocRef.current.destroy();
        pdfDocRef.current = null;
      }
    };
  }, [book?.id, authorized]);

  // Render active page onto high-DPI canvas sized to viewport width
  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!doc || !canvas || !container || numPages === 0) return;

    let cancelled = false;
    let renderTask: { promise: Promise<void>; cancel: () => void } | null = null;
    setRenderingPage(true);

    void (async () => {
      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const availableWidth = Math.max(280, Math.min(container.clientWidth - 24, 920));
        const fitScale = availableWidth / baseViewport.width;
        const effectiveScale = fitScale * zoom;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const viewport = page.getViewport({ scale: effectiveScale * dpr });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        renderTask = page.render({ canvasContext: ctx, viewport, canvas });
        await renderTask.promise;
      } catch (err: unknown) {
        if (
          !cancelled &&
          !(err && typeof err === 'object' && 'name' in err && err.name === 'RenderingCancelledException')
        ) {
          setErrorMsg('حدث خطأ أثناء عرض هذه الصفحة.');
        }
      } finally {
        if (!cancelled) {
          setRenderingPage(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pageNumber, zoom, numPages]);

  // Keyboard navigation (Escape, ArrowRight/Left)
  useEffect(() => {
    if (!book) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && pageNumber < numPages) {
        const next = pageNumber + 1;
        setPageNumber(next);
        setPageInput(String(next));
      }
      if (e.key === 'ArrowRight' && pageNumber > 1) {
        const prev = pageNumber - 1;
        setPageNumber(prev);
        setPageInput(String(prev));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [book, onClose, pageNumber, numPages]);

  if (!book || !authorized || !book.readUrl) return null;

  const goToPage = (target: number) => {
    if (numPages <= 0) return;
    const clamped = Math.max(1, Math.min(numPages, target));
    setPageNumber(clamped);
    setPageInput(String(clamped));
    containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`قراءة ${book.titleAr || book.title}`}
      className="fixed inset-0 z-[60] flex flex-col bg-slate-950/95 backdrop-blur-md"
    >
      {/* Reader Header */}
      <header className="flex items-center justify-between gap-2 border-b border-slate-800 bg-[#0f1b2d] px-3 py-2.5 text-white sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 sm:h-9 sm:w-9">
            <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-serif-ar truncate text-sm font-bold text-amber-50 sm:text-base">
              {book.titleAr || book.title}
            </h3>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span className="truncate">{book.author}</span>
              <span>•</span>
              <span className="inline-flex shrink-0 items-center gap-1">
                <FileText className="h-3 w-3" />
                <span dir="ltr" className="inline-block">
                  {book.sizeMB} MB
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <a
            href={book.readUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500 hover:text-amber-300 sm:inline-flex"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            فتح في نافذة جديدة
          </a>

          {book.downloadUrl && (
            <a
              href={`/api/download/${encodeURIComponent(book.id)}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">تحميل مباشر</span>
              <span className="sm:hidden">تحميل</span>
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 transition-colors hover:border-rose-600 hover:bg-rose-600 hover:text-white sm:h-9 sm:w-9"
            aria-label="إغلاق القارئ"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </header>

      {/* PDF.js Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-3 py-2 text-xs text-slate-200 sm:px-6">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pageNumber <= 1 || loadingDoc}
            onClick={() => goToPage(pageNumber - 1)}
            aria-label="الصفحة السابقة"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 font-semibold text-slate-200 transition-colors hover:border-amber-500 disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
            <span className="hidden sm:inline">السابقة</span>
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number.parseInt(pageInput, 10);
              if (Number.isFinite(parsed)) goToPage(parsed);
            }}
            className="flex items-center gap-1.5 px-1"
          >
            <span className="text-slate-400">صفحة</span>
            <input
              type="number"
              min={1}
              max={numPages || 1}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={() => {
                const parsed = Number.parseInt(pageInput, 10);
                if (Number.isFinite(parsed)) goToPage(parsed);
                else setPageInput(String(pageNumber));
              }}
              dir="ltr"
              className="w-14 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-center font-bold text-amber-300 outline-none focus:border-amber-500"
            />
            <span className="text-slate-400">من {numPages || '—'}</span>
          </form>

          <button
            type="button"
            disabled={pageNumber >= numPages || loadingDoc}
            onClick={() => goToPage(pageNumber + 1)}
            aria-label="الصفحة التالية"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 font-semibold text-slate-200 transition-colors hover:border-amber-500 disabled:opacity-40"
          >
            <span className="hidden sm:inline">التالية</span>
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(2))))}
            aria-label="تصغير"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:border-amber-500"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span dir="ltr" className="w-12 text-center font-bold text-slate-300">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))))}
            aria-label="تكبير"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:border-amber-500"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div
        ref={containerRef}
        className="relative flex flex-1 flex-col items-center overflow-auto bg-slate-900 px-3 py-4"
      >
        {loadingDoc && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-slate-300">
            <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
            <p className="text-xs font-semibold">جارٍ تجهيز صفحات الكتاب...</p>
          </div>
        )}

        {errorMsg && !loadingDoc && (
          <div className="my-auto max-w-sm rounded-2xl border border-amber-500/40 bg-slate-950/90 p-6 text-center text-white">
            <AlertCircle className="mx-auto mb-3 h-8 w-8 text-amber-400" />
            <p className="text-sm font-bold text-amber-100">{errorMsg}</p>
            <p className="mt-1.5 text-xs text-slate-400">
              يمكنك فتح الكتاب مباشرة في متصفحك أو تحميله للقراءة بدون إنترنت.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <a
                href={book.readUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950"
              >
                <ExternalLink className="h-4 w-4" />
                فتح الكتاب في نافذة جديدة
              </a>
              {book.downloadUrl && (
                <a
                  href={`/api/download/${encodeURIComponent(book.id)}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200"
                >
                  <Download className="h-4 w-4 text-amber-400" />
                  تحميل مباشر PDF
                </a>
              )}
            </div>
          </div>
        )}

        {!loadingDoc && !errorMsg && (
          <div className="relative">
            {renderingPage && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-900/30">
                <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
              </div>
            )}
            <canvas
              ref={canvasRef}
              className="max-w-none rounded-lg bg-white shadow-2xl"
            />
          </div>
        )}
      </div>
    </div>
  );
}
