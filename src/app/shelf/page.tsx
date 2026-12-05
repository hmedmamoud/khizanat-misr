import type { Metadata } from 'next';
import { getCatalogSnapshot } from '@/lib/catalog';
import ShelfClient from '@/components/ShelfClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'رفّي الخاص | خزانة مصر',
  description: 'قائمة الكتب والمراجع المحفوظة في رفّك الخاص داخل مكتبة خزانة مصر الرقمية.',
  robots: { index: false, follow: false },
};

export default async function ShelfPage() {
  const catalog = await getCatalogSnapshot();
  return (
    <ShelfClient
      books={catalog.books}
      departments={catalog.departments}
      eras={catalog.eras}
    />
  );
}
