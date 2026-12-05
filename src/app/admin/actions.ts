'use server';

import { revalidatePath } from 'next/cache';
import { checkAdminAccess } from '@/lib/adminAuth';
import { canBookExposePdf, sanitizeAuthorizedUrl } from '@/lib/rights';
import { sanitizeExternalUrl } from '@/lib/externalSources';
import type { BookLanguage, BookRights, BookType } from '@/types/catalog';

export interface SaveBookActionState {
  status: 'idle' | 'success' | 'error';
  message: string;
  bookId?: string;
}

const VALID_LANGUAGES = new Set<BookLanguage>(['ar', 'en', 'fr', 'de', 'es']);
const VALID_TYPES = new Set<BookType>(['book', 'encyclopedia', 'reference', 'dictionary', 'thesis']);
const VALID_RIGHTS = new Set<BookRights>([
  'public_domain',
  'open_access',
  'thesis_catalog',
  'catalog_only',
]);

function parseCsvList(raw: FormDataEntryValue | null): string[] {
  if (typeof raw !== 'string') return [];
  return raw
    .split(/[،,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseNonNegativeNumber(raw: FormDataEntryValue | null, fallback = 0): number {
  if (typeof raw !== 'string' || raw.trim() === '') return fallback;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : -1;
}

export async function saveBookAction(
  _prevState: SaveBookActionState,
  formData: FormData
): Promise<SaveBookActionState> {
  const access = await checkAdminAccess();
  if (access.status !== 'authorized') {
    return {
      status: 'error',
      message: 'غير مصرح لك بتنفيذ هذا الإجراء. يتطلب صلاحية مدير (admin).',
    };
  }

  const mode = String(formData.get('mode') ?? 'edit');
  const id = String(formData.get('id') ?? '').trim();
  const title = String(formData.get('title') ?? '').trim();
  const titleArRaw = String(formData.get('title_ar') ?? '').trim();
  const author = String(formData.get('author') ?? '').trim();
  const departmentId = String(formData.get('department_id') ?? '').trim();
  const eraId = String(formData.get('era_id') ?? '').trim();
  const language = String(formData.get('language') ?? 'ar').trim() as BookLanguage;
  const type = String(formData.get('type') ?? 'book').trim() as BookType;
  const year = String(formData.get('year') ?? '').trim();
  const publisher = String(formData.get('publisher') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const coverUrl = String(formData.get('cover_url') ?? '').trim();
  const sourceFilename = String(formData.get('source_filename') ?? '').trim();
  const rights = String(formData.get('rights') ?? 'catalog_only').trim() as BookRights;
  const rightsBasisRaw = String(formData.get('rights_basis') ?? '').trim();
  const rightsVerified = formData.get('rights_verified') === 'on';
  const needsRightsReview = formData.get('needs_rights_review') === 'on';
  const featured = formData.get('featured') === 'on';

  const pages = parseNonNegativeNumber(formData.get('pages'), 0);
  const sizeMb = parseNonNegativeNumber(formData.get('size_mb'), 0);
  const rawOriginalSize = String(formData.get('original_size_mb') ?? '').trim();
  const originalSizeMb =
    rawOriginalSize === '' ? null : parseNonNegativeNumber(rawOriginalSize, -1);

  const rawReadUrl = String(formData.get('read_url') ?? '').trim();
  const rawDownloadUrl = String(formData.get('download_url') ?? '').trim();
  const rawExternalUrl = String(formData.get('external_url') ?? '').trim();
  const rawExternalSourceLabel = String(formData.get('external_source_label') ?? '').trim();

  // Basic field validation
  if (!id || !/^[a-z0-9-]+$/i.test(id)) {
    return {
      status: 'error',
      message: 'معرّف الكتاب (ID) مطلوب ويجب أن يحتوي على حروف إنجليزية وأرقام وشرطات فقط.',
    };
  }
  if (!title || !author || !departmentId || !eraId) {
    return {
      status: 'error',
      message: 'يرجى استكمال الحقول الأساسية: العنوان، المؤلف، القسم، والعصر.',
    };
  }
  if (!VALID_LANGUAGES.has(language) || !VALID_TYPES.has(type) || !VALID_RIGHTS.has(rights)) {
    return {
      status: 'error',
      message: 'قيمة اللغة أو نوع الكتاب أو تصنيف الحقوق غير صالحة.',
    };
  }
  if (pages < 0 || sizeMb < 0 || (originalSizeMb !== null && originalSizeMb < 0)) {
    return {
      status: 'error',
      message: 'عدد الصفحات وحجم الملف يجب أن تكون أرقاماً غير سالبة.',
    };
  }

  // Copyright governance validation (mirrors DB CHECK constraints in 0001)
  if (rightsVerified && needsRightsReview) {
    return {
      status: 'error',
      message:
        'لا يمكن تفعيل «تم التحقق من الحقوق» و«يحتاج مراجعة حقوق» في نفس الوقت.',
    };
  }

  const isAuthorizedForPdf = canBookExposePdf({
    rights,
    rightsVerified,
    needsRightsReview,
    rightsBasis: rightsBasisRaw || null,
  });

  if (!isAuthorizedForPdf && (rawReadUrl !== '' || rawDownloadUrl !== '')) {
    return {
      status: 'error',
      message:
        'حماية حقوق النشر: لا يُسمح بإضافة روابط قراءة أو تحميل PDF إلا لكتب الملكية العامة أو الوصول المفتوح بعد التحقق منها (rights_verified = true) وتوثيق السند القانوني (rights_basis).',
    };
  }

  const readUrl = sanitizeAuthorizedUrl(rawReadUrl, isAuthorizedForPdf);
  const downloadUrl = sanitizeAuthorizedUrl(rawDownloadUrl, isAuthorizedForPdf);
  const externalUrl = sanitizeExternalUrl(rawExternalUrl);

  if (rawExternalUrl !== '' && !externalUrl) {
    return {
      status: 'error',
      message: 'الرابط الخارجي الرسمي غير صالح (يجب أن يبدأ بـ https:// أو http://).',
    };
  }

  if (isAuthorizedForPdf && rawReadUrl !== '' && !readUrl) {
    return {
      status: 'error',
      message: 'رابط القراءة المدمجة غير صالح (يجب أن يبدأ بـ https:// أو http://).',
    };
  }
  if (isAuthorizedForPdf && rawDownloadUrl !== '' && !downloadUrl) {
    return {
      status: 'error',
      message: 'رابط التحميل المباشر غير صالح (يجب أن يبدأ بـ https:// أو http://).',
    };
  }

  const payload = {
    title,
    title_ar: titleArRaw || null,
    author,
    department_id: departmentId,
    era_id: eraId,
    language,
    type,
    year,
    publisher,
    sites: parseCsvList(formData.get('sites')),
    tags: parseCsvList(formData.get('tags')),
    description,
    featured,
    pages: Math.round(pages),
    size_mb: sizeMb,
    original_size_mb: originalSizeMb,
    cover_url: coverUrl || `/covers/${id}.jpg`,
    source_filename: sourceFilename,
    rights,
    rights_basis: rightsBasisRaw || null,
    rights_verified: rightsVerified,
    needs_rights_review: needsRightsReview,
    read_url: readUrl,
    download_url: downloadUrl,
    ...(rawExternalUrl !== '' || rawExternalSourceLabel !== ''
      ? {
          external_url: externalUrl,
          external_source_label: rawExternalSourceLabel || null,
        }
      : {}),
  };

  if (mode === 'create') {
    const { error } = await access.supabase.from('books').insert({
      id,
      ...payload,
    });

    if (error) {
      return {
        status: 'error',
        message: `تعذّر إضافة الكتاب: ${error.message}`,
      };
    }
  } else {
    const { error } = await access.supabase
      .from('books')
      .update(payload)
      .eq('id', id);

    if (error) {
      return {
        status: 'error',
        message: `تعذّر تحديث الكتاب: ${error.message}`,
      };
    }
  }

  // Immediately refresh ISR caches for catalog, book page, sitemap, and admin dashboard
  revalidatePath('/');
  revalidatePath(`/books/${id}`);
  revalidatePath('/sitemap.xml');
  revalidatePath('/admin');

  return {
    status: 'success',
    message:
      mode === 'create'
        ? `تمت إضافة الكتاب (${id}) وتحديث فهرس المكتبة وخريطة الموقع بنجاح.`
        : `تم حفظ تعديلات الكتاب (${id}) وتحديث صفحات الـ ISR بنجاح.`,
    bookId: id,
  };
}
