import CatalogClient from '@/components/CatalogClient';
import { getCatalogSnapshot } from '@/lib/catalog';

// Incremental Static Regeneration (ISR): prerendered without cookies() and revalidated every 5 min
export const revalidate = 300;

export default async function HomePage() {
  const initialData = await getCatalogSnapshot();
  return <CatalogClient initialData={initialData} />;
}
