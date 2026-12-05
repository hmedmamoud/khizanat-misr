import React, { useEffect } from 'react';
import { X, Download, ExternalLink, FileText, BookOpen } from 'lucide-react';
import { RIGHTS_META } from '../data/taxonomy';
import { getBookPdfUrl } from './BookDetailModal';

export default function PdfReaderModal({ book, onClose }) {
  useEffect(() => {
    if (!book) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [book, onClose]);

  if (!book) return null;

  const rights = RIGHTS_META[book.rights] || RIGHTS_META.catalog_only;
  const pdfUrl = getBookPdfUrl(book.id, false);
  const downloadUrl = getBookPdfUrl(book.id, true);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`قراءة ${book.titleAr || book.title}`}
      className="fixed inset-0 z-[60] flex flex-col bg-slate-950/95 backdrop-blur-md"
    >
      {/* Reader Header */}
      <header className="flex items-center justify-between gap-4 border-b border-slate-800 bg-[#0f1b2d] px-4 py-3 text-white sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-serif-ar truncate text-base font-bold text-amber-50 sm:text-lg">
              {book.titleAr || book.title}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="truncate">{book.author}</span>
              <span>•</span>
              <span className="inline-flex shrink-0 items-center gap-1">
                <FileText className="h-3 w-3" />
                {book.pages} صفحة ({book.sizeMB} MB)
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={pdfUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500 hover:text-amber-300"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">فتح في نافذة جديدة</span>
            <span className="sm:hidden">فتح</span>
          </a>

          {rights.canPublicRead && (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
            >
              <Download className="h-3.5 w-3.5" />
              تحميل
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 transition-colors hover:bg-rose-600 hover:border-rose-600 hover:text-white"
            aria-label="إغلاق القارئ"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Embedded Streamed PDF Viewer */}
      <div className="relative flex-1 bg-slate-900">
        <iframe
          src={`${pdfUrl}#view=FitH`}
          title={book.title}
          className="h-full w-full border-0"
        />
      </div>
    </div>
  );
}
