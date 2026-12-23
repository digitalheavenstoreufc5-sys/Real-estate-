'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getAdminContext } from '@/lib/admin-auth';
import { fieldsToPropertyRow, composeDraftTitle, privateFieldsToRow } from '@/lib/property-form-data';
import { propertyFormSchema, siteSettingsFormSchema } from '@/lib/validation';
import { normalizeWhatsAppNumber } from '@/lib/whatsapp';
import { PROPERTY_STATUSES, PROPERTY_CATEGORIES, LISTING_TYPES, STORAGE_BUCKET } from '@/lib/constants';
import type { ImportDraft, PrivateDraftFields, PropertyFieldsData } from '@/lib/types';

function revalidateAll() {
  revalidatePath('/', 'layout');
}

export interface UploadedImageMeta {
  storage_path: string;
  url: string;
  alt_text?: string;
}

const imageMetaSchema = z.object({
  storage_path: z.string().min(5).max(300),
  url: z.string().url().max(1000),
  alt_text: z.string().max(200).optional(),
});

export interface SavePropertyResult {
  ok: boolean;
  error?: string;
  propertyId?: string;
  propertyCode?: string;
  slug?: string | null;
}

export async function savePropertyAction(input: {
  mode: 'create' | 'edit';
  propertyId: string;
  fields: PropertyFieldsData;
  privateFields: PrivateDraftFields;
  uploadedImages?: UploadedImageMeta[];
  removedImageIds?: string[];
  orderedExistingImageIds?: string[];
}): Promise<SavePropertyResult> {
  const auth = await getAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRe.test(input.propertyId)) return { ok: false, error: 'Invalid property id.' };

  const fields: PropertyFieldsData = {
    ...input.fields,
    title: input.fields.title.trim() || composeDraftTitle(input.fields) || 'Property Listing',
  };

  const parsed = propertyFormSchema.safeParse(fields);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: `${issue.path.join('.') || 'Form'}: ${issue.message}` };
  }

  const { supabase, context } = auth;
  const row = fieldsToPropertyRow(fields);

  let propertyCode = '';
  let slug: string | null = null;

  if (input.mode === 'edit') {
    const { data, error } = await supabase
      .from('properties')
      .update(row)
      .eq('id', input.propertyId)
      .select('id, property_code, slug')
      .maybeSingle();
    if (error || !data) {
      return { ok: false, error: error?.message || 'Property not found or update blocked.' };
    }
    propertyCode = data.property_code;
    slug = data.slug;
  } else {
    const { data, error } = await supabase
      .from('properties')
      .insert({ ...row, id: input.propertyId, created_by: context.userId })
      .select('id, property_code, slug')
      .single();
    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not create property.' };
    }
    propertyCode = data.property_code;
    slug = data.slug;
  }

  // Private broker/owner details (admin-only table via RLS)
  const privRow = privateFieldsToRow(input.privateFields);
  const { data: existingPriv } = await supabase
    .from('property_private_details')
    .select('source_message')
    .eq('property_id', input.propertyId)
    .maybeSingle();

  const { error: privErr } = await supabase.from('property_private_details').upsert(
    {
      property_id: input.propertyId,
      ...privRow,
      source_message: existingPriv?.source_message ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'property_id' },
  );
  if (privErr) {
    console.error('private details upsert failed:', privErr.message);
    return { ok: false, error: `Property saved, but private details failed: ${privErr.message}` };
  }

  // Remove deleted image metadata + storage files
  const removedIds = (input.removedImageIds ?? []).filter((id) => uuidRe.test(id));
  if (removedIds.length) {
    const { data: toRemove } = await supabase
      .from('property_images')
      .select('id, storage_path')
      .eq('property_id', input.propertyId)
      .in('id', removedIds);
    await supabase.from('property_images').delete().in('id', removedIds).eq('property_id', input.propertyId);
    const paths = (toRemove ?? []).map((r) => r.storage_path).filter(Boolean);
    if (paths.length) await supabase.storage.from(STORAGE_BUCKET).remove(paths);
  }

  // Insert newly uploaded images
  const validUploads: UploadedImageMeta[] = [];
  for (const raw of input.uploadedImages ?? []) {
    const m = imageMetaSchema.safeParse(raw);
    if (m.success && m.data.storage_path.startsWith(`${input.propertyId}/`)) {
      validUploads.push(m.data);
    }
  }
  if (validUploads.length) {
    const { data: existingImgs } = await supabase
      .from('property_images')
      .select('sort_order')
      .eq('property_id', input.propertyId)
      .order('sort_order', { ascending: true });
    const maxOrder = existingImgs?.length
      ? Math.max(...existingImgs.map((r) => Number(r.sort_order) || 0))
      : -1;

    const rowsToInsert = validUploads.map((u, idx) => ({
      property_id: input.propertyId,
      storage_path: u.storage_path,
      url: u.url,
      alt_text: u.alt_text || fields.title,
      sort_order: maxOrder + 1 + idx,
    }));
    const { error: imgErr } = await supabase.from('property_images').insert(rowsToInsert);
    if (imgErr) {
      return { ok: false, error: `Property saved, but saving image links failed: ${imgErr.message}` };
    }
  }

  // Reorder existing images so requested cover comes first
  const orderedIds = (input.orderedExistingImageIds ?? []).filter((id) => uuidRe.test(id));
  for (let i = 0; i < orderedIds.length; i++) {
    await supabase
      .from('property_images')
      .update({ sort_order: i })
      .eq('id', orderedIds[i])
      .eq('property_id', input.propertyId);
  }

  revalidateAll();
  return { ok: true, propertyId: input.propertyId, propertyCode, slug };
}

