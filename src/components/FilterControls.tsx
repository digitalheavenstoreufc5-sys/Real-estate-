'use client';

import { useRouter } from 'next/navigation';
import type { PublicFilters } from '@/lib/filters';
import { publicHref } from '@/lib/filters';

export function SortSelect({ filters }: { filters: PublicFilters }) {
  const router = useRouter();
  return (
    <select
      name="sort"
      aria-label="Sort properties"
      data-testid="sort-select"
      className="input w-auto min-w-40 py-2 text-xs sm:text-sm"
      value={filters.sort}
      onChange={(e) => {
        const sort = e.target.value as PublicFilters['sort'];
        router.push(publicHref(filters, { sort, page: 1 }));
      }}
    >
      <option value="newest">Newest first</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
      <option value="area_desc">Area: Largest first</option>
    </select>
  );
}
