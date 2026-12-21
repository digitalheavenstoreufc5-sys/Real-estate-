'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { passwordUpdateSchema } from '@/lib/validation';

export default function ResetPasswordPage() {
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setHasSession(Boolean(data.user)));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    const v = passwordUpdateSchema.safeParse({ password, confirm });
    if (!v.success) {
      setError(v.error.issues[0].message);
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) setError(err.message);
    else {
      setMsg('Password updated successfully. You can now sign in with your new password.');
      await supabase.auth.signOut();
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-950 px-4 py-10">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-xl font-extrabold text-stone-900">Choose a New Password</h1>
        {hasSession === false ? (
          <p className="mt-4 text-sm text-rose-700">This reset link is invalid or has expired. Please request a new password reset email.</p>
        ) : hasSession === null ? (
          <p className="mt-4 text-sm text-stone-500">Checking session…</p>
        ) : (
          <form method="post" onSubmit={submit} className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="new-password">New password</label>
              <input id="new-password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            </div>
            <div>
              <label className="label" htmlFor="confirm-password">Confirm password</label>
              <input id="confirm-password" type="password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </div>
            {error ? <p className="text-xs font-semibold text-rose-700" role="alert">{error}</p> : null}
            {msg ? <p className="text-xs font-semibold text-emerald-700">{msg}</p> : null}
            <button type="submit" disabled={busy} className="btn-primary btn-md w-full">{busy ? 'Updating…' : 'Update Password'}</button>
          </form>
        )}
        <Link href="/admin/login" className="mt-5 inline-block text-xs font-semibold text-brand-700 hover:underline">Go to Login</Link>
      </div>
    </main>
  );
}
