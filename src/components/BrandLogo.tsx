import Link from 'next/link';
import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function BrandEmblem({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={compact ? 'h-8 w-8 shrink-0' : 'h-9 w-9 shrink-0 sm:h-10 sm:w-10'}
      aria-hidden="true"
    >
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

export default function BrandLogo({ compact = false, onClick }: BrandLogoProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label="خزانة مصر — الصفحة الرئيسية"
      className="group flex shrink-0 items-center gap-2.5 text-right transition-opacity hover:opacity-90"
    >
      <BrandEmblem compact={compact} />
      <div>
        <div
          className={`font-serif-ar font-bold leading-none text-[#13233a] transition-colors group-hover:text-amber-800 dark:text-amber-300 dark:group-hover:text-amber-200 ${
            compact ? 'text-lg' : 'text-xl'
          }`}
        >
          خزانة مصر
        </div>
        {!compact && (
          <div className="mt-1 hidden text-[11px] font-medium text-stone-500 sm:block dark:text-slate-400">
            المكتبة الرقمية للتاريخ والآثار المصرية
          </div>
        )}
      </div>
    </Link>
  );
}
