import Image from 'next/image';

export default function FoundationPreviewPage() {
  return (
    <main className="egypt-pattern flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center">
      <div className="max-w-xl rounded-3xl border border-stone-200/90 bg-[#fffdf9] p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#13233a] dark:bg-amber-500">
          <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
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
        </div>

        <h1 className="font-serif-ar text-4xl font-bold text-[#13233a] dark:text-amber-50">
          خزانة مصر
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-slate-300">
          تأسيس النسخة الثانية (Next.js App Router + TypeScript + Supabase PostgreSQL + Tailwind v4)
          على فرع التطوير <code>feature/v2-rebuild-foundation</code>.
        </p>

        <div className="mt-6 flex justify-center">
          <div className="overflow-hidden rounded-lg border border-stone-200 bg-stone-100 p-2 dark:border-slate-700 dark:bg-slate-800">
            <Image
              src="/covers/sh-01.jpg"
              alt="موسوعة مصر القديمة — الجزء الأول"
              width={140}
              height={200}
              className="book-cover-frame rounded-sm object-cover"
              priority
            />
          </div>
        </div>
      </div>
    </main>
  );
}
