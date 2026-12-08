import type { Metadata } from 'next';
import { Amiri, Cairo } from 'next/font/google';
import './globals.css';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-cairo',
  display: 'swap',
});

const amiri = Amiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://khizanat-misr.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'خزانة مصر | المكتبة الرقمية والفهرس المتخصص في التاريخ والآثار المصرية',
    template: '%s | خزانة مصر',
  },
  description:
    'خزانة مصر: أول مكتبة وفهرس رقمي متخصص في التاريخ والآثار المصرية عبر العصور — قراءة وتحميل مباشر لكتب الملكية العامة والمراجع المفتوحة مع توثيق أكاديمي فوري.',
  verification: {
    google: 'X-TSuvK20IHlCaBGOBi5AlxB9WlhHnPK1pB3hQ8gYMw',
  },
  openGraph: {
    title: 'خزانة مصر | المكتبة الرقمية للتاريخ والآثار المصرية',
    description:
      '180 مرجعاً مصنّفاً عبر العصور المصرية الثمانية: 56 كتاباً متاحاً للقراءة والتحميل المباشر و124 بطاقة فهرسة وتوثيق أكاديمي.',
    type: 'website',
    locale: 'ar_EG',
    siteName: 'خزانة مصر',
    images: [
      {
        url: '/og-home.png',
        width: 1200,
        height: 630,
        alt: 'خزانة مصر — المكتبة الرقمية للتاريخ والآثار المصرية',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'خزانة مصر | المكتبة الرقمية للتاريخ والآثار المصرية',
    description:
      '180 مرجعاً مصنّفاً عبر العصور المصرية الثمانية: 56 كتاباً متاحاً للقراءة والتحميل المباشر و124 بطاقة فهرسة وتوثيق أكاديمي.',
    images: ['/og-home.png'],
  },
};

const themeInitScript = `
(function() {
  try {
    if (localStorage.getItem('khizanat_theme') === 'dark') {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className={`${cairo.variable} ${amiri.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased selection:bg-amber-200/70 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
