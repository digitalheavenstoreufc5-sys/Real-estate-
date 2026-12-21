import { listImportBatches } from '@/app/admin/actions';
import { IMPORTER_SAMPLES } from '@/lib/importer/samples';
import ImporterClient from '@/components/admin/ImporterClient';
import type { ImportBatch } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'WhatsApp Importer — Admin' };

export default async function ImporterPage() {
  const batches = (await listImportBatches(10)) as ImportBatch[];
  return <ImporterClient samples={IMPORTER_SAMPLES} recentBatches={batches} />;
}
