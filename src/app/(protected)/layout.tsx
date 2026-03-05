import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { can } from '@/lib/permissions'
import type { Role } from '@/lib/permissions'
import { logout } from '@/server/actions/auth'

async function getUserProfile() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single()

  return profile ? { ...profile, id: user.id } : null
}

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

  const profile = await getUserProfile()
  const role = (profile?.role ?? 'member') as Role
  const isCoach = can(role, 'members:create')

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50">
      {/* Navigation header */}
      <header className="bg-[#1B5E20] shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            {/* Logo and app name */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                BE
              </div>
              <span className="font-semibold text-white hidden sm:inline text-sm tracking-wide">
                Science Olympiad
              </span>
              <span className="font-semibold text-white sm:hidden text-sm">
                SO Team
              </span>
            </div>

            {/* Navigation links */}
            <nav className="flex items-center gap-1">
              <Link
                href="/dashboard"
                className="px-3 py-1.5 text-sm font-medium text-white/80 rounded-md hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                Dashboard
              </Link>
              <Link
                href="/roster"
                className="px-3 py-1.5 text-sm font-medium text-white/80 rounded-md hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                Roster
              </Link>
              {isCoach && (
                <Link
                  href="/admin"
                  className="px-3 py-1.5 text-sm font-medium text-white/80 rounded-md hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  Admin
                </Link>
              )}
              <form action={logout}>
                <button
                  type="submit"
                  className="ml-1 px-3 py-1.5 text-sm font-medium text-white/60 rounded-md hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  Sign out
                </button>
              </form>
            </nav>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}
