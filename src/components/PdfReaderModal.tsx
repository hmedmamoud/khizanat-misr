'use client';

import React, { useEffect, useState } from 'react';
import { X, Download, ExternalLink, FileText, BookOpen, Smartphone } from 'lucide-react';
import { canBookExposePdf } from '@/lib/rights';
import type { Book } from '@/types/catalog';

interface PdfReaderModalProps {
  book: Book | null;
  onClose: () => void;
}

export default function PdfReaderModal({ book, onClose }: PdfReaderModalProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [forceEmbedOnMobile, setForceEmbedOnMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const narrow = window.matchMedia('(max-width: 768px)').matches;
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      setIsMobile(narrow || coarse);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    setForceEmbedOnMobile(false);
  }, [book?.id]);

  useEffect(() => {
    if (!book) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [book, onClose]);

  if (!book || !canBookExposePdf(book) || !book.readUrl) return null;

  const showMobileNativeCard = isMobile && !forceEmbedOnMobile;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`قراءة ${book.titleAr || book.title}`}
      className="fixed inset-0 z-[60] flex flex-col bg-slate-950/95 backdrop-blur-md"
    >
      {/* Reader Header */}
      <header className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#0f1b2d] px-4 py-3 text-white sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-serif-ar truncate text-sm font-bold text-amber-50 sm:text-lg">
              {book.titleAr || book.title}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="truncate">{book.author}</span>
              <span>•</span>
              <span className="inline-flex shrink-0 items-center gap-1">
                <FileText className="h-3 w-3" />
                <bdi dir="rtl">{book.pages} صفحة</bdi>{' '}
                (<span dir="ltr" className="inline-block">{book.sizeMB} MB</span>)
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={book.readUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500 hover:text-amber-300"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">فتح في نافذة جديدة</span>
            <span className="sm:hidden">فتح</span>
          </a>

          {book.downloadUrl && (
            <a
              href={`/api/download/${encodeURIComponent(book.id)}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 sm:px-3.5"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">تحميل مباشر</span>
              <span className="sm:hidden">تحميل</span>
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 transition-colors hover:border-rose-600 hover:bg-rose-600 hover:text-white"
            aria-label="إغلاق القارئ"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Body: Native Mobile Reader Card vs Desktop Embedded PDF Viewer */}
      {showMobileNativeCard ? (
        <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-5 py-8 text-center text-white">
          {book.coverUrl && (
            <img
              src={book.coverUrl}
              alt={book.titleAr || book.title}
              className="mb-5 h-52 w-auto rounded-xl border border-amber-400/40 object-cover shadow-2xl"
            />
          )}

          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-300">
            <Smartphone className="h-3.5 w-3.5" />
            قراءة مهيّأة للهاتف المحمول
          </div>

          <h4 className="font-serif-ar max-w-sm text-xl font-bold text-amber-50">
            {book.titleAr || book.title}
          </h4>
          <p className="mt-1 text-xs text-slate-400">
            {book.author} • <bdi dir="rtl">{book.pages} صفحة</bdi> •{' '}
            <span dir="ltr" className="inline-block">
              {book.sizeMB} MB
            </span>
          </p>

          <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-300">
            لتجربة تصفح وتكبير سلسة على الهاتف بدون تقطّع، افتح الكتاب مباشرة في قارئ الهاتف
            الأصلي أو قم بتحميله للقراءة بدون إنترنت.
          </p>

          <div className="mt-6 flex w-full max-w-xs flex-col gap-3">
            <a
              href={book.readUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition-colors hover:bg-amber-400"
            >
              <ExternalLink className="h-4 w-4" />
              فتح الكتاب للقراءة بملء الشاشة
            </a>

            {book.downloadUrl && (
              <a
                href={`/api/download/${encodeURIComponent(book.id)}`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/90 px-5 py-3 text-sm font-bold text-slate-100 transition-colors hover:border-amber-500"
              >
                <Download className="h-4 w-4 text-amber-400" />
                <span>
                  تحميل مباشر PDF (
                  <span dir="ltr" className="inline-block">
                    {book.sizeMB} MB
                  </span>
                  )
                </span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setForceEmbedOnMobile(true)}
              className="mt-1 text-xs font-medium text-slate-400 underline hover:text-amber-300"
            >
              محاولة العرض المدمج داخل الصفحة
            </button>
          </div>
        </div>
      ) : (
        <div className="relative flex-1 bg-slate-900">
          <iframe
            src={`${book.readUrl}#view=FitH`}
            title={book.titleAr || book.title}
            className="h-full w-full border-0"
          />
        </div>
      )}
    </div>
  );
}
