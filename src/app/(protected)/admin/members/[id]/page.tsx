import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { can } from '@/lib/permissions'
import type { Role } from '@/lib/permissions'
import { resetMemberPassword, changeMemberRole } from '@/server/actions/members'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { RoleSelector } from '@/components/app/RoleSelector'
import { DeactivateButton } from './DeactivateButton'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditMemberPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  // Auth guard
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const callerRole = (currentProfile?.role ?? 'member') as Role
  if (!can(callerRole, 'members:create')) {
    redirect('/dashboard')
  }

  // Fetch target member profile
  const { data: member } = await supabase
    .from('profiles')
    .select('id, full_name, role, created_at, archived_at')
    .eq('id', id)
    .single()

  if (!member) notFound()

  const memberRole = member.role as 'coach' | 'captain' | 'member'

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <nav className="text-sm text-zinc-500 flex items-center gap-1.5">
        <Link href="/admin" className="hover:text-[#1B5E20] transition-colors cursor-pointer">Admin</Link>
        <span>/</span>
        <span className="text-zinc-900 font-medium">{member.full_name}</span>
      </nav>

      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-2xl font-bold text-zinc-900">{member.full_name}</h1>
        {memberRole === 'coach' && <Badge variant="blue">Coach</Badge>}
        {memberRole === 'captain' && <Badge variant="amber">Captain</Badge>}
        {memberRole === 'member' && <Badge variant="slate">Member</Badge>}
        {member.archived_at && <Badge variant="destructive">Deactivated</Badge>}
      </div>

      {/* Reset Password */}
      <Card id="reset-password" className="rounded-xl border-zinc-200 shadow-sm">
        <CardHeader className="bg-zinc-50 border-b border-zinc-200 px-6 py-4">
          <CardTitle className="text-sm font-semibold text-zinc-700 uppercase tracking-wide">Reset Password</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <form action={resetMemberPassword} className="space-y-4">
            <input type="hidden" name="memberId" value={member.id} />
            <div className="space-y-1.5">
              <Label htmlFor="newPassword" className="text-sm font-medium text-zinc-700">New Password</Label>
              <Input
                id="newPassword"
                name="newPassword"
                type="password"
                placeholder="Minimum 8 characters"
                minLength={8}
                required
                className="h-10 border-zinc-200 focus-visible:ring-[#1B5E20]"
              />
            </div>
            <Button type="submit">Reset Password</Button>
          </form>
        </CardContent>
      </Card>

      {/* Change Role */}
      <Card className="rounded-xl border-zinc-200 shadow-sm">
        <CardHeader className="bg-zinc-50 border-b border-zinc-200 px-6 py-4">
          <CardTitle className="text-sm font-semibold text-zinc-700 uppercase tracking-wide">Change Role</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <form action={changeMemberRole} className="space-y-4">
            <input type="hidden" name="memberId" value={member.id} />
            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-zinc-700">Role</Label>
              <RoleSelector name="newRole" value={memberRole} />
            </div>
            <Button type="submit">Save Role</Button>
          </form>
        </CardContent>
      </Card>

      {/* Deactivate Account — Danger Zone */}
      <Card className="rounded-xl border-red-200 shadow-sm">
        <CardHeader className="bg-red-50 border-b border-red-200 px-6 py-4">
          <CardTitle className="text-sm font-semibold text-red-700 uppercase tracking-wide">Danger Zone</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-3">
          <p className="text-sm text-zinc-600">
            Deactivating this account will prevent {member.full_name} from logging in.
          </p>
          {member.archived_at ? (
            <p className="text-sm text-zinc-500 italic">This account is already deactivated.</p>
          ) : (
            <DeactivateButton memberId={member.id} memberName={member.full_name} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
