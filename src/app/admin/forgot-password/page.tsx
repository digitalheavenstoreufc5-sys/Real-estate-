'use client';

import Link from 'next/link';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const supabase = createClient();
      await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/admin/reset-password`,
      });
      setDone(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-950 px-4 py-10">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-xl font-extrabold text-stone-900">Reset Admin Password</h1>
        <p className="mt-1 text-sm text-stone-600">Enter your admin email to receive a password reset link.</p>
        {done ? (
          <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
            If <strong>{email}</strong> is registered, a reset link has been sent. You can close this page once you&apos;ve reset it.
          </div>
        ) : (
          <form method="post" onSubmit={submit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reset-email" className="label">Email</label>
              <input
                id="reset-email"
                type="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary btn-md w-full" disabled={busy}>
              {busy ? 'Sending…' : 'Send Reset Link'}
            </button>
          </form>
        )}
        <Link href="/admin/login" className="mt-5 inline-block text-xs font-semibold text-brand-700 hover:underline">← Back to Admin Login</Link>
      </div>
    </main>
  );
}
