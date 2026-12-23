'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ExternalLink, ImagePlus, Save, Star, X } from 'lucide-react';
import PropertyFieldsForm from '@/components/PropertyFieldsForm';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  STORAGE_BUCKET,
} from '@/lib/constants';
import { composeDraftTitle } from '@/lib/property-form-data';
import { propertyFormSchema } from '@/lib/validation';
import { createClient } from '@/lib/supabase/client';
import { sortedImages, type Property, type PropertyFieldsData, type PrivateDraftFields, type PropertyImage } from '@/lib/types';
import { savePropertyAction, type UploadedImageMeta } from '@/app/admin/actions';

interface PendingFile {
  key: string;
  file: File;
  preview: string;
}

export default function PropertyEditor({
  mode,
  initialId,
  initialFields,
  initialPrivate,
  initialImages = [],
  publicSlug,
}: {
  mode: 'create' | 'edit';
  initialId?: string;
  initialFields: PropertyFieldsData;
  initialPrivate: PrivateDraftFields;
  initialImages?: PropertyImage[];
  publicSlug?: string | null;
}) {
  const router = useRouter();
  const [fields, setFields] = useState<PropertyFieldsData>(initialFields);
  const [priv, setPriv] = useState<PrivateDraftFields>(initialPrivate);
  const [existing, setExisting] = useState<PropertyImage[]>(() => sortedImages({ property_images: initialImages } as Property));
  const [existingOrder, setExistingOrder] = useState<string[]>(() =>
    sortedImages({ property_images: initialImages } as Property).map((i) => i.id),
  );
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [fileError, setFileError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [progressText, setProgressText] = useState('');
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const sorted = [...initialImages].sort((a, b) => a.sort_order - b.sort_order);
    setExisting(sorted);
    setExistingOrder(sorted.map((i) => i.id));
  }, [initialImages]);

  function addFiles(list: FileList | null) {
    if (!list || !list.length) return;
    setFileError('');
    const nextItems: PendingFile[] = [];
    const errs: string[] = [];
    for (const f of Array.from(list)) {
      if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(f.type)) {
        errs.push(`${f.name}: unsupported file type (use JPG, PNG, WebP, AVIF or GIF)`);
        continue;
      }
      if (f.size > MAX_IMAGE_BYTES) {
        errs.push(`${f.name}: exceeds 10 MB limit`);
        continue;
      }
      nextItems.push({ key: `${crypto.randomUUID()}-${f.name}`, file: f, preview: URL.createObjectURL(f) });
    }
    if (errs.length) setFileError(errs.join(' · '));
    setPending((prev) => [...prev, ...nextItems]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function removePending(key: string) {
    setPending((prev) => {
      const target = prev.find((p) => p.key === key);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((p) => p.key !== key);
    });
  }

  function moveExistingToFront(id: string) {
    setExistingOrder((prev) => [id, ...prev.filter((x) => x !== id)]);
  }

  function toggleRemoveExisting(id: string) {
    setRemovedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const orderedVisibleExisting = [...existing]
    .sort((a, b) => existingOrder.indexOf(a.id) - existingOrder.indexOf(b.id));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    setFileError('');

    const cleanFields: PropertyFieldsData = {
      ...fields,
      title: fields.title.trim() || composeDraftTitle(fields),
    };
    const parsed = propertyFormSchema.safeParse(cleanFields);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(`Validation error (${issue.path.join('.') || 'form'}): ${issue.message}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (cleanFields.is_published && !cleanFields.listing_type) {
      setError('Please choose Sale, Rent or Lease before publishing publicly (you can save as unpublished without it).');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setBusy(true);
    const propertyUuid = mode === 'edit' && initialId ? initialId : crypto.randomUUID();
    const supabase = createClient();
    const uploadedMetas: UploadedImageMeta[] = [];
    const uploadedPaths: string[] = [];

    try {
      for (let i = 0; i < pending.length; i++) {
        const item = pending[i];
        const ext = item.file.type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
        const storagePath = `${propertyUuid}/${crypto.randomUUID()}.${ext}`;
        setProgressText(`Uploading photo ${i + 1} of ${pending.length} to storage…`);

        const { error: upErr } = await supabase.storage.from(STORAGE_BUCKET).upload(storagePath, item.file, {
          cacheControl: '3600',
          upsert: false,
          contentType: item.file.type,
        });

        if (upErr) {
          if (uploadedPaths.length) await supabase.storage.from(STORAGE_BUCKET).remove(uploadedPaths);
          setError(`Image upload failed for ${item.file.name}: ${upErr.message}. Nothing was saved — please retry.`);
          setProgressText('');
          setBusy(false);
          return;
        }

        const { data: pub } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);
        uploadedPaths.push(storagePath);
        uploadedMetas.push({ storage_path: storagePath, url: pub.publicUrl, alt_text: cleanFields.title });
      }

      setProgressText('Saving property details to database…');
      const res = await savePropertyAction({
        mode,
        propertyId: propertyUuid,
        fields: cleanFields,
        privateFields: priv,
        uploadedImages: uploadedMetas,
        removedImageIds: removedIds,
        orderedExistingImageIds: existingOrder.filter((id) => !removedIds.includes(id)),
      });

      if (!res.ok) {
        if (mode === 'create' && uploadedPaths.length) {
          await supabase.storage.from(STORAGE_BUCKET).remove(uploadedPaths);
        }
        setError(res.error || 'Failed to save property.');
        setProgressText('');
        setBusy(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setProgressText('');
      setNotice(`Saved successfully (${res.propertyCode})`);

      if (mode === 'create' && res.propertyId) {
        router.push(`/admin/properties/${res.propertyId}/edit?saved=1`);
        router.refresh();
        return;
      }

      // Edit mode: clear local queues and refresh from server.
      pending.forEach((p) => URL.revokeObjectURL(p.preview));
      setPending([]);
      setRemovedIds([]);
      setBusy(false);
      router.refresh();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (mode === 'create' && uploadedPaths.length) {
        await supabase.storage.from(STORAGE_BUCKET).remove(uploadedPaths).catch(() => undefined);
      }
      setError((err as Error)?.message || 'Unexpected error while saving. Please try again.');
      setProgressText('');
      setBusy(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="space-y-6" data-testid="property-editor-form" data-mode={mode}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/properties" className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-brand-700">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to All Properties
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl" data-testid="editor-heading">
            {mode === 'create' ? 'Add New Property' : 'Edit Property'}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {mode === 'edit' && initialFields.is_published && initialFields.status === 'available' && (publicSlug || initialId) ? (
            <Link href={`/properties/${encodeURIComponent(publicSlug || initialId || '')}`} target="_blank" className="btn-secondary btn-md">
              <ExternalLink className="h-4 w-4" /> View Public Page
            </Link>
          ) : null}
          <button type="submit" className="btn-primary btn-md" disabled={busy} data-testid="save-property-btn">
            <Save className="h-4 w-4" /> {busy ? 'Saving…' : 'Save Property'}
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900" role="alert" data-testid="editor-error">
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900" role="status" data-testid="editor-success">
          <span>{notice}</span>
          {mode === 'edit' ? (
            <Link href="/admin/properties" className="text-xs font-bold text-brand-700 underline">Go to All Properties →</Link>
          ) : null}
        </div>
      ) : null}

      <section className={`rounded-xl border p-4 text-sm ${fields.is_published && fields.status === 'available' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-950'}`} data-testid="publication-guidance">
        <p className="font-bold">{fields.is_published && fields.status === 'available' ? 'Public when saved' : 'Not visible on the public website'}</p>
        <p className="mt-1">To publish, choose Sale, Rent or Lease, set status to Available, check “Publish on public website” below, and save. Imported properties start as drafts so you can review them first.</p>
        {!fields.listing_type ? <p className="mt-1 font-semibold">Sale / Rent / Lease still needs to be selected.</p> : null}
      </section>

      {/* Multi-image upload */}
      <section className="card p-5 sm:p-6" data-testid="images-section">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-stone-900">Property Photos</h2>
            <p className="mt-0.5 text-xs text-stone-600">
              Upload multiple images to Supabase Storage (JPG, PNG, WebP, AVIF, GIF — max 10 MB each). First image becomes cover.
            </p>
          </div>
          <label className="btn-secondary btn-sm cursor-pointer" data-testid="choose-photos-label">
            <ImagePlus className="h-4 w-4 text-brand-700" /> Choose Photos
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ALLOWED_IMAGE_TYPES.join(',')}
              onChange={(e) => addFiles(e.target.files)}
              className="sr-only"
              data-testid="image-file-input"
            />
          </label>
        </div>

        {fileError ? <p className="mt-3 text-xs font-semibold text-rose-700" role="alert" data-testid="image-error">{fileError}</p> : null}

        {orderedVisibleExisting.length > 0 || pending.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6" data-testid="image-grid">
            {orderedVisibleExisting.map((img, idx) => {
              const removed = removedIds.includes(img.id);
              return (
                <div
                  key={img.id}
                  className={`relative rounded-xl border p-2 ${removed ? 'border-rose-300 bg-rose-50 opacity-60' : 'border-sand-200 bg-white'}`}
                  data-testid={`existing-image-${img.id}`}
                >
                  <img src={img.url} alt={img.alt_text || 'Property'} className="aspect-[4/3] w-full rounded-lg object-cover" />
                  {idx === 0 && !removed ? (
                    <span className="absolute top-3 left-3 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-950">Cover</span>
                  ) : null}
                  <div className="mt-2 flex items-center justify-between gap-1">
                    {idx !== 0 ? (
                      <button
                        type="button"
                        onClick={() => moveExistingToFront(img.id)}
                        className="text-[11px] font-semibold text-brand-700 hover:underline"
                        data-testid={`make-cover-${img.id}`}
                      >
                        Set Cover
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-700">
                        <Star className="h-3 w-3 fill-current" /> Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleRemoveExisting(img.id)}
                      className={`text-[11px] font-semibold ${removed ? 'text-emerald-700' : 'text-rose-700'}`}
                      data-testid={`remove-existing-${img.id}`}
                    >
                      {removed ? 'Undo' : 'Remove'}
                    </button>
                  </div>
                </div>
              );
            })}

            {pending.map((item, idx) => (
              <div key={item.key} className="relative rounded-xl border border-dashed border-brand-400 bg-brand-50/40 p-2" data-testid={`pending-image-${idx}`}>
                <img src={item.preview} alt={item.file.name} className="aspect-[4/3] w-full rounded-lg object-cover" />
                <span className="mt-1 block truncate text-[10px] font-semibold text-stone-600">{item.file.name}</span>
                <button
                  type="button"
                  onClick={() => removePending(item.key)}
                  className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-rose-700"
                  data-testid={`remove-pending-${idx}`}
                >
                  <X className="h-3 w-3" /> Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-sand-200 bg-sand-50 px-4 py-8 text-center text-xs text-stone-500">
            No photos added yet — listings look best with 3–8 clear photos. You can save and add photos later too.
          </div>
        )}
      </section>

      <div className="card p-5 sm:p-6">
        <PropertyFieldsForm
          value={fields}
          onChange={setFields}
          idPrefix="editor"
          showPrivate
          privateValue={priv}
          onPrivateChange={setPriv}
          showStatus
          defaultOpenExtras
        />
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="text-xs text-stone-600">
          <strong>Status:</strong> {fields.status} · <strong>Published:</strong> {fields.is_published ? 'Yes (public when Available)' : 'No (hidden from public catalogue)'}
          {progressText ? <span className="ml-3 font-bold text-brand-700" data-testid="upload-progress">{progressText}</span> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className="btn-primary btn-md" disabled={busy} data-testid="save-property-bottom">
            <Save className="h-4 w-4" /> {busy ? 'Saving…' : mode === 'create' ? 'Create Property' : 'Save Changes'}
          </button>
        </div>
      </div>
    </form>
  );
}

