'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  X,
  BookOpen,
  Download,
  Bookmark,
  Copy,
  Check,
  ShieldCheck,
  Lock,
  MapPin,
  Calendar,
  Building2,
  FileText,
  HardDrive,
  Tag,
  Quote,
  ExternalLink,
  Share2,
} from 'lucide-react';
import { BOOK_TYPES, RIGHTS_META, canBookExposePdf } from '@/lib/rights';
import { getSmartLegalSources } from '@/lib/externalSources';
import { generateCitations, type BookCitations } from '@/lib/arabicSearch';
import type { Book, Department, Era } from '@/types/catalog';

interface BookDetailModalProps {
  book: Book | null;
  allBooks: Book[];
  departments: Department[];
  eras: Era[];
  isSaved: boolean;
  onToggleSave: (bookId: string) => void;
  onClose: () => void;
  onOpenReader: (book: Book) => void;
  onSelectBook: (book: Book) => void;
  onOpenDmca?: () => void;
}

export default function BookDetailModal({
  book,
  allBooks,
  departments,
  eras,
  isSaved,
  onToggleSave,
  onClose,
  onOpenReader,
  onSelectBook,
  onOpenDmca,
}: BookDetailModalProps) {
  const [citeStyle, setCiteStyle] = useState<keyof BookCitations>('arabic');
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!book) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [book, onClose]);

  if (!book) return null;

  const dept = departments.find((d) => d.id === book.departmentId);
  const era = eras.find((e) => e.id === book.eraId);
  const rights = RIGHTS_META[book.rights] ?? RIGHTS_META.catalog_only;
  const canRead = canBookExposePdf(book) && Boolean(book.readUrl);
  const citations = generateCitations(book);

  const relatedBooks = allBooks
    .filter(
      (b) =>
        b.id !== book.id &&
        (b.departmentId === book.departmentId || b.eraId === book.eraId)
    )
    .slice(0, 4);

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citations[citeStyle]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleShareLink = async () => {
    const shareUrl = `${window.location.origin}/?book=${encodeURIComponent(book.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={book.titleAr || book.title}
        className="thin-scroll relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-stone-200 bg-[#fffdf9] shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/80 bg-[#fffdf9]/95 px-5 py-3.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-400">
            <span className="rounded-full bg-amber-100 px-2.5 py-1 dark:bg-amber-950/70">
              {dept?.code} · {dept?.shortName}
            </span>
            <span className="text-stone-400">•</span>
            <span className="text-stone-600 dark:text-slate-300">
              {BOOK_TYPES[book.type] ?? 'كتاب'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/books/${book.id}`}
              className="hidden items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-amber-400 hover:text-amber-800 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              الصفحة الكاملة
            </Link>

            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-amber-400 hover:text-amber-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {linkCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  تم نسخ الرابط
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  مشاركة الرابط
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(book.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isSaved
                  ? 'border-amber-500 bg-amber-500 text-white'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? 'محفوظ' : 'حفظ'}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 text-stone-600 transition-colors hover:bg-stone-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-[230px_1fr]">
            {/* Cover Column */}
            <div className="flex flex-col items-center">
              <div className="w-52 overflow-hidden rounded-xl border border-stone-200 bg-stone-100 p-3 shadow-md sm:w-full dark:border-slate-700 dark:bg-slate-800">
                {book.coverUrl ? (
                  <img
                    src={book.coverUrl}
                    alt={book.titleAr || book.title}
                    className="book-cover-frame mx-auto w-full rounded-sm object-cover"
                  />
                ) : (
                  <div className="flex aspect-[3/4] items-center justify-center bg-[#13233a] p-4 text-center text-amber-200">
                    <span className="font-serif-ar">{book.title}</span>
                  </div>
                )}
              </div>

              {/* Quick Stats Box */}
              <div className="mt-4 grid w-full grid-cols-2 gap-2 text-center text-xs">
                <div className="rounded-xl border border-stone-200/80 bg-stone-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <FileText className="mx-auto mb-1 h-4 w-4 text-amber-700 dark:text-amber-400" />
                  <div className="font-bold text-stone-900 dark:text-white">{book.pages || '—'}</div>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400">صفحة</div>
                </div>
                <div className="rounded-xl border border-stone-200/80 bg-stone-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <HardDrive className="mx-auto mb-1 h-4 w-4 text-amber-700 dark:text-amber-400" />
                  <div className="font-bold text-stone-900 dark:text-white">
                    {canRead ? (
                      <span dir="ltr" className="inline-block">
                        {book.sizeMB} MB
                      </span>
                    ) : (
                      'فهرس'
                    )}
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400">
                    {canRead ? 'حجم التحميل' : 'بطاقة مرجعية'}
                  </div>
                </div>
              </div>
            </div>

            {/* Details Column */}
            <div className="flex min-w-0 flex-col">
              <div className="mb-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${rights.badgeClass}`}
                >
                  {canRead ? <ShieldCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  {rights.label}
                </span>
              </div>

              <h2 className="font-serif-ar text-2xl font-bold leading-snug text-stone-900 sm:text-3xl dark:text-white">
                {book.titleAr || book.title}
              </h2>

              {book.titleAr && (
                <p className="mt-1 text-sm font-medium text-stone-500 dark:text-slate-400" dir="ltr">
                  {book.title}
                </p>
              )}

              <p className="mt-2 text-base font-semibold text-amber-900 dark:text-amber-300">
                {book.author}
              </p>

              {book.translator && (
                <p className="mt-1 text-xs font-semibold text-stone-600 dark:text-slate-300">
                  <span className="text-stone-400 dark:text-slate-400">ترجمة: </span>
                  {book.translator}
                </p>
              )}

              <p className="mt-4 leading-relaxed text-stone-700 dark:text-slate-300">
                {book.description}
              </p>

              {/* Metadata Grid */}
              <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-stone-200/90 bg-stone-50/80 p-4 text-xs sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-start gap-2 text-stone-700 dark:text-slate-300">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <div>
                    <span className="text-stone-500 dark:text-slate-400">سنة النشر: </span>
                    <span className="font-semibold">{book.year}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2 text-stone-700 dark:text-slate-300">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <div>
                    <span className="text-stone-500 dark:text-slate-400">الناشر: </span>
                    <span className="font-semibold">{book.publisher}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2 text-stone-700 dark:text-slate-300">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <div>
                    <span className="text-stone-500 dark:text-slate-400">العصر التاريخي: </span>
                    <span className="font-semibold">
                      {era?.name} ({era?.span})
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2 text-stone-700 dark:text-slate-300">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <div>
                    <span className="text-stone-500 dark:text-slate-400">المواقع الأثرية: </span>
                    <span className="font-semibold">{book.sites?.join('، ')}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons (Strict Hybrid Legal Guardrail) */}
              <div className="mt-6">
                {canRead && book.readUrl ? (
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenReader(book)}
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
                      {onOpenDmca && (
                        <button
                          type="button"
                          onClick={onOpenDmca}
                          className="text-xs font-bold text-amber-900 underline hover:text-amber-700 dark:text-amber-300"
                        >
                          سياسة الحقوق وDMCA
                        </button>
                      )}
                    </div>
                  </div>
                )}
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

              {/* Tags */}
              {book.tags?.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-stone-400" />
                  {book.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-stone-200 bg-stone-100/80 px-3 py-1 text-[11px] font-medium text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Related Books */}
          {relatedBooks.length > 0 && (
            <div className="mt-8 border-t border-stone-200 pt-6 dark:border-slate-800">
              <h3 className="mb-4 text-sm font-bold text-stone-800 dark:text-slate-200">
                مراجع ذات صلة في نفس القسم أو العصر
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {relatedBooks.map((rb) => (
                  <button
                    key={rb.id}
                    type="button"
                    onClick={() => onSelectBook(rb)}
                    className="flex items-center gap-2.5 rounded-xl border border-stone-200/80 bg-stone-50/70 p-2 text-right transition-colors hover:border-amber-400 hover:bg-amber-50/50 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-amber-500/60"
                  >
                    {rb.coverUrl && (
                      <img
                        src={rb.coverUrl}
                        alt={rb.titleAr || rb.title}
                        className="h-14 w-10 shrink-0 rounded object-cover shadow-sm"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="line-clamp-2 text-xs font-bold text-stone-900 dark:text-slate-100">
                        {rb.titleAr || rb.title}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-stone-500 dark:text-slate-400">
                        {rb.author}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
