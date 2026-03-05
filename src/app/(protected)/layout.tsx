import Link from 'next/link'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { can } from '@/lib/permissions'
import type { Role } from '@/lib/permissions'
import { logout } from '@/server/actions/auth'
import { Button } from '@/components/ui/button'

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
    <div className="min-h-screen flex flex-col">
      {/* Navigation header */}
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            {/* Logo and app name */}
            <div className="flex items-center gap-3">
              <Image
                src="/behs-logo.svg"
                alt="BEHS"
                width={32}
                height={32}
                className="h-8 w-8"
              />
              <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-50 hidden sm:inline">
                Science Olympiad Team Manager
              </span>
              <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-50 sm:hidden">
                SO Team Manager
              </span>
            </div>

            {/* Navigation links */}
            <nav className="flex items-center gap-1">
              <Link
                href="/dashboard"
                className="px-3 py-2 text-sm font-medium text-zinc-600 rounded-md hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/roster"
                className="px-3 py-2 text-sm font-medium text-zinc-600 rounded-md hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Roster
              </Link>
              {isCoach && (
                <Link
                  href="/admin"
                  className="px-3 py-2 text-sm font-medium text-zinc-600 rounded-md hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                >
                  Admin
                </Link>
              )}
              <form action={logout}>
                <Button type="submit" variant="ghost" size="sm" className="text-zinc-500">
                  Sign out
                </Button>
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
