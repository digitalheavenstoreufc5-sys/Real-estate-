import Link from 'next/link';
import type { SiteSettings } from '@/lib/types';

export default function SiteFooter({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="mt-20 border-t border-sand-200 bg-brand-950 text-brand-50">
      <div className="container-site grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <img src="/images/easyrentz-logo.jpg" alt="EasyRentz Rental Advisors logo" width={56} height={56} className="h-14 w-14 shrink-0 rounded-full object-cover" />
            <h3 className="text-lg font-extrabold text-white">{settings.site_name}</h3>
          </div>
          {settings.tagline ? <p className="mt-2 text-sm text-brand-100/85">{settings.tagline}</p> : null}
          <p className="mt-4 text-xs text-brand-200/70">
            All listings shown here are currently marked available by our team.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-xs font-bold tracking-wider text-brand-200 uppercase">Explore</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/properties?listing_type=sale" className="hover:text-white">Properties for Sale</Link></li>
            <li><Link href="/properties?listing_type=rent" className="hover:text-white">Properties for Rent</Link></li>
            <li><Link href="/properties?listing_type=lease" className="hover:text-white">Properties for Lease</Link></li>
            <li><Link href="/properties" className="hover:text-white">Browse Full Catalogue</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-xs font-bold tracking-wider text-brand-200 uppercase">Categories</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/properties?category=residential" className="hover:text-white">Residential Homes</Link></li>
            <li><Link href="/properties?category=commercial" className="hover:text-white">Commercial Spaces</Link></li>
            <li><Link href="/properties?category=industrial" className="hover:text-white">Industrial & Warehouse</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-xs font-bold tracking-wider text-brand-200 uppercase">Contact</h4>
          <ul className="space-y-2 text-sm text-brand-100/90">
            {settings.contact_address ? <li>{settings.contact_address}</li> : null}
            {settings.contact_email ? <li><a href={`mailto:${settings.contact_email}`} className="hover:text-white">{settings.contact_email}</a></li> : null}
            {settings.business_hours ? <li>{settings.business_hours}</li> : null}
            {!settings.contact_address && !settings.contact_email && !settings.business_hours ? (
              <li>Click the WhatsApp enquiry button on any listing to enquire directly.</li>
            ) : null}
          </ul>
          <Link href="/admin/login" className="mt-4 inline-block text-xs font-semibold text-brand-200 underline-offset-4 hover:underline">
            Admin Panel Login
          </Link>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-brand-200/60">
        © {new Date().getFullYear()} {settings.site_name}. All rights reserved.
      </div>
    </footer>
  );
}
