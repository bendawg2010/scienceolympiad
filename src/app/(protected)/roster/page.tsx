import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { can } from '@/lib/permissions'
import type { Role } from '@/lib/permissions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MemberTable } from '@/components/app/MemberTable'
import type { Member } from '@/components/app/MemberTable'

export default async function RosterPage() {
  const supabase = await createClient()

  // Get current user's role
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = (currentProfile?.role ?? 'member') as Role

  // Roster is visible to all — but actions shown only to coach/captain
  const showActions = can(role, 'roster:admin')

  // Fetch all active profiles (archived members excluded from roster)
  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, created_at, archived_at')
    .is('archived_at', null)
    .order('role', { ascending: true })
    .order('full_name', { ascending: true })

  if (error) {
    return (
      <div className="text-center py-12 text-red-600">
        Error loading roster: {error.message}
      </div>
    )
  }

  const members: Member[] = (profiles ?? []).map((p) => ({
    id: p.id,
    fullName: p.full_name,
    role: p.role as 'coach' | 'captain' | 'member',
    createdAt: p.created_at,
    archivedAt: p.archived_at,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Team Roster</h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          {members.length} active member{members.length !== 1 ? 's' : ''}
        </p>
      </div>

      <Card className="rounded-xl border-zinc-200 shadow-sm overflow-hidden">
        <CardHeader className="bg-zinc-50 border-b border-zinc-200 px-6 py-4">
          <CardTitle className="text-sm font-semibold text-zinc-700 uppercase tracking-wide">Active Members</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <MemberTable members={members} showActions={showActions} />
        </CardContent>
      </Card>
    </div>
  )
}
