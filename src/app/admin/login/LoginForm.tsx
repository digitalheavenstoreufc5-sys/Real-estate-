'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginForm({
  nextPath,
  initialError,
}: {
  nextPath: string;
  initialError?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError || '');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const supabase = createClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) {
        setError(signInErr.message || 'Invalid email or password. Please try again.');
        setBusy(false);
        return;
      }

      const { data: isAdmin, error: adminErr } = await supabase.rpc('is_admin');
      if (adminErr || isAdmin !== true) {
        await supabase.auth.signOut({ scope: 'local' });
        setError('You are signed in, but this email is not authorised in admin_users. Access denied.');
        setBusy(false);
        return;
      }

      const target = searchParams.get('next');
      const destination = target && target.startsWith('/admin') ? target : nextPath || '/admin';
      router.replace(destination);
      router.refresh();
    } catch (err) {
      setError((err as Error)?.message || 'Sign-in failed unexpectedly. Please try again.');
      setBusy(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="admin-email" className="label">Admin Email</label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@example.com"
          data-testid="login-email"
        />
      </div>
      <div>
        <label htmlFor="admin-password" className="label">Password</label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          data-testid="login-password"
        />
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-semibold text-rose-800" role="alert" data-testid="login-error">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="btn-primary btn-lg w-full"
        data-testid="login-submit"
      >
        {busy ? 'Signing in…' : 'Sign In to Admin Panel'}
      </button>
    </form>
  );
}
