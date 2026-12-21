'use client';

import { useState } from 'react';
import type { PropertyImage } from '@/lib/types';

export default function PropertyGallery({
  images,
  title,
}: {
  images: PropertyImage[];
  title: string;
}) {
  const sorted = [...images].sort((a, b) => a.sort_order - b.sort_order);
  const [active, setActive] = useState(0);
  const current = sorted[active];

  if (!current) {
    return (
      <div className="card flex aspect-[16/10] w-full flex-col items-center justify-center bg-gradient-to-br from-brand-50 via-sand-100 to-brand-100 text-brand-700/70">
        <svg viewBox="0 0 64 64" className="h-20 w-20 opacity-60" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M10 28 L32 12 L54 28" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 26 V50 H48 V26" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="26" y="34" width="12" height="16" rx="1" />
        </svg>
        <p className="mt-3 text-sm font-medium">Photos have not been uploaded for this listing yet</p>
      </div>
    );
  }

  return (
    <div>
      <div className="card overflow-hidden bg-sand-100" data-testid="gallery-main">
        <img
          src={current.url}
          alt={current.alt_text || `${title} photo ${active + 1}`}
          className="aspect-[16/10] w-full object-cover"
        />
      </div>
      {sorted.length > 1 ? (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {sorted.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActive(idx)}
              aria-label={`Show photo ${idx + 1}`}
              className={`overflow-hidden rounded-lg border-2 transition ${
                idx === active ? 'border-brand-700 ring-2 ring-brand-200' : 'border-transparent opacity-80 hover:opacity-100'
              }`}
            >
              <img src={img.url} alt={img.alt_text || `Thumbnail ${idx + 1}`} className="aspect-[4/3] w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
