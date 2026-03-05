export type Role = 'coach' | 'captain' | 'member'

export type Action =
  | 'members:create'
  | 'members:resetPassword'
  | 'members:deactivate'
  | 'members:changeRole'
  | 'roster:read'
  | 'roster:admin'

const PERMISSIONS: Record<Role, Action[]> = {
  coach: [
    'members:create',
    'members:resetPassword',
    'members:deactivate',
    'members:changeRole',
    'roster:read',
    'roster:admin',
  ],
  captain: ['roster:read', 'roster:admin'],
  member: ['roster:read'],
}

export function can(role: Role, action: Action): boolean {
  return PERMISSIONS[role]?.includes(action) ?? false
}
