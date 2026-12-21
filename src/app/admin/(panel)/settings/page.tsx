import { createClient } from '@/lib/supabase/server';
import SettingsClient from '@/components/admin/SettingsClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Site Settings — Admin' };

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from('site_settings').select('*').eq('id', 1).maybeSingle();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">Site Settings</h1>
        <p className="mt-1 text-sm text-stone-600">
          Manage the WhatsApp business number used in enquiry buttons, public homepage text and your admin password.
        </p>
      </div>
      <SettingsClient
        initialSettings={{
          site_name: String(data?.site_name ?? 'Real Estate Pro'),
          tagline: String(data?.tagline ?? ''),
          whatsapp_number: String(data?.whatsapp_number ?? ''),
          contact_email: String(data?.contact_email ?? ''),
          contact_address: String(data?.contact_address ?? ''),
          business_hours: String(data?.business_hours ?? ''),
          hero_title: String(data?.hero_title ?? ''),
          hero_subtitle: String(data?.hero_subtitle ?? ''),
        }}
      />
    </div>
  );
}
