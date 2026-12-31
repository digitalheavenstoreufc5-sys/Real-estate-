import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CheckCircle2, Compass, MapPin, ShieldCheck } from 'lucide-react';
import PropertyGallery from '@/components/PropertyGallery';
import PropertyCard from '@/components/PropertyCard';
import CustomerEnquiryBox from '@/components/CustomerEnquiryBox';
import {
  areaTypeLabel,
  categoryLabel,
  formatArea,
  formatBhk,
  formatCompactINR,
  formatDate,
  formatFloor,
  formatINR,
  formatLocation,
  formatPrice,
  furnishingLabel,
  listingTypeBadge,
  possessionLabel,
  propertyTypeLabel,
  statusLabel,
} from '@/lib/format';
import {
  fetchPublicProperties,
  fetchPublicPropertyByParam,
  getPublicSiteSettings,
} from '@/lib/public-properties';
import { sortedImages } from '@/lib/types';
import type { PublicFilters } from '@/lib/filters';
import { toNumber } from '@/lib/format';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const property = await fetchPublicPropertyByParam(slug);
  if (!property) return { title: 'Property not found' };
  const loc = [property.locality, property.city].filter(Boolean).join(', ');
  return {
    title: `${property.title} — ${formatPrice(property)}${loc ? ` in ${loc}` : ''}`,
    description: property.description || `${propertyTypeLabel(property.property_type)} for ${property.listing_type || 'sale/rent'}${loc ? ` in ${loc}` : ''}. Enquire on WhatsApp.`,
  };
}

