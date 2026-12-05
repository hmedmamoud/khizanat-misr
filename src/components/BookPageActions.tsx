'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Download,
  Bookmark,
  Copy,
  Check,
  Quote,
  ExternalLink,
  Share2,
} from 'lucide-react';
import { RIGHTS_META, canBookExposePdf } from '@/lib/rights';
import { getSmartLegalSources } from '@/lib/externalSources';
import { generateCitations, type BookCitations } from '@/lib/arabicSearch';
import {
  getClientSession,
  persistCloudShelfToggle,
  readLocalShelf,
  syncUserShelfFromCloud,
  writeLocalShelf,
  type ClientSessionState,
} from '@/lib/shelves';
import PdfReaderModal from '@/components/PdfReaderModal';
import ShelfToast, { type ToastMessage } from '@/components/ShelfToast';
import type { Book } from '@/types/catalog';

interface BookPageActionsProps {
  book: Book;
}

export default function BookPageActions({ book }: BookPageActionsProps) {
  const [citeStyle, setCiteStyle] = useState<keyof BookCitations>('arabic');
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [session, setSession] = useState<ClientSessionState | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const rights = RIGHTS_META[book.rights] ?? RIGHTS_META.catalog_only;
  const canRead = canBookExposePdf(book) && Boolean(book.readUrl);
  const citations = generateCitations(book);

  useEffect(() => {
    let active = true;
    const localShelf = readLocalShelf();
    if (localShelf) {
      setIsSaved(localShelf.includes(book.id));
    }

    void (async () => {
      const current = await getClientSession();
      if (!active || !current) return;
      setSession(current);
      try {
        const synced = await syncUserShelfFromCloud(current.userId, localShelf);
        if (active) setIsSaved(synced.includes(book.id));
      } catch {
        // Keep local state
      }
    })();

    return () => {
      active = false;
    };
  }, [book.id]);

  const toggleSave = () => {
    const current = readLocalShelf() ?? [];
    const shouldSave = !isSaved;
    const next = shouldSave
      ? current.includes(book.id)
        ? current
        : [...current, book.id]
      : current.filter((id) => id !== book.id);
    writeLocalShelf(next);
    setIsSaved(shouldSave);

    const toastId = Date.now();
    setToast({
      id: toastId,
      action: shouldSave ? 'added' : 'removed',
      text: shouldSave ? 'تمت الإضافة إلى رفّي الخاص' : 'تمت الإزالة من رفّي الخاص',
    });
    setTimeout(() => {
      setToast((prev) => (prev?.id === toastId ? null : prev));
    }, 4000);

    if (session) {
      void persistCloudShelfToggle(session.userId, book.id, shouldSave).catch(() => {
        // Keep local state if offline
      });
    }
  };

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citations[citeStyle]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <>
      {/* Primary Actions */}
      <div className="mt-6">
        {canRead && book.readUrl ? (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setReaderOpen(true)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#13233a] px-6 py-3 text-sm font-bold text-amber-50 shadow-md transition-all hover:bg-[#1d3454] sm:flex-none dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              <BookOpen className="h-4 w-4" />
              قراءة الكتاب الآن (القارئ المدمج)
            </button>
            {book.downloadUrl && (
              <a
                href={`/api/download/${encodeURIComponent(book.id)}`}
                onClick={() => {
                  setDownloading(true);
                  setTimeout(() => setDownloading(false), 3000);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-bold text-stone-800 transition-colors hover:border-amber-500 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Download
                  className={`h-4 w-4 ${downloading ? 'animate-bounce text-amber-600' : ''}`}
                />
                {downloading ? (
                  'جارٍ بدء التحميل المباشر...'
                ) : (
                  <span>
                    تحميل مباشر PDF (
                    <span dir="ltr" className="inline-block">
                      {book.sizeMB} MB
                    </span>
                    )
                  </span>
                )}
              </a>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-4 dark:border-amber-800/70 dark:bg-amber-950/30">
            <p className="text-xs leading-relaxed text-amber-950 dark:text-amber-200">
              <strong>حفظاً لحقوق الملكية الفكرية:</strong> {rights.description}
            </p>
            <p className="mt-2.5 text-[11px] font-bold text-stone-700 dark:text-slate-300">
              مصادر رسمية للوصول إلى هذا المرجع أو شرائه:
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {getSmartLegalSources(book).map((source) => (
                <a
                  key={source.id}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={
                    source.primary
                      ? 'inline-flex items-center gap-1.5 rounded-xl bg-[#13233a] px-3.5 py-2 text-xs font-bold text-amber-50 transition-colors hover:bg-[#1d3454] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400'
                      : 'inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 transition-colors hover:border-amber-500 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-500'
                  }
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  {source.label}
                </a>
              ))}
              <Link
                href="/dmca"
                className="text-xs font-bold text-amber-900 underline hover:text-amber-700 dark:text-amber-300"
              >
                سياسة الحقوق وDMCA
              </Link>
            </div>
          </div>
        )}

        {/* Secondary Share & Save Actions */}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleShareLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition-colors hover:border-amber-400 hover:text-amber-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {linkCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                تم نسخ رابط الصفحة
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                نسخ رابط الصفحة
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleSave}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              isSaved
                ? 'border-amber-500 bg-amber-500 text-white'
                : 'border-stone-200 bg-white text-stone-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
            {isSaved ? 'محفوظ في رفي' : 'حفظ في رفي الخاص'}
          </button>
        </div>
      </div>

      {/* Academic Citation Generator */}
      <div className="mt-6 rounded-2xl border border-stone-200 bg-stone-50/90 p-4 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800 dark:text-slate-200">
            <Quote className="h-4 w-4 text-amber-700 dark:text-amber-400" />
            توثيق المرجع الأكاديمي الجاهز
          </div>
          <div className="flex gap-1">
            {(
              [
                { id: 'arabic', label: 'توثيق عربي' },
                { id: 'apa', label: 'APA' },
                { id: 'chicago', label: 'Chicago' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setCiteStyle(s.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  citeStyle === s.id
                    ? 'bg-amber-700 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'bg-white text-stone-600 hover:bg-stone-200/70 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-start justify-between gap-3 rounded-xl border border-stone-200/80 bg-white p-3 text-xs leading-relaxed text-stone-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <p
            dir={book.language !== 'ar' && citeStyle !== 'arabic' ? 'ltr' : 'rtl'}
            className="flex-1"
          >
            {citations[citeStyle]}
          </p>
          <button
            type="button"
            onClick={handleCopyCitation}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 transition-colors hover:border-amber-400 hover:text-amber-800 dark:border-slate-700 dark:text-slate-200"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                تم النسخ
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                نسخ
              </>
            )}
          </button>
        </div>
      </div>

      <PdfReaderModal book={readerOpen ? book : null} onClose={() => setReaderOpen(false)} />
      <ShelfToast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
