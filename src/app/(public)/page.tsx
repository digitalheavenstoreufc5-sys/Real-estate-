import Link from 'next/link';
import { ArrowRight, Building2, CheckCircle2, Factory, Home, KeyRound, Search, ShieldCheck, Store } from 'lucide-react';
import PropertyCard from '@/components/PropertyCard';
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

  const heroTitle = settings.hero_title || settings.site_name || 'Real Estate Pro';
  const heroSubtitle =
    settings.hero_subtitle ||
    settings.tagline ||
    'Find available homes, shops, offices, warehouses and industrial plots for sale, rent or lease. Enquire directly on WhatsApp.';

  return (
    <div>
      <section className="relative overflow-hidden bg-brand-950 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-15" aria-hidden="true">
          <div className="absolute -top-24 -right-20 h-96 w-96 rounded-full bg-brand-400 blur-3xl" />
          <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-amber-300 blur-3xl" />
        </div>
        <div className="container-site relative py-14 sm:py-20 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200/25 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-brand-100">
              <ShieldCheck className="h-3.5 w-3.5" /> Only currently available properties listed below
            </span>
            <h1 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl" data-testid="hero-title">
              {heroTitle}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-brand-100/90 sm:text-lg">
              {heroSubtitle}
            </p>
          </div>

          <form
            action="/properties"
            method="get"
            className="mt-8 flex flex-col gap-3 rounded-2xl bg-white p-3 shadow-xl sm:flex-row sm:items-center"
          >
            <select
              name="listing_type"
              aria-label="Purpose"
              className="rounded-xl bg-sand-100 px-3.5 py-3 text-sm font-semibold text-stone-800 focus:outline-2 focus:outline-brand-600 sm:w-40"
              defaultValue=""
            >
              <option value="">Buy / Rent / Lease</option>
              <option value="sale">For Sale</option>
              <option value="rent">For Rent</option>
              <option value="lease">For Lease</option>
            </select>
            <div className="flex flex-1 items-center gap-2 rounded-xl bg-sand-100 px-3.5 py-3">
              <Search className="h-4 w-4 text-stone-500" />
              <input
                type="search"
                name="q"
                placeholder="Search locality, city, 2 BHK, shop, office..."
                aria-label="Search properties"
                className="w-full bg-transparent text-sm text-stone-900 placeholder:text-stone-500 focus:outline-none"
              />
            </div>
            <button type="submit" className="btn-primary btn-lg w-full sm:w-auto" data-testid="hero-search-submit">
              Search Properties
            </button>
          </form>

          <div className="mt-8 grid grid-cols-3 gap-4 text-center sm:max-w-xl sm:text-left">
            <div>
              <p className="text-2xl font-extrabold text-white sm:text-3xl" data-testid="count-total">{counts.total}</p>
              <p className="text-xs text-brand-100/80 sm:text-sm">Available listings</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-white sm:text-3xl">{counts.residential}</p>
              <p className="text-xs text-brand-100/80 sm:text-sm">Residential</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-white sm:text-3xl">{counts.commercial + counts.industrial}</p>
              <p className="text-xs text-brand-100/80 sm:text-sm">Comm. & Industrial</p>
            </div>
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

      <section className="bg-sand-100/70 py-12 sm:py-14">
        <div className="container-site">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">Latest Available Properties</h2>
              <p className="mt-1 text-sm text-stone-600">Freshly listed and available homes and spaces for sale, rent and lease.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/properties?listing_type=sale" className="btn-secondary btn-sm">Sale</Link>
              <Link href="/properties?listing_type=rent" className="btn-secondary btn-sm">Rent</Link>
              <Link href="/properties?listing_type=lease" className="btn-secondary btn-sm">Lease</Link>
            </div>
          </div>

          {latest.properties.length > 0 ? (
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