const RELATED_FILTERS: Omit<PublicFilters, 'category'> = {
  q: '',
  listing_type: '',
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

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [property, settings] = await Promise.all([
    fetchPublicPropertyByParam(slug),
    getPublicSiteSettings(),
  ]);

  if (!property) notFound();

  const images = sortedImages(property);
  const locFormatted = formatLocation(property);
  const deposit = toNumber(property.deposit);
  const maintenance = toNumber(property.maintenance);

  const facts: { label: string; value: string }[] = [];
  const addFact = (label: string, value: string) => {
    if (value) facts.push({ label, value });
  };
  addFact('Property Type', propertyTypeLabel(property.property_type));
  addFact('Category', categoryLabel(property.category));
  addFact('Configuration', formatBhk(property.bhk));
  addFact('Area', formatArea(property.area_sqft, property.area_type));
  addFact('Furnishing', furnishingLabel(property.furnishing));
  addFact('Floor', formatFloor(property.floor_number, property.total_floors));
  addFact('Bathrooms', property.bathrooms !== null && property.bathrooms !== undefined ? String(toNumber(property.bathrooms) ?? '') : '');
  addFact('Balconies', property.balconies !== null && property.balconies !== undefined ? String(property.balconies) : '');
  addFact('Parking', property.parking || '');
  addFact('Facing', property.facing || '');
  addFact('Possession', possessionLabel(property.possession_status));
  addFact('Property Age', property.property_age || '');
  addFact('Tenant Preference', property.tenant_preference || '');
  addFact('Brokerage', property.brokerage || '');
  addFact('Listed on', formatDate(property.created_at));

  // Related available listings from same city (optional enrichment, never from non-available)
  let related: Awaited<ReturnType<typeof fetchPublicProperties>>['properties'] = [];
  if (property.city || property.listing_type) {
    const rel = await fetchPublicProperties(
      {
        ...RELATED_FILTERS,
        listing_type: property.listing_type || '',
        category: (property.category as PublicFilters['category']) || '',
        location: property.city || '',
      },
      4,
    );
    related = rel.properties.filter((p) => p.id !== property.id).slice(0, 3);
  }

  return (
    <div className="container-site py-8 sm:py-10" data-testid="property-detail" data-property-code={property.property_code}>
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-stone-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <span>/</span>
        <Link href="/properties" className="hover:text-brand-700">Available Properties</Link>
        {property.listing_type ? (
          <>
            <span>/</span>
            <Link href={`/properties?listing_type=${property.listing_type}`} className="hover:text-brand-700">
              {listingTypeBadge(property.listing_type)}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <span className="font-semibold text-stone-700">{property.property_code}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="chip bg-emerald-100 text-emerald-900" data-testid="detail-status">
              <CheckCircle2 className="h-3.5 w-3.5" /> {statusLabel(property.status)}
            </span>
            {property.listing_type ? (
              <span className="chip bg-brand-800 text-white">{listingTypeBadge(property.listing_type)}</span>
            ) : null}
            <span className="chip bg-stone-100 text-stone-700" data-testid="detail-code">
              {property.property_code}
            </span>
            {property.category ? <span className="chip bg-sand-100 text-stone-700">{categoryLabel(property.category)}</span> : null}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-4xl" data-testid="detail-title">
            {property.title}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-stone-600 sm:text-base">
            <MapPin className="h-4 w-4 text-brand-600" />
            {locFormatted || property.address || 'Location details on enquiry'}
          </p>
        </div>
        <div className="rounded-2xl border border-sand-200 bg-white px-6 py-4 shadow-sm">
          <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Price</p>
          <p className="mt-0.5 text-2xl font-extrabold text-brand-800 sm:text-3xl" data-testid="detail-price">
            {formatPrice(property)}
          </p>
          {property.price_negotiable ? <p className="text-xs font-semibold text-brand-600">Price negotiable</p> : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <PropertyGallery images={images} title={property.title} />

          {(deposit !== null || property.deposit_terms || maintenance !== null) ? (
            <div className="card grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-stone-500">Security Deposit</p>
                <p className="mt-1 text-base font-bold text-stone-900">
                  {deposit !== null ? formatINR(deposit) : '—'}
                </p>
                {property.deposit_terms ? <p className="text-xs text-stone-600">{property.deposit_terms}</p> : null}
                {deposit !== null ? <p className="text-[11px] text-stone-500">{formatCompactINR(deposit)}</p> : null}
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-500">Maintenance</p>
                <p className="mt-1 text-base font-bold text-stone-900">
                  {maintenance !== null ? formatINR(maintenance) : 'Not specified'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-500">Area Basis</p>
                <p className="mt-1 text-base font-bold text-stone-900">{areaTypeLabel(property.area_type) || 'Standard sq.ft.'}</p>
              </div>
            </div>
          ) : null}

          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-stone-900">
              <Compass className="h-5 w-5 text-brand-600" /> Property Details
            </h2>
            {facts.length ? (
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3" data-testid="detail-facts">
                {facts.map((f) => (
                  <div key={f.label} className="rounded-xl bg-sand-100/70 p-3">
                    <dt className="text-xs font-semibold text-stone-500">{f.label}</dt>
                    <dd className="mt-1 text-sm font-bold text-stone-900">{f.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-4 text-sm text-stone-600">Detailed specifications were not mentioned for this listing.</p>
            )}
          </div>

          {property.description ? (
            <div className="card p-6">
              <h2 className="text-lg font-extrabold text-stone-900">Description</h2>
              <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-stone-700">{property.description}</p>
            </div>
          ) : null}

          {property.amenities && property.amenities.length > 0 ? (
            <div className="card p-6">
              <h2 className="text-lg font-extrabold text-stone-900">Amenities</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {property.amenities.map((a) => (
                  <li key={a} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-900">
                    <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> {a}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {property.other_details ? (
            <div className="card p-6">
              <h2 className="text-lg font-extrabold text-stone-900">Other Information</h2>
              <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-stone-700">{property.other_details}</p>
            </div>
          ) : null}

          <div className="card p-6">
            <h2 className="text-lg font-extrabold text-stone-900">Location Information</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              {property.locality ? <div><dt className="text-xs text-stone-500">Locality / Area</dt><dd className="font-semibold text-stone-900">{property.locality}</dd></div> : null}
              {property.city ? <div><dt className="text-xs text-stone-500">City</dt><dd className="font-semibold text-stone-900">{property.city}</dd></div> : null}
              {property.state ? <div><dt className="text-xs text-stone-500">State</dt><dd className="font-semibold text-stone-900">{property.state}</dd></div> : null}
              {property.pincode ? <div><dt className="text-xs text-stone-500">Pincode</dt><dd className="font-semibold text-stone-900">{property.pincode}</dd></div> : null}
              {property.landmark ? <div className="sm:col-span-2"><dt className="text-xs text-stone-500">Landmark / Nearby</dt><dd className="font-semibold text-stone-900">{property.landmark}</dd></div> : null}
              {property.address ? <div className="sm:col-span-2"><dt className="text-xs text-stone-500">Address</dt><dd className="font-semibold text-stone-900">{property.address}</dd></div> : null}
            </dl>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-stone-500">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> Verified available by our team · Listed {formatDate(property.created_at)}
            </p>
          </div>
        </div>

        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <CustomerEnquiryBox
              property={{
                property_code: property.property_code,
                reel_url: property.reel_url,
                property_type: property.property_type,
                bhk: property.bhk,
                listing_type: property.listing_type,
                locality: property.locality,
                city: property.city,
                address: property.address,
                state: property.state,
                price: property.price,
                price_on_request: property.price_on_request,
                area_sqft: property.area_sqft,
                area_type: property.area_type,
              }}
              whatsappNumber={settings.whatsapp_number}
              reelUrl={property.reel_url}
            />
          </div>
        </aside>
      </div>

      {related.length > 0 ? (
        <section className="mt-16 border-t border-sand-200 pt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-stone-900">Similar Available Properties</h2>
            <Link href="/properties" className="text-sm font-bold text-brand-700 hover:underline">View all →</Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <PropertyCard key={p.id} property={p} whatsappNumber={settings.whatsapp_number} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
