export type BookLanguage = 'ar' | 'en' | 'fr' | 'de' | 'es';

export type BookType = 'book' | 'encyclopedia' | 'reference' | 'dictionary' | 'thesis';

export type BookRights =
  | 'public_domain'
  | 'open_access'
  | 'thesis_catalog'
  | 'catalog_only';

export type UserRole = 'reader' | 'admin';

export interface Department {
  id: string;
  code: string;
  name: string;
  shortName: string;
  description: string;
  accent: string;
  sortOrder: number;
}

export interface Era {
  id: string;
  name: string;
  span: string;
  sortOrder: number;
}

export interface Book {
  id: string;
  title: string;
  titleAr: string | null;
  author: string;
  translator: string | null;
  departmentId: string;
  eraId: string;
  language: BookLanguage;
  type: BookType;
  year: string;
  publisher: string;
  sites: string[];
  tags: string[];
  description: string;
  featured: boolean;
  pages: number;
  sizeMB: number;
  originalSizeMB: number | null;
  coverUrl: string;
  sourceFilename: string;
  rights: BookRights;
  rightsBasis: string | null;
  rightsVerified: boolean;
  needsRightsReview: boolean;
  readUrl: string | null;
  downloadUrl: string | null;
  externalUrl: string | null;
  externalSourceLabel: string | null;
  searchNormalized: string;
}

export interface ReadingPath {
  id: string;
  title: string;
  subtitle: string;
  level: string;
  sortOrder: number;
  bookIds: string[];
}

export interface CatalogSnapshot {
  departments: Department[];
  eras: Era[];
  books: Book[];
  readingPaths: ReadingPath[];
}

/** Raw PostgreSQL row shapes matching supabase/migrations/0001 */
export interface DbDepartmentRow {
  id: string;
  code: string;
  name: string;
  short_name: string;
  description: string;
  accent: string;
  sort_order: number;
}

export interface DbEraRow {
  id: string;
  name: string;
  span: string;
  sort_order: number;
}

export interface DbBookRow {
  id: string;
  title: string;
  title_ar: string | null;
  author: string;
  translator?: string | null;
  department_id: string;
  era_id: string;
  language: BookLanguage;
  type: BookType;
  year: string;
  publisher: string;
  sites: string[] | null;
  tags: string[] | null;
  description: string;
  featured: boolean;
  pages: number;
  size_mb: number | string;
  original_size_mb: number | string | null;
  cover_url: string;
  source_filename: string;
  rights: BookRights;
  rights_basis: string | null;
  rights_verified: boolean;
  needs_rights_review: boolean;
  read_url: string | null;
  download_url: string | null;
  external_url?: string | null;
  external_source_label?: string | null;
  search_normalized: string;
}

export interface DbReadingPathRow {
  id: string;
  title: string;
  subtitle: string;
  level: string;
  sort_order: number;
}

export interface DbReadingPathBookRow {
  path_id: string;
  book_id: string;
  position: number;
}
