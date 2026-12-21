import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getAdminContext } from '@/lib/admin-auth';
import AdminShell from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const auth = await getAdminContext();
  if (!auth.ok) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      redirect('/admin/login?error=not_admin');
    }
    redirect('/admin/login');
  }

  return <AdminShell email={auth.context.email}>{children}</AdminShell>;
}
