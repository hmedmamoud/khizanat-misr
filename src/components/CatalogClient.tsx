'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  Bookmark,
  Moon,
  Sun,
  SlidersHorizontal,
  X,
  Compass,
  Library,
  Clock,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  RotateCcw,
  ShieldCheck,
  Scale,
  Info,
  FileCheck2,
  BookMarked,
  User,
  Menu,
  Youtube,
  Mail,
} from 'lucide-react';
import { BOOK_TYPES, canBookExposePdf } from '@/lib/rights';
import { matchesBookQuery } from '@/lib/arabicSearch';
import {
  getClientSession,
  persistCloudShelfToggle,
  readLocalShelf,
  syncUserShelfFromCloud,
  writeLocalShelf,
  type ClientSessionState,
} from '@/lib/shelves';
import BookCard from '@/components/BookCard';
import BookDetailModal from '@/components/BookDetailModal';
import PdfReaderModal from '@/components/PdfReaderModal';
import { AboutModal, DmcaModal } from '@/components/LegalModals';
import ShelfToast, { type ToastMessage } from '@/components/ShelfToast';
import type { Book, CatalogSnapshot } from '@/types/catalog';

const QUICK_CHIPS = [
  'سليم حسن',
  'أحمد فخري',
  'جاردنر',
  'قاموس برلين',
  'أبو الهول',
  'أخناتون',
  'مسجد محمد علي',
  'الإسكندرية',
];

const DEFAULT_SHELF: string[] = [];

function BrandEmblem() {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="10"
        className="fill-[#13233a] dark:fill-amber-500"
      />
      <rect
        x="11"
        y="7"
        width="18"
        height="22"
        rx="9"
        fill="none"
        strokeWidth="2"
        className="stroke-amber-400 dark:stroke-slate-950"
      />
      <circle cx="20" cy="14" r="3.5" className="fill-amber-400 dark:fill-slate-950" />
      <path
        d="M15 21.5h10M13 31.5h14"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="stroke-amber-400 dark:stroke-slate-950"
      />
    </svg>
  );
}

interface CatalogClientProps {
  initialData: CatalogSnapshot;
}

