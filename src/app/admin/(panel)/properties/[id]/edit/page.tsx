import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchAdminPropertyById } from '@/lib/admin-properties';
import { privateDetailsToFields, propertyToFields } from '@/lib/property-form-data';
import { getPrivateDetails, sortedImages } from '@/lib/types';
import PropertyEditor from '@/components/admin/PropertyEditor';

export const dynamic = 'force-dynamic';

export default async function EditPropertyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const property = await fetchAdminPropertyById(id);
  if (!property) notFound();

  const savedBanner = sp.saved === '1';

  return (
    <div className="space-y-5">
      {savedBanner ? (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-950 shadow-sm" data-testid="edit-saved-banner">
          Property saved to database with ID <strong>{property.property_code}</strong>!
          <p className="mt-1 text-xs font-normal text-emerald-900">
            {property.is_published && property.status === 'available'
              ? 'It is published and available, so it is now visible on the public website.'
              : `Visibility: ${property.is_published ? 'Published' : 'Unpublished (draft)'} · Status: ${property.status}. Public visitors only see Published + Available properties.`}
          </p>
          <div className="mt-2 flex flex-wrap gap-4 text-xs font-bold text-brand-800">
            <Link href="/admin/properties" className="underline">Manage All Properties</Link>
            <Link href="/admin/properties/new" className="underline">Add Another Property</Link>
          </div>
        </div>
      ) : null}

      <div className="card flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs text-stone-600">
        <div>
          <span className="font-bold text-stone-900">Property ID:</span>{' '}
          <span className="font-mono font-bold text-brand-800" data-testid="edit-property-code">{property.property_code}</span>
          {' · '}Created by {property.created_by ? 'admin' : 'system'}
          {property.property_private_details && getPrivateDetails(property) ? (
            <span className="ml-2 text-emerald-700">· Private details loaded</span>
          ) : null}
        </div>
        <Link href="/admin/properties" className="font-semibold text-brand-700 hover:underline">All Properties →</Link>
      </div>

      <PropertyEditor
        mode="edit"
        initialId={property.id}
        publicSlug={property.slug || property.property_code}
        initialFields={propertyToFields(property)}
        initialPrivate={privateDetailsToFields(getPrivateDetails(property))}
        initialImages={sortedImages(property)}
      />
    </div>
  );
}
