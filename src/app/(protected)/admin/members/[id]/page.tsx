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
      <nav className="text-sm text-zinc-500">
        <Link href="/admin" className="hover:text-zinc-900">Admin</Link>
        {' / '}
        <span>{member.full_name}</span>
      </nav>

      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{member.full_name}</h1>
        {memberRole === 'coach' && <Badge variant="blue">Coach</Badge>}
        {memberRole === 'captain' && <Badge variant="amber">Captain</Badge>}
        {memberRole === 'member' && <Badge variant="slate">Member</Badge>}
        {member.archived_at && <Badge variant="destructive">Deactivated</Badge>}
      </div>

      {/* Reset Password */}
      <Card id="reset-password">
        <CardHeader>
          <CardTitle className="text-base">Reset Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={resetMemberPassword} className="space-y-4">
            <input type="hidden" name="memberId" value={member.id} />
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                name="newPassword"
                type="password"
                placeholder="Minimum 8 characters"
                minLength={8}
                required
              />
            </div>
            <Button type="submit">Reset Password</Button>
          </form>
        </CardContent>
      </Card>

      {/* Change Role */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Change Role</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={changeMemberRole} className="space-y-4">
            <input type="hidden" name="memberId" value={member.id} />
            <div className="space-y-2">
              <Label>Role</Label>
              <RoleSelector name="newRole" value={memberRole} />
            </div>
            <Button type="submit">Save Role</Button>
          </form>
        </CardContent>
      </Card>

      {/* Deactivate Account — Danger Zone */}
      <Card className="border-red-200 dark:border-red-900">
        <CardHeader>
          <CardTitle className="text-base text-red-600">Danger Zone</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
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
