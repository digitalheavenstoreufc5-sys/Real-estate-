'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle, Save, ShieldCheck } from 'lucide-react';
import { updateSiteSettingsAction } from '@/app/admin/actions';
import { normalizeWhatsAppNumber } from '@/lib/whatsapp';
import { createClient } from '@/lib/supabase/client';
import { passwordUpdateSchema } from '@/lib/validation';

interface Values {
  site_name: string;
  tagline: string;
  whatsapp_number: string;
  contact_email: string;
  contact_address: string;
  business_hours: string;
  hero_title: string;
  hero_subtitle: string;
}

export default function SettingsClient({ initialSettings }: { initialSettings: Values }) {
  const router = useRouter();
  const [vals, setVals] = useState<Values>(initialSettings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [pwd, setPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  const set = (k: keyof Values, v: string) => setVals((prev) => ({ ...prev, [k]: v }));

  const previewDigits = normalizeWhatsAppNumber(vals.whatsapp_number);

  async function submitSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    const res = await updateSiteSettingsAction(vals);
    setBusy(false);
    if (!res.ok) setError(res.error || 'Failed to save settings.');
    else {
      setSuccess('Site settings saved! Public WhatsApp enquiry buttons now use your saved number.');
      router.refresh();
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    const parsed = passwordUpdateSchema.safeParse({ password: pwd, confirm: confirmPwd });
    if (!parsed.success) {
      setPwdErr(parsed.error.issues[0].message);
      return;
    }
    setPwdBusy(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.updateUser({ password: pwd });
    setPwdBusy(false);
    if (err) setPwdErr(err.message);
    else {
      setPwdMsg('Password changed successfully via Supabase Auth.');
      setPwd('');
      setConfirmPwd('');
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <div className="xl:col-span-2">
        <form method="post" onSubmit={submitSettings} className="card space-y-5 p-6" data-testid="settings-form">
          <h2 className="text-lg font-bold text-stone-900">General & WhatsApp Enquiry Settings</h2>

          {error ? <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-800" role="alert" data-testid="settings-error">{error}</div> : null}
          {success ? <div className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800" role="status" data-testid="settings-success">{success}</div> : null}

          <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4">
            <label htmlFor="settings-wa" className="label text-brand-900">
              <MessageCircle className="mr-1 inline h-4 w-4" /> WhatsApp Enquiry Number (business/admin receiving enquiries)
            </label>
            <input
              id="settings-wa"
              name="whatsapp_number"
              type="text"
              inputMode="tel"
              value={vals.whatsapp_number}
              onChange={(e) => set('whatsapp_number', e.target.value)}
              className="input"
              placeholder="e.g. 919876543210 or 9876543210 (10-digit Indian numbers add +91 automatically)"
              data-testid="settings-whatsapp-number"
            />
            <p className="mt-2 text-xs text-stone-600">
              Public catalogue and detail buttons build links like{' '}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-brand-800" data-testid="wa-preview-url">
                https://wa.me/{previewDigits || '<number>'}?text=Property%20ID...
              </code>
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Allowed on the server: pure digits (8–15 digits after country code normalization) or blank. Leave blank to open WhatsApp&apos;s share picker.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="settings-site-name">Site Name</label>
              <input id="settings-site-name" name="site_name" type="text" className="input" value={vals.site_name} onChange={(e) => set('site_name', e.target.value)} required />
            </div>
            <div>
              <label className="label" htmlFor="settings-tagline">Tagline</label>
              <input id="settings-tagline" name="tagline" type="text" className="input" value={vals.tagline} onChange={(e) => set('tagline', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="settings-hero-title">Homepage Hero Title (leave blank for default)</label>
              <input id="settings-hero-title" name="hero_title" type="text" className="input" value={vals.hero_title} onChange={(e) => set('hero_title', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="settings-hero-subtitle">Homepage Hero Subtitle (leave blank for default)</label>
              <textarea id="settings-hero-subtitle" name="hero_subtitle" rows={2} className="input" value={vals.hero_subtitle} onChange={(e) => set('hero_subtitle', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="settings-email">Contact Email</label>
              <input id="settings-email" name="contact_email" type="email" className="input" value={vals.contact_email} onChange={(e) => set('contact_email', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="settings-hours">Business Hours</label>
              <input id="settings-hours" name="business_hours" type="text" className="input" value={vals.business_hours} onChange={(e) => set('business_hours', e.target.value)} placeholder="e.g. Mon–Sat, 10 AM – 7 PM" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="settings-address">Office / Contact Address</label>
              <input id="settings-address" name="contact_address" type="text" className="input" value={vals.contact_address} onChange={(e) => set('contact_address', e.target.value)} />
            </div>
          </div>

          <button type="submit" className="btn-primary btn-md" disabled={busy} data-testid="save-settings-btn">
            <Save className="h-4 w-4" /> {busy ? 'Saving…' : 'Save Settings'}
          </button>
        </form>
      </div>

      <div>
        <form method="post" onSubmit={changePassword} className="card space-y-4 p-6" data-testid="password-form">
          <h2 className="flex items-center gap-2 text-base font-bold text-stone-900">
            <ShieldCheck className="h-4 w-4 text-brand-700" /> Admin Security
          </h2>
          <p className="text-xs text-stone-600">Change the password for your currently signed-in admin account (handled by Supabase Auth).</p>
          <div>
            <label className="label" htmlFor="pwd-new">New password</label>
            <input id="pwd-new" type="password" className="input" value={pwd} onChange={(e) => setPwd(e.target.value)} minLength={8} required />
          </div>
          <div>
            <label className="label" htmlFor="pwd-confirm">Confirm password</label>
            <input id="pwd-confirm" type="password" className="input" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} minLength={8} required />
          </div>
          {pwdErr ? <p className="text-xs font-semibold text-rose-700" role="alert">{pwdErr}</p> : null}
          {pwdMsg ? <p className="text-xs font-semibold text-emerald-700" data-testid="password-success">{pwdMsg}</p> : null}
          <button type="submit" className="btn-secondary btn-md w-full" disabled={pwdBusy}>
            {pwdBusy ? 'Updating…' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
