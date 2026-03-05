import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // First-login redirect: member must change temporary password
  if (user.user_metadata?.must_change_password) {
    redirect('/change-password')
  }

  return <>{children}</>
}
