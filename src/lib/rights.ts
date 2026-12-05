import type { Book, BookLanguage, BookRights, BookType } from '@/types/catalog';

export interface RightsMeta {
  label: string;
  shortLabel: string;
  canPublicRead: boolean;
  badgeClass: string;
  description: string;
}

export const RIGHTS_META: Record<BookRights, RightsMeta> = {
  public_domain: {
    label: 'ملكية عامة 100% — متاح بالكامل',
    shortLabel: 'ملكية عامة',
    canPublicRead: true,
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    description:
      'عمل كلاسيكي موثّق سقطت حقوقه المالية بالكامل (ملكية عامة)؛ متاح للقراءة المباشرة والتحميل المجاني بأمان تام.',
  },
  open_access: {
    label: 'وصول مفتوح رسمي (Open Access)',
    shortLabel: 'وصول مفتوح رسمي',
    canPublicRead: true,
    badgeClass:
      'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70',
    description:
      'مرجع أكاديمي منشور مجاناً ورسمياً بنظام الوصول المفتوح من مؤسسات دولية (جامعة شيكاغو ISAC / المعهد الفرنسي IFAO).',
  },
  catalog_only: {
    label: 'بطاقة فهرسة وتوثيق (حقوق محفوظة)',
    shortLabel: 'فهرسة وتوثيق',
    canPublicRead: false,
    badgeClass:
      'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    description:
      'مرجع معاصر محمي بحقوق النشر؛ تعرض «خزانة مصر» بطاقته الببليوجرافية الكاملة والتوثيق الأكاديمي الجاهز ورابط الوصول للنسخة الرسمية دون استضافة ملف PDF.',
  },
  thesis_catalog: {
    label: 'رسالة علمية / دراسة أكاديمية (فهرسة وتوثيق)',
    shortLabel: 'رسالة / فهرسة',
    canPublicRead: false,
    badgeClass:
      'bg-violet-50 text-violet-900 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/70',
    description:
      'رسالة ماجستير أو دكتوراه أو دراسة أكاديمية موثّقة في الفهرس؛ تُعرض بياناتها والتوثيق الأكاديمي لحين موافقة الباحث على إتاحة النص الكامل.',
  },
};

export const BOOK_TYPES: Record<BookType, string> = {
  book: 'كتاب',
  encyclopedia: 'موسوعة',
  reference: 'مرجع / وثيقة',
  dictionary: 'معجم / قاموس',
  thesis: 'دراسة أكاديمية',
};

export const LANGUAGE_LABELS: Record<BookLanguage, string> = {
  ar: 'العربية',
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  es: 'Español',
};

const HTTP_URL_RE = /^https?:\/\//i;

/**
 * Application-layer legal guardrail mirroring PostgreSQL constraint
 * `books_authorized_pdf_only`. HTTP reachability alone NEVER authorizes
 * PDF delivery; explicit verification and documented rights basis are required.
 */
export function canBookExposePdf(
  book: Pick<Book, 'rights' | 'rightsVerified' | 'needsRightsReview' | 'rightsBasis'>
): boolean {
  return (
    (book.rights === 'public_domain' || book.rights === 'open_access') &&
    book.rightsVerified === true &&
    book.needsRightsReview === false &&
    typeof book.rightsBasis === 'string' &&
    book.rightsBasis.trim().length > 0
  );
}

export function sanitizeAuthorizedUrl(
  url: string | null | undefined,
  authorized: boolean
): string | null {
  if (!authorized || !url) return null;
  const trimmed = url.trim();
  return HTTP_URL_RE.test(trimmed) ? trimmed : null;
}
