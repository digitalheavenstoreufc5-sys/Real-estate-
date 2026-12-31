import Link from 'next/link';
import { ArrowRight, Building2, CheckCircle2, Factory, Home, KeyRound, Store } from 'lucide-react';
import PropertyCard from '@/components/PropertyCard';
import HomeFilterDialog from '@/components/HomeFilterDialog';
import {
  fetchPublicCounts,
  fetchPublicProperties,
  getPublicSiteSettings,
} from '@/lib/public-properties';
import type { PublicFilters } from '@/lib/filters';

export const dynamic = 'force-dynamic';

const DEFAULT_FILTERS: PublicFilters = {
  q: '',
  listing_type: '',
  category: '',
  property_type: '',
  bhk: '',
  location: '',
  locality: '',
  min_price: '',
  max_price: '',
  min_area: '',
  max_area: '',
  furnishing: '',
  availability: '',
  sort: 'newest',
  view: 'grid',
  page: 1,
};

export default async function HomePage() {
  const [settings, counts, latest] = await Promise.all([
    getPublicSiteSettings(),
    fetchPublicCounts(),
    fetchPublicProperties(DEFAULT_FILTERS, 6),
  ]);

  return (
    <div>
      <section id="listings" className="scroll-mt-24 bg-sand-100/70 py-8 sm:py-10">
        <div className="container-site">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl" data-testid="hero-title">Available properties</h1>
              <p className="mt-1 text-sm text-stone-600">{counts.total} available · Explore homes and spaces for sale, rent and lease.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <HomeFilterDialog />
              {[1, 2, 3].map((bhk) => (
                <Link key={bhk} href={`/properties?bhk=${bhk}`} className="btn-secondary btn-sm" data-testid={`home-bhk-${bhk}`}>
                  {bhk} BHK
                </Link>
              ))}
              <Link href="/properties?listing_type=sale" className="btn-secondary btn-sm">Sale</Link>
              <Link href="/properties?listing_type=rent" className="btn-secondary btn-sm">Rent</Link>
              <Link href="/properties?listing_type=lease" className="btn-secondary btn-sm">Lease</Link>
            </div>
          </div>

          {latest.error ? (
            <div className="card p-8 text-center text-sm text-rose-800" role="alert">{latest.error}</div>
          ) : latest.properties.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="home-latest-grid">
              {latest.properties.map((p) => (
                <PropertyCard key={p.id} property={p} whatsappNumber={settings.whatsapp_number} />
              ))}
            </div>
          ) : (
            <div className="card p-10 text-center" data-testid="home-empty">
              <Building2 className="mx-auto h-12 w-12 text-brand-300" />
              <h3 className="mt-3 text-lg font-bold text-stone-800">No published available properties right now</h3>
              <p className="mt-1 text-sm text-stone-600">
                Our team is adding fresh inventory. Published and available listings will appear here automatically.
              </p>
            </div>
          )}

          <div className="mt-8 text-center">
            <Link href="/properties" className="btn-primary btn-lg">
              Browse All Available Properties <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="container-site py-12 sm:py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">Explore by Category</h2>
            <p className="mt-1 text-sm text-stone-600">Residential homes, commercial spaces and industrial properties.</p>
          </div>
          <Link href="/properties" className="hidden items-center gap-1 text-sm font-bold text-brand-700 hover:text-brand-900 sm:inline-flex">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Link
            href="/properties?category=residential"
            className="card group flex items-start gap-4 p-6 transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
              <Home className="h-6 w-6" />
            </span>
            <div>
              <h3 className="text-lg font-bold text-stone-900 group-hover:text-brand-800">Residential</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">Apartments, builder floors, villas, independent houses & plots.</p>
              <span className="mt-3 inline-block text-xs font-bold text-brand-700">{counts.residential} available →</span>
            </div>
          </Link>

          <Link
            href="/properties?category=commercial"
            className="card group flex items-start gap-4 p-6 transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
              <Store className="h-6 w-6" />
            </span>
            <div>
              <h3 className="text-lg font-bold text-stone-900 group-hover:text-sky-800">Commercial</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">Office spaces, shops, showrooms, coworking & commercial buildings.</p>
              <span className="mt-3 inline-block text-xs font-bold text-sky-700">{counts.commercial} available →</span>
            </div>
          </Link>

          <Link
            href="/properties?category=industrial"
            className="card group flex items-start gap-4 p-6 transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Factory className="h-6 w-6" />
            </span>
            <div>
              <h3 className="text-lg font-bold text-stone-900 group-hover:text-amber-800">Industrial</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">Warehouses, godowns, industrial sheds, factories & NA land.</p>
              <span className="mt-3 inline-block text-xs font-bold text-amber-800">{counts.industrial} available →</span>
            </div>
          </Link>
        </div>
      </section>

      <section className="container-site py-12 sm:py-16">
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-stone-900">Simple & Direct Enquiries</h2>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="card p-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-800">
              <Home className="h-6 w-6" />
            </span>
            <h3 className="mt-4 text-base font-bold text-stone-900">1. Filter What Fits You</h3>
            <p className="mt-2 text-sm text-stone-600">Filter by Sale/Rent/Lease, category, BHK, budget, area, furnishing and location.</p>
          </div>
          <div className="card p-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-800">
              <KeyRound className="h-6 w-6" />
            </span>
            <h3 className="mt-4 text-base font-bold text-stone-900">2. Tap WhatsApp Enquiry</h3>
            <p className="mt-2 text-sm text-stone-600">Every listing button pre-fills the Property ID, type, location, price and area.</p>
          </div>
          <div className="card p-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-800">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h3 className="mt-4 text-base font-bold text-stone-900">3. Schedule a Site Visit</h3>
            <p className="mt-2 text-sm text-stone-600">Send your enquiry directly to our WhatsApp desk and arrange a visit.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
