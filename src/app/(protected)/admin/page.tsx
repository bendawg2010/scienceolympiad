import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { can } from '@/lib/permissions'
import type { Role } from '@/lib/permissions'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MemberTable } from '@/components/app/MemberTable'
import type { Member } from '@/components/app/MemberTable'

export default async function AdminPage() {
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
  if (!can(role, 'members:create')) {
    redirect('/dashboard')
  }

  // Fetch all profiles including archived (admin sees all)
  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, created_at, archived_at')
    .order('created_at', { ascending: false })

  if (error) {
    return (
      <div className="text-center py-12 text-red-600">
        Error loading members: {error.message}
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

  const activeCount = members.filter((m) => !m.archivedAt).length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Member Management</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {activeCount} active member{activeCount !== 1 ? 's' : ''}
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/members/new">Add Member</Link>
        </Button>
      </div>

      <Card className="rounded-xl border-zinc-200 shadow-sm overflow-hidden">
        <CardHeader className="bg-zinc-50 border-b border-zinc-200 px-6 py-4">
          <CardTitle className="text-sm font-semibold text-zinc-700 uppercase tracking-wide">All Members</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <MemberTable members={members} showActions={true} />
        </CardContent>
      </Card>
    </div>
  )
}