export default function CatalogClient({ initialData }: CatalogClientProps) {
  const { departments, eras, books, readingPaths } = initialData;

  const [darkMode, setDarkMode] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(DEFAULT_SHELF);
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<ClientSessionState | null>(null);

  const [query, setQuery] = useState('');
  const [accessMode, setAccessMode] = useState<'all' | 'downloadable' | 'catalog'>('all');
  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedEra, setSelectedEra] = useState('all');
  const [selectedLang, setSelectedLang] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'oldest' | 'newest' | 'pages'>('featured');
  const [shelfOnly, setShelfOnly] = useState(false);
  const [activePathId, setActivePathId] = useState<string | null>(null);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [departmentsOpen, setDepartmentsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [readerBook, setReaderBook] = useState<Book | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [dmcaOpen, setDmcaOpen] = useState(false);

  // Hydrate theme, shelf, optional Supabase session, and Option-A deep-link strictly inside useEffect
  useEffect(() => {
    let active = true;
    const validIds = new Set(books.map((b) => b.id));
    let localShelf: string[] | null = null;

    try {
      const savedTheme = localStorage.getItem('khizanat_theme') === 'dark';
      setDarkMode(savedTheme);

      localShelf = readLocalShelf();
      if (localShelf) {
        setSavedIds(localShelf);
      }

      const params = new URLSearchParams(window.location.search);
      const bookId = params.get('book');
      if (bookId) {
        const found = books.find((b) => b.id === bookId);
        if (found) setActiveBook(found);
      }
    } catch {
      // Ignore storage/URL errors
    } finally {
      setHydrated(true);
    }

    // Optional cloud session + shelf sync (never blocks public browsing)
    void (async () => {
      const current = await getClientSession();
      if (!active || !current) return;
      setSession(current);
      try {
        const synced = await syncUserShelfFromCloud(current.userId, localShelf, validIds);
        if (active) setSavedIds(synced);
      } catch {
        // Keep local shelf gracefully if cloud sync fails
      }
    })();

    return () => {
      active = false;
    };
  }, [books]);

  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      try {
        localStorage.setItem('khizanat_theme', 'dark');
      } catch {
        // ignore
      }
    } else {
      root.classList.remove('dark');
      try {
        localStorage.setItem('khizanat_theme', 'light');
      } catch {
        // ignore
      }
    }
  }, [darkMode, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeLocalShelf(savedIds);
  }, [savedIds, hydrated]);

  // Keep Option-A URL query param (/?book=<id>) synchronized cleanly
  const openBook = (book: Book | null) => {
    setActiveBook(book);
    try {
      const url = new URL(window.location.href);
      if (book) {
        url.searchParams.set('book', book.id);
      } else {
        url.searchParams.delete('book');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  };

  const toggleSave = (bookId: string) => {
    const currentlySaved = savedIds.includes(bookId);
    const shouldSave = !currentlySaved;
    setSavedIds((prev) =>
      shouldSave
        ? prev.includes(bookId)
          ? prev
          : [...prev, bookId]
        : prev.filter((id) => id !== bookId)
    );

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
      void persistCloudShelfToggle(session.userId, bookId, shouldSave).catch(() => {
        // Local shelf remains intact if offline
      });
    }
  };

  const departmentsById = useMemo(
    () => new Map(departments.map((d) => [d.id, d])),
    [departments]
  );

  const downloadableBooks = useMemo(
    () => books.filter((b) => canBookExposePdf(b) && Boolean(b.readUrl)),
    [books]
  );
  const catalogOnlyBooks = useMemo(
    () => books.filter((b) => !(canBookExposePdf(b) && Boolean(b.readUrl))),
    [books]
  );

  const timelineEras = useMemo(
    () => [{ id: 'all', name: 'جميع العصور', span: 'كل الحقب', sortOrder: 0 }, ...eras],
    [eras]
  );

  const activePath = readingPaths.find((p) => p.id === activePathId) ?? null;

  const resetFilters = () => {
    setQuery('');
    setAccessMode('all');
    setSelectedDept('all');
    setSelectedEra('all');
    setSelectedLang('all');
    setSelectedType('all');
    setShelfOnly(false);
    setActivePathId(null);
  };

  const hasActiveFilters =
    query.trim() !== '' ||
    accessMode !== 'all' ||
    selectedDept !== 'all' ||
    selectedEra !== 'all' ||
    selectedLang !== 'all' ||
    selectedType !== 'all' ||
    shelfOnly ||
    activePathId !== null;

  const filteredBooks = useMemo(() => {
    let list = books.filter((book) => {
      const canRead = canBookExposePdf(book) && Boolean(book.readUrl);
      if (accessMode === 'downloadable' && !canRead) return false;
      if (accessMode === 'catalog' && canRead) return false;
      if (shelfOnly && !savedIds.includes(book.id)) return false;
      if (activePath && !activePath.bookIds.includes(book.id)) return false;
      if (selectedDept !== 'all' && book.departmentId !== selectedDept) return false;
      if (selectedEra !== 'all' && book.eraId !== selectedEra) return false;
      if (selectedLang === 'ar' && book.language !== 'ar') return false;
      if (selectedLang === 'foreign' && book.language === 'ar') return false;
      if (selectedType !== 'all' && book.type !== selectedType) return false;
      if (!matchesBookQuery(book, query)) return false;
      return true;
    });

    if (activePath) {
      list = [...list].sort(
        (a, b) => activePath.bookIds.indexOf(a.id) - activePath.bookIds.indexOf(b.id)
      );
    } else if (sortBy === 'featured') {
      list = [...list].sort((a, b) => {
        const aRead = Number(canBookExposePdf(a) && Boolean(a.readUrl));
        const bRead = Number(canBookExposePdf(b) && Boolean(b.readUrl));
        if (bRead !== aRead) return bRead - aRead;
        return Number(b.featured) - Number(a.featured);
      });
    } else if (sortBy === 'oldest') {
      list = [...list].sort(
        (a, b) => (parseInt(a.year, 10) || 9999) - (parseInt(b.year, 10) || 9999)
      );
    } else if (sortBy === 'newest') {
      list = [...list].sort(
        (a, b) => (parseInt(b.year, 10) || 0) - (parseInt(a.year, 10) || 0)
      );
    } else if (sortBy === 'pages') {
      list = [...list].sort((a, b) => (b.pages || 0) - (a.pages || 0));
    }

    return list;
  }, [
    books,
    query,
    accessMode,
    selectedDept,
    selectedEra,
    selectedLang,
    selectedType,
    sortBy,
    shelfOnly,
    savedIds,
    activePath,
  ]);

  const scrollToCatalog = () => {
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const openTimelineSection = () => {
    setTimelineOpen(true);
    requestAnimationFrame(() => {
      document.getElementById('timeline-section')?.scrollIntoView({ behavior: 'smooth' });
    });
  };

  const openDepartmentsSection = () => {
    setDepartmentsOpen(true);
    requestAnimationFrame(() => {
      document.getElementById('departments-section')?.scrollIntoView({ behavior: 'smooth' });
    });
  };

  const selectedEraName = useMemo(() => {
    if (selectedEra === 'all') return null;
    return eras.find((e) => e.id === selectedEra)?.name ?? null;
  }, [selectedEra, eras]);

  const selectedDeptName = useMemo(() => {
    if (selectedDept === 'all') return null;
    const dept = departmentsById.get(selectedDept);
    return dept?.shortName ?? dept?.name ?? null;
  }, [selectedDept, departmentsById]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f7f3ea] text-stone-900 transition-colors duration-300 dark:bg-[#0c1320] dark:text-stone-100">
      {/* Sticky Navbar */}
      <nav className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#f7f3ea]/92 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0c1320]/92">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={resetFilters}
            className="flex shrink-0 items-center gap-2.5 text-right"
          >
            <BrandEmblem />
            <div>
              <div className="font-serif-ar text-xl font-bold leading-none text-[#13233a] dark:text-amber-300">
                خزانة مصر
              </div>
              <div className="mt-1 hidden text-[11px] font-medium text-stone-500 sm:block dark:text-slate-400">
                المكتبة الرقمية للتاريخ والآثار المصرية
              </div>
            </div>
          </button>

          <div className="hidden items-center gap-5 whitespace-nowrap text-sm font-semibold text-stone-700 lg:flex dark:text-slate-300">
            <button
              type="button"
              onClick={openTimelineSection}
              className="transition-colors hover:text-amber-800 dark:hover:text-amber-300"
            >
              الخط الزمني
            </button>
            <button
              type="button"
              onClick={openDepartmentsSection}
              className="transition-colors hover:text-amber-800 dark:hover:text-amber-300"
            >
              الأقسام
            </button>
            <a
              href="#catalog-section"
              className="transition-colors hover:text-amber-800 dark:hover:text-amber-300"
            >
              الفهرس ({books.length})
            </a>
            <a
              href="#paths-section"
              className="transition-colors hover:text-amber-800 dark:hover:text-amber-300"
            >
              مسارات القراءة
            </a>
            <Link
              href="/shelf"
              className="transition-colors hover:text-amber-800 dark:hover:text-amber-300"
            >
              رفّي{hydrated && savedIds.length > 0 ? ` (${savedIds.length})` : ''}
            </Link>
            <Link
              href="/about"
              className="transition-colors hover:text-amber-800 dark:hover:text-amber-300"
            >
              عن المنصة
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDmcaOpen(true)}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-300/80 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100 md:inline-flex dark:border-emerald-700/70 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <Scale className="h-3.5 w-3.5" />
              الحقوق وDMCA
            </button>

            {session?.role === 'admin' && (
              <Link
                href="/admin"
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-400/80 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100 sm:inline-flex dark:border-amber-700/80 dark:bg-amber-950/50 dark:text-amber-300"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                الإدارة
              </Link>
            )}

            <Link
              href="/auth"
              title={session ? `حسابك: ${session.email}` : 'تسجيل الدخول (اختياري لمزامنة رفك)'}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-700 transition-colors hover:border-amber-400 sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <User className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              <span className="max-w-[90px] truncate">
                {session ? session.displayName || session.email.split('@')[0] : 'حسابي'}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="تبديل المظهر"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700 transition-colors hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-300"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="فتح القائمة"
              aria-expanded={mobileMenuOpen}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700 transition-colors hover:border-amber-400 lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-stone-200/80 bg-[#fffdf9] px-4 py-3 shadow-lg lg:hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-1 text-sm font-semibold text-stone-800 dark:text-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openTimelineSection();
                }}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-right hover:bg-amber-50 dark:hover:bg-slate-800"
              >
                <Clock className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                الخط الزمني لتاريخ مصر
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openDepartmentsSection();
                }}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-right hover:bg-amber-50 dark:hover:bg-slate-800"
              >
                <Library className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                الأقسام العلمية الثمانية
              </button>
              <a
                href="#catalog-section"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-amber-50 dark:hover:bg-slate-800"
              >
                <BookOpen className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                الفهرس ({books.length})
              </a>
              <a
                href="#paths-section"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-amber-50 dark:hover:bg-slate-800"
              >
                <Compass className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                مسارات القراءة
              </a>
              <Link
                href="/shelf"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-xl px-3 py-2.5 hover:bg-amber-50 dark:hover:bg-slate-800"
              >
                <span className="flex items-center gap-2">
                  <Bookmark className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                  رفّي الخاص
                </span>
                {hydrated && savedIds.length > 0 && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                    {savedIds.length}
                  </span>
                )}
              </Link>
              <div className="my-1 border-t border-stone-200/80 dark:border-slate-800" />
              <Link
                href="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-amber-50 dark:hover:bg-slate-800"
              >
                <User className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                {session ? `حسابي (${session.displayName || session.email.split('@')[0]})` : 'حسابي / تسجيل الدخول'}
              </Link>
              {session?.role === 'admin' && (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-amber-900 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-slate-800"
                >
                  <ShieldCheck className="h-4 w-4" />
                  لوحة الإدارة
                </Link>
              )}
              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-amber-50 dark:hover:bg-slate-800"
              >
                <Info className="h-4 w-4 text-stone-500 dark:text-slate-400" />
                عن المنصة
              </Link>
              <Link
                href="/dmca"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-emerald-900 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-slate-800"
              >
                <Scale className="h-4 w-4" />
                سياسة الحقوق وDMCA
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* Compact Hero Section */}
      <header className="egypt-pattern relative overflow-hidden border-b border-stone-200/80 dark:border-slate-800">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-amber-700 via-amber-400 to-[#13233a]" />
        <div className="mx-auto max-w-5xl px-4 py-6 text-center sm:px-6 sm:py-8">
          <h1 className="font-serif-ar text-3xl font-bold leading-tight text-[#13233a] sm:text-4xl md:text-5xl dark:text-amber-50">
            خزانة مصر للتاريخ والآثار
          </h1>

          <p className="mx-auto mt-2.5 max-w-2xl text-xs leading-relaxed text-stone-600 sm:text-sm dark:text-slate-300">
            منصة عربية متخصصة تجمع <strong>القراءة والتحميل المجاني</strong> لأمهات كتب الملكية
            العامة والمراجع المفتوحة، إلى جانب <strong>فهرس وتوثيق أكاديمي شامل</strong> لأبرز
            الكتب الحديثة والرسائل العلمية عبر جميع عصور مصر.
          </p>

          {/* Smart Search Bar */}
          <div className="mx-auto mt-5 max-w-2xl">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute right-4 h-5 w-5 text-amber-700 dark:text-amber-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActivePathId(null);
                }}
                placeholder="ابحث بالعنوان، المؤلف، الملك، الموقع الأثري (مثل: سليم حسن، الأقصر، هيروغليفي...)"
                className="w-full rounded-2xl border-2 border-stone-300/90 bg-white py-3.5 pr-12 pl-12 text-sm font-medium text-stone-900 shadow-md shadow-stone-900/5 outline-none transition-all placeholder:text-stone-400 focus:border-amber-600 focus:ring-4 focus:ring-amber-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-amber-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-4 rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Quick Search Chips */}
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
              <span className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                جرّب البحث:
              </span>
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setQuery(chip);
                    setActivePathId(null);
                    scrollToCatalog();
                  }}
                  className="rounded-full border border-stone-300/80 bg-white/90 px-2.5 py-0.5 text-xs font-medium text-stone-700 transition-colors hover:border-amber-500 hover:bg-amber-50 hover:text-amber-900 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-amber-500 dark:hover:text-amber-300"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Compact Inline Stats Bar */}
          <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-2xl border border-stone-200/90 bg-white/85 px-4 py-2 text-xs shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/75">
            {[
              { value: String(books.length), label: 'مرجعاً في الفهرس' },
              { value: String(downloadableBooks.length), label: 'متاحاً للقراءة والتحميل' },
              { value: String(catalogOnlyBooks.length), label: 'بطاقة فهرسة وتوثيق' },
              { value: String(departments.length), label: 'أقسام علمية' },
            ].map((stat, idx, arr) => (
              <React.Fragment key={stat.label}>
                <div className="inline-flex items-center gap-1.5">
                  <span className="font-extrabold text-[#13233a] dark:text-amber-400">
                    {stat.value}
                  </span>
                  <span className="font-medium text-stone-600 dark:text-slate-400">
                    {stat.label}
                  </span>
                </div>
                {idx < arr.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="hidden h-3.5 w-px bg-stone-300 sm:inline-block dark:bg-slate-700"
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6">
        {/* Catalog Section */}
        <section id="catalog-section" className="scroll-mt-20">
          {/* Collapsible Timeline & Departments Toggles */}
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTimelineOpen((v) => !v)}
              aria-expanded={timelineOpen}
              aria-controls="timeline-section"
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold transition-all ${
                timelineOpen || selectedEraName
                  ? 'border-amber-500/80 bg-amber-50/90 text-[#13233a] shadow-sm dark:border-amber-500/70 dark:bg-amber-950/40 dark:text-amber-200'
                  : 'border-stone-200/90 bg-[#fffdf9] text-stone-700 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <Clock className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              <span>تصفح عبر الخط الزمني</span>
              {selectedEraName && (
                <span className="rounded-full bg-[#13233a] px-2 py-0.5 text-[10px] font-bold text-amber-200 dark:bg-amber-500 dark:text-slate-950">
                  {selectedEraName}
                </span>
              )}
              <ChevronDown
                className={`h-4 w-4 text-stone-500 transition-transform duration-200 dark:text-slate-400 ${
                  timelineOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setDepartmentsOpen((v) => !v)}
              aria-expanded={departmentsOpen}
              aria-controls="departments-section"
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold transition-all ${
                departmentsOpen || selectedDeptName
                  ? 'border-amber-500/80 bg-amber-50/90 text-[#13233a] shadow-sm dark:border-amber-500/70 dark:bg-amber-950/40 dark:text-amber-200'
                  : 'border-stone-200/90 bg-[#fffdf9] text-stone-700 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <Library className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              <span>الأقسام العلمية الثمانية</span>
              {selectedDeptName && (
                <span className="rounded-full bg-[#13233a] px-2 py-0.5 text-[10px] font-bold text-amber-200 dark:bg-amber-500 dark:text-slate-950">
                  {selectedDeptName}
                </span>
              )}
              <ChevronDown
                className={`h-4 w-4 text-stone-500 transition-transform duration-200 dark:text-slate-400 ${
                  departmentsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {/* Collapsible Interactive Historical Timeline */}
          {timelineOpen && (
            <div
              id="timeline-section"
              className="mb-5 scroll-mt-24 rounded-2xl border border-stone-200/90 bg-[#fffdf9]/90 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70"
            >
              <div className="mb-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                  <h2 className="font-serif-ar text-lg font-bold text-[#13233a] dark:text-white">
                    الخط الزمني لتاريخ مصر
                  </h2>
                </div>
                {selectedEra !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedEra('all')}
                    className="text-xs font-bold text-amber-800 hover:underline dark:text-amber-400"
                  >
                    عرض كل العصور
                  </button>
                )}
              </div>

              <div className="thin-scroll flex gap-2.5 overflow-x-auto pb-1">
                {timelineEras.map((era) => {
                  const count =
                    era.id === 'all'
                      ? books.length
                      : books.filter((b) => b.eraId === era.id).length;
                  const active = selectedEra === era.id;

                  return (
                    <button
                      key={era.id}
                      type="button"
                      onClick={() => {
                        setSelectedEra(era.id);
                        setActivePathId(null);
                      }}
                      className={`group flex shrink-0 flex-col items-start rounded-2xl border px-3.5 py-2.5 text-right transition-all ${
                        active
                          ? 'border-[#13233a] bg-[#13233a] text-amber-50 shadow-md dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                          : 'border-stone-200/90 bg-[#fffdf9] text-stone-800 hover:border-amber-400 hover:bg-amber-50/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-amber-500/60'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-3">
                        <span className="text-xs font-bold">{era.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            active
                              ? 'bg-amber-400/25 text-amber-200 dark:bg-slate-950/20 dark:text-slate-950'
                              : 'bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {count}
                        </span>
                      </div>
                      <span
                        className={`mt-1 text-[11px] ${
                          active
                            ? 'text-amber-200/90 dark:text-slate-900/80'
                            : 'text-stone-500 dark:text-slate-400'
                        }`}
                      >
                        {era.span}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Collapsible 8 Core Departments */}
          {departmentsOpen && (
            <div
              id="departments-section"
              className="mb-5 scroll-mt-24 rounded-2xl border border-stone-200/90 bg-[#fffdf9]/90 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70"
            >
              <div className="mb-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Library className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                  <h2 className="font-serif-ar text-lg font-bold text-[#13233a] dark:text-white">
                    الأقسام العلمية الثمانية
                  </h2>
                </div>
                {selectedDept !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedDept('all')}
                    className="text-xs font-bold text-amber-800 hover:underline dark:text-amber-400"
                  >
                    عرض كل الأقسام
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {departments.map((dept) => {
                  const deptBooks = books.filter((b) => b.departmentId === dept.id);
                  const dlCount = deptBooks.filter(
                    (b) => canBookExposePdf(b) && Boolean(b.readUrl)
                  ).length;
                  const active = selectedDept === dept.id;
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => {
                        setSelectedDept(active ? 'all' : dept.id);
                        setActivePathId(null);
                      }}
                      className={`group relative overflow-hidden rounded-2xl border p-3.5 text-right transition-all ${
                        active
                          ? 'border-amber-600 bg-[#13233a] text-white shadow-lg dark:border-amber-400 dark:bg-slate-800'
                          : 'border-stone-200/90 bg-[#fffdf9] hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-amber-500/60'
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold ${
                            active
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                          }`}
                        >
                          {dept.code}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            active ? 'text-amber-200' : 'text-stone-500 dark:text-slate-400'
                          }`}
                        >
                          {deptBooks.length} مرجعاً ({dlCount} تحميل)
                        </span>
                      </div>
                      <h3
                        className={`font-serif-ar text-sm font-bold leading-snug ${
                          active ? 'text-amber-50' : 'text-stone-900 dark:text-slate-100'
                        }`}
                      >
                        {dept.name}
                      </h3>
                      <p
                        className={`mt-1 line-clamp-2 text-xs leading-relaxed ${
                          active ? 'text-slate-300' : 'text-stone-500 dark:text-slate-400'
                        }`}
                      >
                        {dept.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hybrid Access Mode Tabs */}
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {(
              [
                {
                  id: 'all',
                  label: `الكل (${books.length})`,
                  icon: Library,
                },
                {
                  id: 'downloadable',
                  label: `متاح للقراءة والتحميل المباشر (${downloadableBooks.length})`,
                  icon: FileCheck2,
                },
                {
                  id: 'catalog',
                  label: `بطاقات فهرسة وتوثيق (${catalogOnlyBooks.length})`,
                  icon: BookMarked,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = accessMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAccessMode(tab.id);
                    setActivePathId(null);
                  }}
                  className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition-all ${
                    isActive
                      ? 'border-[#13233a] bg-[#13233a] text-amber-50 shadow-sm dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                      : 'border-stone-200/90 bg-[#fffdf9] text-stone-700 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Reading Path or Shelf Banner */}
          {activePath && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/70 bg-amber-50 px-5 py-3.5 dark:border-amber-700/70 dark:bg-amber-950/40">
              <div>
                <div className="text-xs font-bold text-amber-800 dark:text-amber-400">
                  مسار قراءة مُفعّل ({activePath.level})
                </div>
                <div className="font-serif-ar text-lg font-bold text-stone-900 dark:text-white">
                  {activePath.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePathId(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#13233a] px-3.5 py-2 text-xs font-bold text-white dark:bg-amber-500 dark:text-slate-950"
              >
                <X className="h-3.5 w-3.5" />
                إنهاء عرض المسار
              </button>
            </div>
          )}

          {shelfOnly && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/70 bg-amber-50 px-5 py-3.5 dark:border-amber-700/70 dark:bg-amber-950/40">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-200">
                <Bookmark className="h-4 w-4 fill-current text-amber-600" />
                أنت تتصفح حالياً «رفي الخاص» ({savedIds.length} كتب محفوظة)
              </div>
              <button
                type="button"
                onClick={() => setShelfOnly(false)}
                className="text-xs font-bold text-amber-800 underline dark:text-amber-300"
              >
                العودة لجميع المراجع
              </button>
            </div>
          )}

          {/* Filter Toolbar */}
          <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-stone-200/90 bg-[#fffdf9] p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-amber-700 dark:text-amber-400" />
              <span className="text-sm font-bold text-stone-900 dark:text-white">
                عرض {filteredBooks.length} من أصل {books.length} مرجعاً
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <select
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 font-semibold text-stone-700 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="all">كل اللغات</option>
                <option value="ar">العربية فقط</option>
                <option value="foreign">الأجنبية (إنجليزي / فرنسي / ألماني)</option>
              </select>

              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 font-semibold text-stone-700 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="all">كل الأنواع</option>
                {Object.entries(BOOK_TYPES).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'featured' | 'oldest' | 'newest' | 'pages')
                }
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 font-semibold text-stone-700 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="featured">الترتيب: المتاح للتحميل والأبرز أولاً</option>
                <option value="oldest">الأقدم نشراً</option>
                <option value="newest">الأحدث نشراً</option>
                <option value="pages">الأكثر صفحات</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-bold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  إعادة ضبط
                </button>
              )}
            </div>
          </div>

          {/* Book Cards Grid */}
          {filteredBooks.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredBooks.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  department={departmentsById.get(book.departmentId)}
                  isSaved={savedIds.includes(book.id)}
                  onToggleSave={toggleSave}
                  onSelect={(b) => openBook(b)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white/70 p-12 text-center dark:border-slate-700 dark:bg-slate-900/50">
              <BookOpen className="mx-auto mb-3 h-10 w-10 text-stone-400" />
              <h3 className="font-serif-ar text-xl font-bold text-stone-800 dark:text-slate-200">
                لا توجد مراجع مطابقة للفلاتر الحالية
              </h3>
              <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
                جرّب تقليل الفلاتر أو البحث بكلمة أخرى.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-xl bg-[#13233a] px-5 py-2.5 text-xs font-bold text-white dark:bg-amber-500 dark:text-slate-950"
              >
                عرض جميع المراجع
              </button>
            </div>
          )}
        </section>

        {/* Curated Reading Paths */}
        <section id="paths-section" className="scroll-mt-20">
          <div className="mb-5 flex items-center gap-2">
            <Compass className="h-5 w-5 text-amber-700 dark:text-amber-400" />
            <h2 className="font-serif-ar text-2xl font-bold text-[#13233a] dark:text-white">
              مسارات قراءة مقترحة (كتب متاحة للقراءة الكاملة)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {readingPaths.map((path) => {
              const pathBooks = path.bookIds
                .map((id) => books.find((b) => b.id === id))
                .filter((b): b is Book => Boolean(b));
              const isSelected = activePathId === path.id;

              return (
                <div
                  key={path.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 transition-all ${
                    isSelected
                      ? 'border-amber-500 bg-amber-50/70 shadow-md dark:border-amber-400 dark:bg-amber-950/30'
                      : 'border-stone-200/90 bg-[#fffdf9] hover:border-amber-400/80 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div>
                    <span className="inline-block rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold text-stone-700 dark:bg-slate-800 dark:text-amber-300">
                      {path.level} · {pathBooks.length} مراجع
                    </span>
                    <h3 className="font-serif-ar mt-2.5 text-xl font-bold text-stone-900 dark:text-white">
                      {path.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-slate-400">
                      {path.subtitle}
                    </p>

                    <div className="mt-4 flex items-center gap-2">
                      {pathBooks.map((pb) => (
                        <img
                          key={pb.id}
                          src={pb.coverUrl}
                          alt={pb.titleAr || pb.title}
                          title={pb.titleAr || pb.title}
                          className="h-16 w-12 rounded border border-stone-200 object-cover shadow-sm dark:border-slate-700"
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      resetFilters();
                      setActivePathId(path.id);
                      scrollToCatalog();
                    }}
                    className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#13233a] px-4 py-2.5 text-xs font-bold text-amber-50 transition-colors hover:bg-[#1e3556] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                  >
                    استعراض كتب هذا المسار
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-stone-200/90 bg-[#efe9dc]/60 py-8 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-right">
            <div>
              <div className="font-serif-ar text-lg font-bold text-[#13233a] dark:text-amber-300">
                خزانة مصر — المكتبة الرقمية المتخصصة في التاريخ والآثار المصرية
              </div>
              <p className="mt-1 text-xs text-stone-600 dark:text-slate-400">
                {downloadableBooks.length} كتاباً متاحاً للقراءة والتحميل الكامل (ملكية عامة ووصول
                مفتوح) + {catalogOnlyBooks.length} بطاقة فهرسة وتوثيق أكاديمي للكتب الحديثة والرسائل.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-stone-800 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Info className="h-4 w-4 text-amber-700 dark:text-amber-400" />
                عن خزانة مصر
              </Link>
              <Link
                href="/dmca"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
              >
                <Scale className="h-4 w-4" />
                سياسة الحقوق وطلبات الإزالة (DMCA)
              </Link>
            </div>
          </div>

          <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-stone-300/70 pt-4 text-xs text-stone-600 sm:flex-row dark:border-slate-800 dark:text-slate-400">
            <p className="text-center sm:text-right">
              مبادرة من إعداد وتطوير{' '}
              <strong className="text-stone-800 dark:text-slate-200">
                أحمد محمود عبد الشافي
              </strong>{' '}
              — ضمن مشروع{' '}
              <a
                href="https://www.youtube.com/@ancientegypttales"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-amber-800 hover:underline dark:text-amber-400"
              >
                حكايات مصر القديمة
              </a>
            </p>
            <div className="flex items-center gap-3">
              <a
                href="https://www.youtube.com/@ancientegypttales"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-stone-700 transition-colors hover:text-red-600 dark:text-slate-300 dark:hover:text-red-400"
              >
                <Youtube className="h-4 w-4 text-red-600 dark:text-red-400" />
                حكايات مصر القديمة
              </a>
              <span aria-hidden="true" className="text-stone-300 dark:text-slate-700">
                |
              </span>
              <a
                href="mailto:khizanatmisr.rights@gmail.com"
                className="inline-flex items-center gap-1.5 font-semibold text-stone-700 transition-colors hover:text-amber-800 dark:text-slate-300 dark:hover:text-amber-400"
              >
                <Mail className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                <span dir="ltr">khizanatmisr.rights@gmail.com</span>
              </a>
            </div>
          </div>
        </div>
      </footer>

      <ShelfToast toast={toast} onDismiss={() => setToast(null)} />

      {/* Modals */}
      <BookDetailModal
        book={activeBook}
        allBooks={books}
        departments={departments}
        eras={eras}
        isSaved={activeBook ? savedIds.includes(activeBook.id) : false}
        onToggleSave={toggleSave}
        onClose={() => openBook(null)}
        onOpenReader={(b) => setReaderBook(b)}
        onSelectBook={(b) => openBook(b)}
        onOpenDmca={() => {
          openBook(null);
          setDmcaOpen(true);
        }}
      />

      <PdfReaderModal book={readerBook} onClose={() => setReaderBook(null)} />

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <DmcaModal open={dmcaOpen} onClose={() => setDmcaOpen(false)} />
    </div>
  );
}
