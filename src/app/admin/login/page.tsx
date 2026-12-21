import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminContext } from '@/lib/admin-auth';
import LoginForm from './LoginForm';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Admin Login — Real Estate Pro' };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawNext = typeof sp.next === 'string' ? sp.next : '/admin';
  const nextPath = rawNext.startsWith('/admin') ? rawNext : '/admin';
  const initialError =
    sp.error === 'not_admin'
      ? 'This account is signed in with Supabase Auth, but is not on the admin_users allowlist. Please sign in with an authorised admin.'
      : undefined;

  const auth = await getAdminContext();
  if (auth.ok) redirect(nextPath);

  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 px-4 py-10 sm:justify-center">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center text-white">
          <p className="text-xs font-bold tracking-widest text-brand-200 uppercase">Real Estate Pro</p>
          <h1 className="mt-2 text-3xl font-extrabold">Admin Panel</h1>
          <p className="mt-1 text-sm text-brand-100/80">Sign in to manage properties, WhatsApp imports and site settings.</p>
        </div>
        <div className="card p-6 sm:p-8 shadow-2xl">
          <Suspense fallback={<div className="py-10 text-center text-sm text-stone-500">Loading sign-in form…</div>}>
            <LoginForm nextPath={nextPath} initialError={initialError} />
          </Suspense>
          <div className="mt-5 flex items-center justify-between text-xs text-stone-500">
            <Link href="/admin/forgot-password" className="font-semibold text-brand-700 hover:underline">Forgot password?</Link>
            <Link href="/" className="font-semibold text-stone-600 hover:text-brand-700">← Back to website</Link>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-brand-100/70">
          Access is restricted to authorised admins via Supabase Auth and server-side allowlist checks.
        </p>
      </div>
    </main>
  );
}