export async function updatePropertyStatusAction(
  propertyId: string,
  status: string,
): Promise<{ ok: boolean; error?: string }> {
  const auth = await getAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  if (!(PROPERTY_STATUSES as readonly string[]).includes(status)) return { ok: false, error: 'Invalid status.' };
  const { error } = await auth.supabase.from('properties').update({ status }).eq('id', propertyId);
  if (error) return { ok: false, error: error.message };
  revalidateAll();
  return { ok: true };
}

export async function togglePropertyPublishedAction(
  propertyId: string,
  isPublished: boolean,
): Promise<{ ok: boolean; error?: string }> {
  const auth = await getAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { data, error } = await auth.supabase.from('properties').update({ is_published: Boolean(isPublished) }).eq('id', propertyId).select('id').maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: false, error: 'Property was not updated. Refresh the page and check your admin permissions.' };
  revalidateAll();
  return { ok: true };
}

export async function bulkUpdatePropertiesAction(
  ids: string[],
  patch: { status?: string; is_published?: boolean },
): Promise<{ ok: boolean; error?: string; updated?: number }> {
  const auth = await getAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const cleanIds = ids.filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (!cleanIds.length) return { ok: false, error: 'Select at least one property.' };

  const updatePayload: Record<string, unknown> = {};
  if (patch.status !== undefined) {
    if (!(PROPERTY_STATUSES as readonly string[]).includes(patch.status)) return { ok: false, error: 'Invalid status.' };
    updatePayload.status = patch.status;
  }
  if (patch.is_published !== undefined) updatePayload.is_published = Boolean(patch.is_published);
  if (!Object.keys(updatePayload).length) return { ok: false, error: 'Nothing to update.' };

  const { error } = await auth.supabase.from('properties').update(updatePayload).in('id', cleanIds);
  if (error) return { ok: false, error: error.message };
  revalidateAll();
  return { ok: true, updated: cleanIds.length };
}

export async function deletePropertyAction(propertyId: string): Promise<{ ok: boolean; error?: string }> {
  const auth = await getAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };
  const { supabase } = auth;

  const { data: imgs } = await supabase.from('property_images').select('storage_path').eq('property_id', propertyId);
  await supabase.from('property_private_details').delete().eq('property_id', propertyId);
  await supabase.from('property_images').delete().eq('property_id', propertyId);
  const { error } = await supabase.from('properties').delete().eq('id', propertyId);
  if (error) return { ok: false, error: error.message };

  const paths = (imgs ?? []).map((i) => i.storage_path).filter(Boolean);
  if (paths.length) await supabase.storage.from(STORAGE_BUCKET).remove(paths);
  revalidateAll();
  return { ok: true };
}

export interface ImportActionResult {
  ok: boolean;
  importedCount: number;
  batchId?: string;
  imported: { localId: string; id: string; property_code: string; slug: string | null; title: string }[];
  errors: Record<string, string>;
  error?: string;
}

