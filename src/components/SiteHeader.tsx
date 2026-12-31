import Link from 'next/link';
import { Building2, Menu, PhoneCall } from 'lucide-react';
import { normalizeWhatsAppNumber } from '@/lib/whatsapp';

export default function SiteHeader({
  siteName,
  whatsappNumber,
}: {
  siteName: string;
  whatsappNumber: string;
}) {
  const waDigits = normalizeWhatsAppNumber(whatsappNumber);
  const navItems = [
    { href: '/', label: 'Home' },
    { href: '/properties', label: 'All Properties' },
    { href: '/properties?listing_type=sale', label: 'Buy' },
    { href: '/properties?listing_type=rent', label: 'Rent' },
    { href: '/properties?listing_type=lease', label: 'Lease' },
    { href: '/properties?category=commercial', label: 'Commercial' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-stone-800 bg-stone-950/95 backdrop-blur">
      <div className="container-site flex h-16 items-center justify-between gap-4 sm:h-[4.5rem]">
        <Link href="/" className="flex items-center gap-2.5" data-testid="site-logo">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-white sm:text-lg">{siteName}</span>
            <span className="block text-[10px] font-semibold tracking-wider text-brand-300 uppercase">Sale · Rent · Lease</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-stone-200 transition hover:bg-stone-800 hover:text-brand-300"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {waDigits ? (
            <a
              href={`https://wa.me/${waDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary btn-sm sm:btn-md hidden sm:inline-flex"
            >
              <PhoneCall className="h-4 w-4" />
              WhatsApp Us
            </a>
          ) : null}
          <Link href="/admin" className="hidden text-xs font-semibold text-stone-300 hover:text-brand-300 md:inline-block">
            Admin
          </Link>

          <details className="group relative lg:hidden">
            <summary className="flex h-10 w-10 list-none items-center justify-center rounded-xl border border-sand-200 bg-white text-stone-800 [&::-webkit-details-marker]:hidden cursor-pointer">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Open menu</span>
            </summary>
            <div className="absolute right-0 mt-3 w-64 rounded-2xl border border-sand-200 bg-white p-3 shadow-xl">
              <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                {navItems.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="rounded-lg px-3 py-2.5 text-sm font-semibold text-stone-800 hover:bg-brand-50 hover:text-brand-800"
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="my-1 border-t border-sand-200" />
                <Link href="/admin" className="rounded-lg px-3 py-2 text-xs font-semibold text-stone-500 hover:bg-sand-100">
                  Admin Login
                </Link>
              </nav>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
