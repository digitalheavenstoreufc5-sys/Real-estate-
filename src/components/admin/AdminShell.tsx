'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Building2,
  ExternalLink,
  LayoutDashboard,
  List,
  LogOut,
  Menu,
  Plus,
  Settings,
  MessageSquare,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/properties', label: 'All Properties', icon: List, exact: true },
  { href: '/admin/properties/new', label: 'Add Property', icon: Plus, exact: false },
  { href: '/admin/import', label: 'WhatsApp Importer', icon: MessageSquare, exact: false },
  { href: '/admin/settings', label: 'Settings', icon: Settings, exact: false },
];

export default function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace('/admin/login');
    router.refresh();
  }

  const isActive = (item: (typeof NAV)[number]) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  const navBody = (
    <nav className="space-y-1 px-3" aria-label="Admin navigation">
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              active
                ? 'bg-brand-700 text-white shadow-sm'
                : 'text-stone-700 hover:bg-brand-50 hover:text-brand-900'
            }`}
            data-testid={`nav-${item.href.replace(/\//g, '-').replace(/^-/, '') || 'dashboard'}`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
      <div className="my-3 border-t border-sand-200" />
      <Link
        href="/"
        target="_blank"
        className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-stone-600 hover:bg-sand-100"
      >
        <ExternalLink className="h-4 w-4" /> View Public Website
      </Link>
    </nav>
  );

  return (
    <div className="min-h-screen bg-sand-100/60">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-sand-200 bg-white px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="inline-flex items-center gap-2 rounded-lg border border-sand-200 px-3 py-2 text-sm font-semibold text-stone-800"
          data-testid="admin-mobile-menu"
          aria-expanded={open}
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          Menu
        </button>
        <span className="text-sm font-extrabold text-brand-900">Real Estate Pro Admin</span>
        <Link href="/admin/properties/new" className="text-xs font-bold text-brand-700">+ New</Link>
      </div>

      {open ? (
        <div className="fixed inset-x-0 top-14 z-20 max-h-[80vh] overflow-y-auto border-b border-sand-200 bg-white py-4 shadow-xl lg:hidden">
          {navBody}
          <div className="px-6 pt-4">
            <button type="button" onClick={signOut} className="btn-secondary btn-sm w-full">
              <LogOut className="h-4 w-4" /> Sign Out ({email})
            </button>
          </div>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-[1440px]">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-sand-200 bg-white py-6 lg:flex">
          <div>
            <Link href="/admin" className="mb-6 flex items-center gap-2.5 px-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-white">
                <Building2 className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-extrabold text-stone-900">Real Estate Pro</span>
                <span className="block text-[10px] font-bold tracking-wider text-brand-700 uppercase">Admin Console</span>
              </span>
            </Link>
            {navBody}
          </div>
          <div className="border-t border-sand-200 px-5 pt-4">
            <p className="truncate text-xs font-semibold text-stone-700" title={email}>{email}</p>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="btn-secondary btn-sm mt-3 w-full"
              data-testid="logout-btn"
            >
              <LogOut className="h-3.5 w-3.5" /> {signingOut ? 'Signing out…' : 'Sign Out'}
            </button>
          </div>
        </aside>

        <main id="main-content" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
