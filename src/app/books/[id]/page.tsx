import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  FileText,
  HardDrive,
  Lock,
  MapPin,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import {
  getAllBookIds,
  getBookById,
  getCatalogSnapshot,
  getRelatedBooks,
} from '@/lib/catalog';
import { BOOK_TYPES, LANGUAGE_LABELS, RIGHTS_META, canBookExposePdf } from '@/lib/rights';
import BookPageActions from '@/components/BookPageActions';
import BrandLogo from '@/components/BrandLogo';

export const revalidate = 300;

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://khizanat-misr.vercel.app').replace(
  /\/$/,
  ''
);

export async function generateStaticParams() {
  const ids = await getAllBookIds();
  return ids.map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const book = await getBookById(id);

  if (!book) {
    return {
      title: 'المرجع غير موجود',
      robots: { index: false, follow: false },
    };
  }

  const displayTitle = book.titleAr || book.title;
  const desc = `${displayTitle} — تأليف ${book.author}. ${book.description}`;

  return {
    title: displayTitle,
    description: desc.slice(0, 160),
    alternates: {
      canonical: `/books/${book.id}`,
    },
    openGraph: {
      title: `${displayTitle} | خزانة مصر`,
      description: desc.slice(0, 200),
      type: 'book',
      locale: 'ar_EG',
      url: `/books/${book.id}`,
      images: book.coverUrl
        ? [
            {
              url: book.coverUrl,
              alt: displayTitle,
            },
          ]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${displayTitle} | خزانة مصر`,
      description: desc.slice(0, 160),
      images: book.coverUrl ? [book.coverUrl] : undefined,
    },
  };
}

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const book = await getBookById(id);

  if (!book) {
    notFound();
  }

  const [snapshot, relatedBooks] = await Promise.all([
    getCatalogSnapshot(),
    getRelatedBooks(book, 4),
  ]);

  const dept = snapshot.departments.find((d) => d.id === book.departmentId);
  const era = snapshot.eras.find((e) => e.id === book.eraId);
  const rights = RIGHTS_META[book.rights] ?? RIGHTS_META.catalog_only;
  const canRead = canBookExposePdf(book) && Boolean(book.readUrl);
  const displayTitle = book.titleAr || book.title;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: displayTitle,
    alternateName: book.titleAr ? book.title : undefined,
    author: {
      '@type': 'Person',
      name: book.author,
    },
    translator: book.translator
      ? {
          '@type': 'Person',
          name: book.translator,
        }
      : undefined,
    publisher: {
      '@type': 'Organization',
      name: book.publisher,
    },
    datePublished: book.year,
    inLanguage: book.language,
    numberOfPages: book.pages || undefined,
    description: book.description,
    image: book.coverUrl ? `${SITE_URL}${book.coverUrl}` : undefined,
    url: `${SITE_URL}/books/${book.id}`,
    isAccessibleForFree: canRead,
    keywords: book.tags.join(', '),
  };

  return (
    <div className="min-h-screen bg-[#f7f3ea] text-stone-900 dark:bg-[#0c1320] dark:text-stone-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Top Breadcrumb Header */}
      <header className="border-b border-stone-200/80 bg-[#f7f3ea]/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0c1320]/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 transition-colors hover:border-amber-500 hover:text-amber-900 sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              الفهرس
            </Link>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-400">
            <span className="rounded-full bg-amber-100 px-2.5 py-1 dark:bg-amber-950/70">
              {dept?.code} · {dept?.shortName}
            </span>
            <span className="hidden text-stone-400 sm:inline">•</span>
            <span className="hidden text-stone-600 sm:inline dark:text-slate-300">
              {BOOK_TYPES[book.type] ?? 'كتاب'}
            </span>
          </div>
        </div>
      </header>

      {/* Book Main Card */}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <article className="rounded-3xl border border-stone-200/90 bg-[#fffdf9] p-6 shadow-xl sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-[250px_1fr]">
            {/* Cover Column */}
            <div className="flex flex-col items-center">
              <div className="w-56 overflow-hidden rounded-xl border border-stone-200 bg-stone-100 p-3 shadow-md sm:w-full dark:border-slate-700 dark:bg-slate-800">
                <img
                  src={book.coverUrl}
                  alt={displayTitle}
                  className="book-cover-frame mx-auto w-full rounded-sm object-cover"
                />
              </div>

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

            {/* Metadata & Actions */}
            <div className="flex min-w-0 flex-col">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${rights.badgeClass}`}
                >
                  {canRead ? <ShieldCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  {rights.label}
                </span>
                <span className="rounded-full border border-stone-200 bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {LANGUAGE_LABELS[book.language] ?? book.language}
                </span>
              </div>

              <h1 className="font-serif-ar text-3xl font-bold leading-snug text-stone-900 sm:text-4xl dark:text-white">
                {displayTitle}
              </h1>

              {book.titleAr && (
                <p className="mt-1.5 text-sm font-medium text-stone-500 dark:text-slate-400" dir="ltr">
                  {book.title}
                </p>
              )}

              <p className="mt-2.5 text-lg font-semibold text-amber-900 dark:text-amber-300">
                {book.author}
              </p>

              {book.translator && (
                <p className="mt-1 text-sm font-semibold text-stone-600 dark:text-slate-300">
                  <span className="text-stone-400 dark:text-slate-400">ترجمة: </span>
                  {book.translator}
                </p>
              )}

              <p className="mt-4 leading-relaxed text-stone-700 dark:text-slate-300">
                {book.description}
              </p>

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
                    <span className="font-semibold">{book.sites.join('، ')}</span>
                  </div>
                </div>
              </div>

              <BookPageActions book={book} />

              {book.tags.length > 0 && (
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
            <section className="mt-10 border-t border-stone-200 pt-7 dark:border-slate-800">
              <h2 className="mb-4 text-sm font-bold text-stone-800 dark:text-slate-200">
                مراجع ذات صلة في نفس القسم أو العصر
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {relatedBooks.map((rb) => (
                  <Link
                    key={rb.id}
                    href={`/books/${rb.id}`}
                    className="flex items-center gap-2.5 rounded-xl border border-stone-200/80 bg-stone-50/70 p-2 text-right transition-colors hover:border-amber-400 hover:bg-amber-50/50 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-amber-500/60"
                  >
                    <img
                      src={rb.coverUrl}
                      alt={rb.titleAr || rb.title}
                      className="h-14 w-10 shrink-0 rounded object-cover shadow-sm"
                    />
                    <div className="min-w-0">
                      <div className="line-clamp-2 text-xs font-bold text-stone-900 dark:text-slate-100">
                        {rb.titleAr || rb.title}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-stone-500 dark:text-slate-400">
                        {rb.author}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>
      </main>
    </div>
  );
}
