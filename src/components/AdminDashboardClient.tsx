'use client';

import React, { useActionState, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  AlertTriangle,
  BookOpen,
  PlusCircle,
  Search,
  Edit3,
  ExternalLink,
  CheckCircle2,
  XCircle,
  FileCheck2,
  BookMarked,
  Loader2,
} from 'lucide-react';
import { saveBookAction, type SaveBookActionState } from '@/app/admin/actions';
import { BOOK_TYPES, LANGUAGE_LABELS, RIGHTS_META, canBookExposePdf } from '@/lib/rights';
import { matchesBookQuery } from '@/lib/arabicSearch';
import type { Book, BookRights, Department, Era } from '@/types/catalog';

interface AdminDashboardClientProps {
  adminEmail: string;
  adminName: string | null;
  books: Book[];
  departments: Department[];
  eras: Era[];
}

const INITIAL_ACTION_STATE: SaveBookActionState = {
  status: 'idle',
  message: '',
};

type AdminTab = 'review' | 'all' | 'form';

export default function AdminDashboardClient({
  adminEmail,
  adminName,
  books,
  departments,
  eras,
}: AdminDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('review');
  const [searchQuery, setSearchQuery] = useState('');
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  // Controlled rights fields for live governance feedback in the form
  const [formRights, setFormRights] = useState<BookRights>('catalog_only');
  const [formRightsVerified, setFormRightsVerified] = useState(false);
  const [formNeedsReview, setFormNeedsReview] = useState(true);

  const [actionState, formAction, isPending] = useActionState(
    saveBookAction,
    INITIAL_ACTION_STATE
  );

  const stats = useMemo(() => {
    const downloadable = books.filter((b) => canBookExposePdf(b)).length;
    const reviewQueue = books.filter((b) => b.needsRightsReview).length;
    return {
      total: books.length,
      downloadable,
      catalogOnly: books.length - downloadable,
      reviewQueue,
    };
  }, [books]);

  const reviewBooks = useMemo(
    () => books.filter((b) => b.needsRightsReview),
    [books]
  );

  const filteredBooks = useMemo(() => {
    if (!searchQuery.trim()) return books;
    const lower = searchQuery.trim().toLowerCase();
    return books.filter(
      (b) => b.id.toLowerCase().includes(lower) || matchesBookQuery(b, searchQuery)
    );
  }, [books, searchQuery]);

  const openEditForm = (book: Book) => {
    setFormMode('edit');
    setEditingBook(book);
    setFormRights(book.rights);
    setFormRightsVerified(book.rightsVerified);
    setFormNeedsReview(book.needsRightsReview);
    setActiveTab('form');
  };

  const openCreateForm = () => {
    setFormMode('create');
    setEditingBook(null);
    setFormRights('catalog_only');
    setFormRightsVerified(false);
    setFormNeedsReview(true);
    setActiveTab('form');
  };

  const canAttachPdfInForm =
    (formRights === 'public_domain' || formRights === 'open_access') && formRightsVerified;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Admin Intro Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-stone-200/90 bg-[#FFFDF9] p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#13233a] text-amber-300 dark:bg-amber-500 dark:text-slate-950">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-serif-ar text-xl font-extrabold text-stone-900 dark:text-slate-100">
              لوحة إدارة خزانة مصر وحوكمة الحقوق
            </h1>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              مسجّل بصلاحية مدير:{' '}
              <strong className="text-stone-700 dark:text-slate-200">
                {adminName || adminEmail}
              </strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-xl bg-[#13233a] px-4 py-2.5 text-xs font-bold text-amber-50 transition-colors hover:bg-[#1d3454] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
        >
          <PlusCircle className="h-4 w-4" />
          إضافة كتاب جديد
        </button>
      </div>

      {/* Stats Grid */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-[#FFFDF9] p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-slate-400">
            <BookOpen className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
            إجمالي الكتب
          </div>
          <div className="mt-1 text-2xl font-extrabold text-stone-900 dark:text-slate-100">
            {stats.total}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-center gap-1.5 text-xs text-emerald-800 dark:text-emerald-300">
            <FileCheck2 className="h-3.5 w-3.5" />
            PDFs مصرح بها
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-900 dark:text-emerald-200">
            {stats.downloadable}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-[#FFFDF9] p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-slate-400">
            <BookMarked className="h-3.5 w-3.5 text-stone-600 dark:text-slate-400" />
            بطاقات فهرس محمية
          </div>
          <div className="mt-1 text-2xl font-extrabold text-stone-900 dark:text-slate-100">
            {stats.catalogOnly}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-4 dark:border-amber-800/70 dark:bg-amber-950/30">
          <div className="flex items-center gap-1.5 text-xs text-amber-900 dark:text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" />
            بانتظار مراجعة الحقوق
          </div>
          <div className="mt-1 text-2xl font-extrabold text-amber-950 dark:text-amber-200">
            {stats.reviewQueue}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('review')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
            activeTab === 'review'
              ? 'bg-[#13233a] text-amber-50 dark:bg-amber-500 dark:text-slate-950'
              : 'border border-stone-200 bg-[#FFFDF9] text-stone-700 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          قائمة مراجعة الحقوق ({stats.reviewQueue})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
            activeTab === 'all'
              ? 'bg-[#13233a] text-amber-50 dark:bg-amber-500 dark:text-slate-950'
              : 'border border-stone-200 bg-[#FFFDF9] text-stone-700 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          جميع الكتب ({stats.total})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('form')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
            activeTab === 'form'
              ? 'bg-[#13233a] text-amber-50 dark:bg-amber-500 dark:text-slate-950'
              : 'border border-stone-200 bg-[#FFFDF9] text-stone-700 hover:border-amber-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <Edit3 className="h-3.5 w-3.5" />
          {formMode === 'edit' && editingBook
            ? `تعديل: ${editingBook.id}`
            : 'إضافة كتاب جديد'}
        </button>
      </div>

      {/* Action Status Banner */}
      {actionState.status !== 'idle' && (
        <div
          role="status"
          className={`mb-6 flex items-center gap-2.5 rounded-2xl border p-4 text-xs font-semibold ${
            actionState.status === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
          }`}
        >
          {actionState.status === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0" />
          )}
          <span className="flex-1">{actionState.message}</span>
          {actionState.status === 'success' && actionState.bookId && (
            <Link
              href={`/books/${actionState.bookId}`}
              className="inline-flex items-center gap-1 underline"
            >
              عرض الصفحة
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>
      )}

      {/* TAB 1: Rights Review Queue */}
      {activeTab === 'review' && (
        <section className="rounded-3xl border border-stone-200/90 bg-[#FFFDF9] p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h2 className="font-serif-ar text-lg font-bold text-stone-900 dark:text-slate-100">
              قائمة مراجعة الحقوق (`needs_rights_review = true`)
            </h2>
            <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
              هذه الكتب محجوبة عن التحميل حالياً لحين استكمال التحقق من سنة وفاة المترجم أو موافقة الجامعة/الجمعية الناشرة.
            </p>
          </div>

          {reviewBooks.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center text-sm font-semibold text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
              لا توجد كتب بانتظار المراجعة حالياً.
            </div>
          ) : (
            <div className="divide-y divide-stone-200/80 dark:divide-slate-800">
              {reviewBooks.map((book) => (
                <div
                  key={book.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir="ltr"
                        className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-stone-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {book.id}
                      </span>
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                        {RIGHTS_META[book.rights]?.shortLabel ?? book.rights}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-bold text-stone-900 dark:text-slate-100">
                      {book.title}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-slate-400">
                      {book.author} • {book.year || 'غير محدد'}
                    </p>
                    {book.rightsBasis && (
                      <p className="mt-1 text-[11px] text-amber-900 dark:text-amber-300">
                        ملاحظة المراجعة: {book.rightsBasis}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/books/${book.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      معاينة
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditForm(book)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#13233a] px-3.5 py-2 text-xs font-bold text-amber-50 hover:bg-[#1d3454] dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      مراجعة وتعديل
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: All Books Table */}
      {activeTab === 'all' && (
        <section className="rounded-3xl border border-stone-200/90 bg-[#FFFDF9] p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif-ar text-lg font-bold text-stone-900 dark:text-slate-100">
              فهرس الكتب ({filteredBooks.length})
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالعنوان أو المؤلف أو المعرّف..."
                className="w-full rounded-xl border border-stone-300 bg-white py-2 pr-9 pl-3 text-xs text-stone-900 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="divide-y divide-stone-200/80 dark:divide-slate-800">
            {filteredBooks.map((book) => {
              const hasPdf = canBookExposePdf(book);
              return (
                <div
                  key={book.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        dir="ltr"
                        className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {book.id}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          hasPdf
                            ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-stone-200 text-stone-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {hasPdf ? 'PDF متاح' : 'فهرس فقط'}
                      </span>
                      {book.needsRightsReview && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                          مراجعة حقوق
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-stone-900 dark:text-slate-100">
                      {book.title}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-slate-400">
                      {book.author} • {book.year || '—'}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/books/${book.id}`}
                      className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      عرض
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditForm(book)}
                      className="inline-flex items-center gap-1 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 dark:bg-slate-700 dark:hover:bg-amber-500 dark:hover:text-slate-950"
                    >
                      <Edit3 className="h-3 w-3" />
                      تعديل
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: Add / Edit Book Form */}
      {activeTab === 'form' && (
        <section className="rounded-3xl border border-stone-200/90 bg-[#FFFDF9] p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 font-serif-ar text-lg font-bold text-stone-900 dark:text-slate-100">
            {formMode === 'edit' && editingBook
              ? `تعديل بيانات الكتاب: ${editingBook.title}`
              : 'إضافة كتاب جديد إلى الفهرس'}
          </h2>
          <p className="mb-5 text-xs text-stone-500 dark:text-slate-400">
            يُطبَّق التحقق القانوني تلقائياً قبل الحفظ في Supabase ويُحدَّث كاش الـ ISR فوراً لصفحات المكتبة وخريطة الموقع.
          </p>

          <form
            key={editingBook ? `edit-${editingBook.id}` : 'create-new'}
            action={formAction}
            className="space-y-5"
          >
            <input type="hidden" name="mode" value={formMode} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  معرّف الكتاب (ID) *
                </label>
                <input
                  name="id"
                  type="text"
                  required
                  dir="ltr"
                  readOnly={formMode === 'edit'}
                  defaultValue={editingBook?.id ?? ''}
                  placeholder="مثال: cat-110 أو sh-17"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 read-only:bg-stone-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:read-only:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  سنة النشر
                </label>
                <input
                  name="year"
                  type="text"
                  defaultValue={editingBook?.year ?? ''}
                  placeholder="مثال: 1946"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  العنوان الرئيسي *
                </label>
                <input
                  name="title"
                  type="text"
                  required
                  defaultValue={editingBook?.title ?? ''}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  العنوان العربي (للمراجع الأجنبية)
                </label>
                <input
                  name="title_ar"
                  type="text"
                  defaultValue={editingBook?.titleAr ?? ''}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  المؤلف *
                </label>
                <input
                  name="author"
                  type="text"
                  required
                  defaultValue={editingBook?.author ?? ''}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  القسم العلمي *
                </label>
                <select
                  name="department_id"
                  required
                  defaultValue={editingBook?.departmentId ?? departments[0]?.id ?? ''}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  العصر التاريخي *
                </label>
                <select
                  name="era_id"
                  required
                  defaultValue={editingBook?.eraId ?? eras[0]?.id ?? ''}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {eras.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  اللغة
                </label>
                <select
                  name="language"
                  defaultValue={editingBook?.language ?? 'ar'}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {Object.entries(LANGUAGE_LABELS).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  نوع المرجع
                </label>
                <select
                  name="type"
                  defaultValue={editingBook?.type ?? 'book'}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {Object.entries(BOOK_TYPES).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  الناشر
                </label>
                <input
                  name="publisher"
                  type="text"
                  defaultValue={editingBook?.publisher ?? ''}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  مسار الغلاف (`cover_url`)
                </label>
                <input
                  name="cover_url"
                  type="text"
                  dir="ltr"
                  defaultValue={editingBook?.coverUrl ?? ''}
                  placeholder="/covers/<id>.jpg"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  عدد الصفحات
                </label>
                <input
                  name="pages"
                  type="number"
                  min={0}
                  defaultValue={editingBook?.pages ?? 0}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                    الحجم (MB)
                  </label>
                  <input
                    name="size_mb"
                    type="number"
                    step="0.1"
                    min={0}
                    defaultValue={editingBook?.sizeMB ?? 0}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                    الأصلي (MB)
                  </label>
                  <input
                    name="original_size_mb"
                    type="number"
                    step="0.1"
                    min={0}
                    defaultValue={editingBook?.originalSizeMB ?? ''}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  المواقع الأثرية (مفصولة بفاصلة)
                </label>
                <input
                  name="sites"
                  type="text"
                  defaultValue={editingBook?.sites.join('، ') ?? ''}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  الوسوم (مفصولة بفاصلة)
                </label>
                <input
                  name="tags"
                  type="text"
                  defaultValue={editingBook?.tags.join('، ') ?? ''}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                  نبذة وصفية
                </label>
                <textarea
                  name="description"
                  rows={3}
                  defaultValue={editingBook?.description ?? ''}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <input
              type="hidden"
              name="source_filename"
              value={editingBook?.sourceFilename ?? ''}
            />

            {/* Copyright Governance Box */}
            <div className="rounded-2xl border border-amber-300/80 bg-amber-50/60 p-4 dark:border-amber-800/70 dark:bg-amber-950/20">
              <h3 className="mb-3 flex items-center gap-1.5 text-xs font-extrabold text-amber-950 dark:text-amber-300">
                <ShieldCheck className="h-4 w-4" />
                حوكمة الملكية الفكرية وروابط PDF (تُفرض على الخادم وقاعدة البيانات)
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                    التصنيف القانوني (`rights`)
                  </label>
                  <select
                    name="rights"
                    value={formRights}
                    onChange={(e) => {
                      const nextRights = e.target.value as BookRights;
                      setFormRights(nextRights);
                      if (nextRights === 'catalog_only' || nextRights === 'thesis_catalog') {
                        setFormRightsVerified(false);
                      }
                    }}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="public_domain">ملكية عامة (public_domain)</option>
                    <option value="open_access">وصول مفتوح (open_access)</option>
                    <option value="thesis_catalog">فهرس رسائل جامعية (thesis_catalog)</option>
                    <option value="catalog_only">بطاقة فهرس محمية (catalog_only)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                    السند القانوني / سبب التصنيف (`rights_basis`)
                  </label>
                  <input
                    name="rights_basis"
                    type="text"
                    defaultValue={editingBook?.rightsBasis ?? ''}
                    placeholder="مثال: توفي المؤلف عام 1961 (أكثر من 50 عاماً)"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div className="flex flex-wrap gap-5 sm:col-span-2">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      name="rights_verified"
                      checked={formRightsVerified}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setFormRightsVerified(checked);
                        if (checked) setFormNeedsReview(false);
                      }}
                      className="h-4 w-4 rounded border-stone-300 accent-emerald-600"
                    />
                    تم التحقق القانوني (`rights_verified`)
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      name="needs_rights_review"
                      checked={formNeedsReview}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setFormNeedsReview(checked);
                        if (checked) setFormRightsVerified(false);
                      }}
                      className="h-4 w-4 rounded border-stone-300 accent-amber-600"
                    />
                    يحتاج مراجعة حقوق (`needs_rights_review`)
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      name="featured"
                      defaultChecked={editingBook?.featured ?? false}
                      className="h-4 w-4 rounded border-stone-300 accent-amber-600"
                    />
                    كتاب مميز (`featured`)
                  </label>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                    رابط القارئ المدمج (`read_url`)
                  </label>
                  <input
                    name="read_url"
                    type="url"
                    dir="ltr"
                    disabled={!canAttachPdfInForm}
                    defaultValue={canAttachPdfInForm ? (editingBook?.readUrl ?? '') : ''}
                    placeholder={
                      canAttachPdfInForm
                        ? 'https://ia601000.us.archive.org/...'
                        : 'مغلق — يتطلب ملكية عامة/وصول مفتوح + تحقق قانوني'
                    }
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 disabled:bg-stone-100 disabled:text-stone-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:disabled:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                    رابط التحميل المباشر (`download_url`)
                  </label>
                  <input
                    name="download_url"
                    type="url"
                    dir="ltr"
                    disabled={!canAttachPdfInForm}
                    defaultValue={canAttachPdfInForm ? (editingBook?.downloadUrl ?? '') : ''}
                    placeholder={
                      canAttachPdfInForm
                        ? 'https://github.com/hmedmamoud/khizanat-misr/releases/...'
                        : 'مغلق — يتطلب ملكية عامة/وصول مفتوح + تحقق قانوني'
                    }
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 disabled:bg-stone-100 disabled:text-stone-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:disabled:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                    رابط المصدر الرسمي للشراء / المستودع (`external_url`)
                  </label>
                  <input
                    name="external_url"
                    type="url"
                    dir="ltr"
                    defaultValue={editingBook?.externalUrl ?? ''}
                    placeholder="https://www.hindawi.org/... أو موقع الناشر الرسمي"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700 dark:text-slate-300">
                    اسم المصدر الرسمي (`external_source_label`)
                  </label>
                  <input
                    name="external_source_label"
                    type="text"
                    defaultValue={editingBook?.externalSourceLabel ?? ''}
                    placeholder="مثال: شراء من دار الشروق / اقرأ على هنداوي"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-[#13233a] px-6 py-3 text-sm font-bold text-amber-50 shadow-sm transition-colors hover:bg-[#1d3454] disabled:opacity-60 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    جارٍ الحفظ وتحديث الكاش...
                  </>
                ) : formMode === 'edit' ? (
                  'حفظ التعديلات وتحديث الفهرس'
                ) : (
                  'إضافة الكتاب إلى Supabase'
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-xs font-bold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                إلغاء
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
