'use client';

import React from 'react';
import { Bookmark, BookOpen, FileText, ShieldCheck, Lock, Globe } from 'lucide-react';
import { BOOK_TYPES, LANGUAGE_LABELS, RIGHTS_META, canBookExposePdf } from '@/lib/rights';
import type { Book, Department } from '@/types/catalog';

interface BookCardProps {
  book: Book;
  department?: Department;
  isSaved: boolean;
  onToggleSave: (bookId: string) => void;
  onSelect: (book: Book) => void;
}

export default function BookCard({
  book,
  department,
  isSaved,
  onToggleSave,
  onSelect,
}: BookCardProps) {
  const rights = RIGHTS_META[book.rights] ?? RIGHTS_META.catalog_only;
  const canRead = canBookExposePdf(book) && Boolean(book.readUrl);

  return (
    <article
      onClick={() => onSelect(book)}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-[#fffdf9] transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/70 hover:shadow-xl hover:shadow-stone-900/10 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-amber-500/50 dark:hover:shadow-black/40"
    >
      {/* Cover Container */}
      <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-stone-200 to-stone-300 p-4 dark:from-slate-800 dark:to-slate-900">
        {book.coverUrl ? (
          <img
            src={book.coverUrl}
            alt={book.titleAr || book.title}
            loading="lazy"
            className="book-cover-frame h-full w-auto max-w-full rounded-sm object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center rounded border border-amber-500/30 bg-[#13233a] p-4 text-center text-amber-100">
            <BookOpen className="mb-2 h-8 w-8 text-amber-400" />
            <span className="font-serif-ar text-sm leading-relaxed">{book.title}</span>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-2.5 right-2.5 left-2.5 flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shadow-sm backdrop-blur-md ${rights.badgeClass}`}
          >
            {canRead ? (
              <ShieldCheck className="h-3 w-3 shrink-0" />
            ) : (
              <Lock className="h-3 w-3 shrink-0" />
            )}
            {rights.shortLabel}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(book.id);
            }}
            title={isSaved ? 'إزالة من رفي الخاص' : 'حفظ في رفي الخاص'}
            aria-label={isSaved ? 'إزالة من رفي الخاص' : 'حفظ في رفي الخاص'}
            className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
              isSaved
                ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                : 'border-white/60 bg-white/85 text-stone-700 hover:bg-amber-50 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:text-amber-400'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Language pill if foreign */}
        {book.language !== 'ar' && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-slate-900/85 px-2 py-0.5 text-[11px] font-semibold text-amber-200 backdrop-blur-sm">
            <Globe className="h-3 w-3" />
            {LANGUAGE_LABELS[book.language] ?? book.language.toUpperCase()}
          </span>
        )}
      </div>

      {/* Metadata Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-medium text-amber-800 dark:text-amber-400">
          <span className="truncate">{department?.shortName}</span>
          <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 text-stone-600 dark:bg-slate-800 dark:text-slate-300">
            {BOOK_TYPES[book.type] ?? 'كتاب'}
          </span>
        </div>

        <h3 className="font-serif-ar mb-1 line-clamp-2 text-lg font-bold leading-snug text-stone-900 transition-colors group-hover:text-amber-800 dark:text-stone-100 dark:group-hover:text-amber-300">
          {book.titleAr || book.title}
        </h3>

        {book.titleAr && (
          <p className="mb-1 line-clamp-1 text-xs text-stone-500 dark:text-slate-400" dir="ltr">
            {book.title}
          </p>
        )}

        <p className="line-clamp-1 text-xs font-medium text-stone-600 dark:text-slate-400">
          {book.author}
        </p>

        {book.translator ? (
          <p className="mt-0.5 mb-3 line-clamp-1 text-[11px] font-medium text-amber-800/90 dark:text-amber-400/90">
            ترجمة: {book.translator}
          </p>
        ) : (
          <div className="mb-3" />
        )}

        <div className="mt-auto flex items-center justify-between border-t border-stone-200/80 pt-3 text-xs text-stone-500 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <FileText className="h-3.5 w-3.5 text-amber-700/80 dark:text-amber-400/80" />
            {book.pages ? <bdi dir="rtl">{book.pages} صفحة</bdi> : 'PDF'}
          </span>
          <span>
            {canRead ? (
              <span dir="ltr" className="inline-block">
                {book.sizeMB} MB
              </span>
            ) : (
              'فهرس'
            )}
          </span>
          <span dir="ltr" className="inline-block">
            {book.year}
          </span>
        </div>
      </div>
    </article>
  );
}
