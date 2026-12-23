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
      <section className="relative overflow-hidden bg-[#f3eee4] text-stone-900">
        <div className="container-site relative py-14 sm:py-20 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-700/20 bg-white/70 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-800">
                <ShieldCheck className="h-4 w-4" /> Properties for real life
              </span>
              <h1 className="mt-6 max-w-3xl text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl lg:text-7xl" data-testid="hero-title">
                {settings.hero_title || <>Find a place <span className="text-brand-700">that feels right.</span></>}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">{heroSubtitle}</p>
              <p className="mt-5 text-sm font-semibold text-brand-800">{heroTitle} · Buy, rent or lease with confidence</p>
            </div>
            <div className="rounded-[2rem] bg-brand-950 p-6 text-white shadow-xl sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-200">Your next move starts here</p>
              <p className="mt-3 text-2xl font-bold tracking-tight">Find your kind of space.</p>
              <p className="mt-2 text-sm leading-relaxed text-brand-100">Search available listings and enquire directly on WhatsApp.</p>
              <form action="/properties" method="get" className="mt-6 space-y-3">
                <select name="listing_type" aria-label="Purpose" className="w-full rounded-xl bg-white px-4 py-3 text-sm font-semibold text-stone-800" defaultValue="">
                  <option value="">Buy / Rent / Lease</option><option value="sale">For Sale</option><option value="rent">For Rent</option><option value="lease">For Lease</option>
                </select>
                <div className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-stone-500">
                  <Search className="h-4 w-4 shrink-0" />
                  <input type="search" name="q" placeholder="Search locality, city or property ID" aria-label="Search properties" className="w-full bg-transparent text-sm text-stone-900 placeholder:text-stone-500 focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <select name="category" aria-label="Property category" defaultValue="" className="w-full rounded-xl bg-white px-3 py-3 text-sm text-stone-800">
                    <option value="">All categories</option><option value="residential">Residential</option><option value="commercial">Commercial</option><option value="industrial">Industrial</option>
                  </select>
                  <select name="bhk" aria-label="Bedrooms" defaultValue="" className="w-full rounded-xl bg-white px-3 py-3 text-sm text-stone-800">
                    <option value="">Any BHK</option><option value="1">1 BHK</option><option value="2">2 BHK</option><option value="3">3 BHK</option><option value="4">4 BHK</option><option value="5">5+ BHK</option>
                  </select>
                </div>
                <button type="submit" className="btn-lg w-full rounded-xl bg-[#c9e9b5] font-bold text-brand-950 transition hover:bg-white" data-testid="hero-search-submit">Search Properties</button>
                <Link href="/properties" className="block text-center text-xs font-semibold text-brand-100 underline underline-offset-4">More filters: type, location, price, area &amp; furnishing</Link>
              </form>
            </div>
          </div>
          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-brand-900/10 pt-6 sm:max-w-xl">
            <div><p className="text-2xl font-extrabold" data-testid="count-total">{counts.total}</p><p className="text-xs text-stone-600 sm:text-sm">Available listings</p></div>
            <div><p className="text-2xl font-extrabold">{counts.residential}</p><p className="text-xs text-stone-600 sm:text-sm">Residential</p></div>
            <div><p className="text-2xl font-extrabold">{counts.commercial + counts.industrial}</p><p className="text-xs text-stone-600 sm:text-sm">Commercial & industrial</p></div>
          </div>
        </div>
      </section>

      <section className="bg-sand-100/70 py-12 sm:py-14">
        <div className="container-site">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">Find your next property</h2>
              <p className="mt-1 text-sm text-stone-600">Explore available homes and spaces for sale, rent and lease.</p>
            </div>
            <div className="flex flex-wrap gap-2">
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
