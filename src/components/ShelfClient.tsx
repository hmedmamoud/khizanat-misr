'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bookmark, Trash2, BookOpen, User } from 'lucide-react';
import BookCard from '@/components/BookCard';
import BookDetailModal from '@/components/BookDetailModal';
import PdfReaderModal from '@/components/PdfReaderModal';
import BrandLogo from '@/components/BrandLogo';
import {
  getClientSession,
  persistCloudShelfToggle,
  readLocalShelf,
  syncUserShelfFromCloud,
  writeLocalShelf,
  type ClientSessionState,
} from '@/lib/shelves';
import type { Book, Department, Era } from '@/types/catalog';

interface ShelfClientProps {
  books: Book[];
  departments: Department[];
  eras: Era[];
}

export default function ShelfClient({ books, departments, eras }: ShelfClientProps) {
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [session, setSession] = useState<ClientSessionState | null>(null);
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [readerBook, setReaderBook] = useState<Book | null>(null);

  const departmentsById = useMemo(
    () => new Map(departments.map((d) => [d.id, d])),
    [departments]
  );
  const erasById = useMemo(() => new Map(eras.map((e) => [e.id, e])), [eras]);

  useEffect(() => {
    let active = true;
    const validIds = new Set(books.map((b) => b.id));
    const localShelf = (readLocalShelf() ?? []).filter((id) => validIds.has(id));
    setSavedIds(localShelf);
    setLoaded(true);

    void (async () => {
      const current = await getClientSession();
      if (!active || !current) return;
      setSession(current);
      try {
        const synced = await syncUserShelfFromCloud(current.userId, localShelf, validIds);
        if (active) setSavedIds(synced);
      } catch {
        // Keep local shelf gracefully
      }
    })();

    return () => {
      active = false;
    };
  }, [books]);

  const savedBooks = useMemo(() => {
    const set = new Set(savedIds);
    return books.filter((b) => set.has(b.id));
  }, [books, savedIds]);

  const toggleSave = (bookId: string) => {
    const shouldSave = !savedIds.includes(bookId);
    const next = shouldSave
      ? [...savedIds, bookId]
      : savedIds.filter((id) => id !== bookId);
    setSavedIds(next);
    writeLocalShelf(next);

    if (session) {
      void persistCloudShelfToggle(session.userId, bookId, shouldSave).catch(() => {
        // Keep local state if offline
      });
    }
  };

  const clearShelf = () => {
    const previous = [...savedIds];
    setSavedIds([]);
    writeLocalShelf([]);
    if (session) {
      previous.forEach((bookId) => {
        void persistCloudShelfToggle(session.userId, bookId, false).catch(() => {});
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F3EA] text-stone-900 dark:bg-[#0C1320] dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#F7F3EA]/92 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0C1320]/92">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 transition-colors hover:border-amber-500 sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              الفهرس
            </Link>
          </div>

          <Link
            href="/auth"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <User className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
            {session ? session.displayName || session.email.split('@')[0] : 'مزامنة بحسابي'}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-stone-200/90 bg-[#FFFDF9] p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#13233a] text-amber-400 dark:bg-amber-500 dark:text-slate-950">
              <Bookmark className="h-5 w-5 fill-current" />
            </div>
            <div>
              <h1 className="font-serif-ar text-2xl font-extrabold text-[#13233a] dark:text-white">
                رفّي الخاص ({savedBooks.length})
              </h1>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                {session
                  ? 'مُزامَن تلقائياً مع حسابك عبر جميع أجهزتك.'
                  : 'محفوظ محلياً في متصفحك — ويمكنك تسجيل الدخول اختيارياً لمزامنته عبر أجهزتك.'}
              </p>
            </div>
          </div>

          {savedBooks.length > 0 && (
            <button
              type="button"
              onClick={clearShelf}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              إفراغ الرف
            </button>
          )}
        </div>

        {!loaded ? (
          <div className="py-16 text-center text-sm text-stone-500 dark:text-slate-400">
            جارٍ تحميل رفّك الخاص...
          </div>
        ) : savedBooks.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-[#FFFDF9] px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/60">
            <Bookmark className="mx-auto mb-3 h-10 w-10 text-stone-400" />
            <h2 className="font-serif-ar text-xl font-bold text-stone-900 dark:text-white">
              رفّك الخاص فارغ حالياً
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-stone-500 dark:text-slate-400">
              اضغط على أيقونة الحفظ على أي كتاب في المكتبة لإضافته هنا والرجوع إليه بسرعة وقتما تشاء.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#13233a] px-5 py-2.5 text-xs font-bold text-amber-50 hover:bg-[#1d3454] dark:bg-amber-500 dark:text-slate-950"
            >
              <BookOpen className="h-4 w-4" />
              تصفح المكتبة الآن
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {savedBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                department={departmentsById.get(book.departmentId)}
                isSaved={true}
                onToggleSave={toggleSave}
                onSelect={setActiveBook}
              />
            ))}
          </div>
        )}
      </main>

      <BookDetailModal
        book={activeBook}
        allBooks={books}
        departments={departments}
        eras={eras}
        isSaved={activeBook ? savedIds.includes(activeBook.id) : false}
        onToggleSave={toggleSave}
        onClose={() => setActiveBook(null)}
        onOpenReader={(b) => setReaderBook(b)}
        onSelectBook={(b) => setActiveBook(b)}
      />

      <PdfReaderModal book={readerBook} onClose={() => setReaderBook(null)} />
    </div>
  );
}
