'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { can, type Role } from '@/lib/permissions'
import { z } from 'zod'

// Helper: get current user's role from profiles table (not JWT — avoids stale role issue)
async function getCurrentUserRole(): Promise<{ userId: string; role: Role }> {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Unauthenticated')

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  if (profileError || !profile) throw new Error('Profile not found')

  return { userId: user.id, role: profile.role as Role }
}

const createMemberSchema = z.object({
  email: z.string().email('Invalid email'),
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['coach', 'captain', 'member']).default('member'),
})

export async function createMember(formData: FormData) {
  const { role } = await getCurrentUserRole()
  if (!can(role, 'members:create')) throw new Error('Forbidden')

  const result = createMemberSchema.safeParse({
    email: formData.get('email'),
    fullName: formData.get('fullName'),
    role: formData.get('role') ?? 'member',
  })
  if (!result.success) throw new Error(result.error.issues[0].message)

  const { email, fullName, role: memberRole } = result.data

  // Generate temporary password (coach will reset or member changes on first login)
  const tempPassword = `Temp${Math.random().toString(36).slice(2, 10)}!`

  const adminClient = createAdminClient()
  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,              // Skip email verification — coach manages membership
    user_metadata: {
      full_name: fullName,
      must_change_password: true,     // First-login redirect triggers on this flag
    },
  })
  if (error) throw new Error(`Failed to create auth user: ${error.message}`)

  // Explicit profile insert (not relying solely on trigger — more debuggable)
  const supabase = await createClient()
  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({
      id: data.user.id,
      full_name: fullName,
      role: memberRole,
    })
  if (profileError) throw new Error(`Failed to create profile: ${profileError.message}`)

  revalidatePath('/admin')
  return { tempPassword }  // Return so coach can share it with the new member
}

const resetPasswordSchema = z.object({
  memberId: z.string().uuid(),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
})

export async function resetMemberPassword(formData: FormData) {
  const { role } = await getCurrentUserRole()
  if (!can(role, 'members:resetPassword')) throw new Error('Forbidden')

  const result = resetPasswordSchema.safeParse({
    memberId: formData.get('memberId'),
    newPassword: formData.get('newPassword'),
  })
  if (!result.success) throw new Error(result.error.issues[0].message)

  const adminClient = createAdminClient()
  const { error } = await adminClient.auth.admin.updateUserById(result.data.memberId, {
    password: result.data.newPassword,
  })
  if (error) throw new Error(`Failed to reset password: ${error.message}`)

  revalidatePath('/admin')
}

export async function deactivateMember(memberId: string) {
  const { role } = await getCurrentUserRole()
  if (!can(role, 'members:deactivate')) throw new Error('Forbidden')

  if (!z.string().uuid().safeParse(memberId).success) throw new Error('Invalid member ID')

  const adminClient = createAdminClient()
  const { error: banError } = await adminClient.auth.admin.updateUserById(memberId, {
    ban_duration: '876000h',  // ~100 years = effectively permanent deactivation
  })
  if (banError) throw new Error(`Failed to deactivate auth user: ${banError.message}`)

  // Set archived_at on profile (soft-delete marker, also hides from RLS SELECT policy)
  const supabase = await createClient()
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', memberId)
  if (profileError) throw new Error(`Failed to archive profile: ${profileError.message}`)

  revalidatePath('/admin')
}

const changeRoleSchema = z.object({
  memberId: z.string().uuid(),
  newRole: z.enum(['coach', 'captain', 'member']),
})

export async function changeMemberRole(formData: FormData) {
  const { role } = await getCurrentUserRole()
  if (!can(role, 'members:changeRole')) throw new Error('Forbidden')

  const result = changeRoleSchema.safeParse({
    memberId: formData.get('memberId'),
    newRole: formData.get('newRole'),
  })
  if (!result.success) throw new Error(result.error.issues[0].message)

  const supabase = await createClient()
  const { error } = await supabase
    .from('profiles')
    .update({ role: result.data.newRole })
    .eq('id', result.data.memberId)
  if (error) throw new Error(`Failed to change role: ${error.message}`)

  revalidatePath('/admin')
  revalidatePath('/roster')
}