export async function importDraftsAction(input: {
  drafts: ImportDraft[];
  rawText: string;
}): Promise<ImportActionResult> {
  const auth = await getAdminContext();
  if (!auth.ok) {
    return { ok: false, importedCount: 0, imported: [], errors: {}, error: auth.error };
  }

  const selected = input.drafts.slice(0, 100);
  if (!selected.length) {
    return { ok: false, importedCount: 0, imported: [], errors: {}, error: 'Select at least one property to import.' };
  }

  const { supabase, context } = auth;
  const { data: batch, error: batchErr } = await supabase
    .from('import_batches')
    .insert({
      created_by: context.userId,
      raw_text: String(input.rawText || '').slice(0, 100000),
      property_count: selected.length,
    })
    .select('id')
    .single();

  if (batchErr || !batch) {
    return { ok: false, importedCount: 0, imported: [], errors: {}, error: batchErr?.message || 'Could not create import batch.' };
  }

  const imported: ImportActionResult['imported'] = [];
  const errors: Record<string, string> = {};

  for (const draft of selected) {
    const fields: PropertyFieldsData = {
      ...draft.data,
      is_published: Boolean(draft.data.is_published),
      title: draft.data.title.trim() || composeDraftTitle(draft.data) || 'Property Listing',
    };
    const parsed = propertyFormSchema.safeParse(fields);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      errors[draft.localId] = `${issue.path.join('.')}: ${issue.message}`;
      continue;
    }

    const row = fieldsToPropertyRow(fields);
    const { data: created, error: propErr } = await supabase
      .from('properties')
      .insert({
        ...row,
        import_batch_id: batch.id,
        created_by: context.userId,
      })
      .select('id, property_code, slug')
      .single();

    if (propErr || !created) {
      errors[draft.localId] = propErr?.message || 'Insert failed';
      continue;
    }

    const privPayload = {
      property_id: created.id,
      ...privateFieldsToRow(draft.privateData, draft.sourceText),
      updated_at: new Date().toISOString(),
    };
    const { error: privErr } = await supabase.from('property_private_details').insert(privPayload);
    if (privErr) {
      console.error('Import private details failed:', privErr.message);
    }

    imported.push({
      localId: draft.localId,
      id: created.id,
      property_code: created.property_code,
      slug: created.slug,
      title: fields.title,
    });
  }

  await supabase.from('import_batches').update({ property_count: imported.length }).eq('id', batch.id);
  revalidateAll();

  return {
    ok: imported.length > 0,
    importedCount: imported.length,
    batchId: batch.id,
    imported,
    errors,
  };
}

export interface SettingsSaveResult {
  ok: boolean;
  error?: string;
}

export async function updateSiteSettingsAction(values: {
  site_name: string;
  tagline: string;
  whatsapp_number: string;
  contact_email: string;
  contact_address: string;
  business_hours: string;
  hero_title: string;
  hero_subtitle: string;
}): Promise<SettingsSaveResult> {
  const auth = await getAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = siteSettingsFormSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'Please fix the highlighted fields.' };
  }

  const whatsappDigits = normalizeWhatsAppNumber(parsed.data.whatsapp_number);
  const nullIfBlank = (s: string) => (s.trim() ? s.trim() : null);

  const { error } = await auth.supabase
    .from('site_settings')
    .update({
      site_name: parsed.data.site_name.trim(),
      tagline: nullIfBlank(parsed.data.tagline),
      whatsapp_number: whatsappDigits, // DB constraint allows '' or pure 8-15 digit string
      contact_email: nullIfBlank(parsed.data.contact_email),
      contact_address: nullIfBlank(parsed.data.contact_address),
      business_hours: nullIfBlank(parsed.data.business_hours),
      hero_title: nullIfBlank(parsed.data.hero_title),
      hero_subtitle: nullIfBlank(parsed.data.hero_subtitle),
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1);

  if (error) return { ok: false, error: error.message };
  revalidateAll();
  return { ok: true };
}

export async function listImportBatches(limit = 10) {
  const auth = await getAdminContext();
  if (!auth.ok) return [];
  const { data } = await auth.supabase
    .from('import_batches')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 50));
  return data ?? [];
}

void PROPERTY_CATEGORIES;
void LISTING_TYPES;
