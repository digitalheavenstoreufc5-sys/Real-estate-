import { getPublicSiteSettings } from '@/lib/public-properties';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const settings = await getPublicSiteSettings();
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader siteName={settings.site_name} whatsappNumber={settings.whatsapp_number} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
