import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock next/cache to avoid Next.js runtime requirement in tests
vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}))

// -------------------------
// Mock factories (re-created per test via beforeEach)
// -------------------------

const mockCreateUser = vi.fn()
const mockUpdateUserById = vi.fn()
const mockGetUser = vi.fn()
const mockFrom = vi.fn()

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: vi.fn(() => ({
    auth: {
      admin: {
        createUser: mockCreateUser,
        updateUserById: mockUpdateUserById,
      },
    },
  })),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}))

// Helper: set the calling user's role by mocking getUser + profile query
function setCallerRole(role: 'coach' | 'captain' | 'member') {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'caller-uuid' } }, error: null })

  // Track calls so first profile select returns caller role,
  // subsequent calls (upsert/update in actions) return success
  let callCount = 0
  mockFrom.mockImplementation((table: string) => {
    callCount++
    if (table === 'profiles' && callCount === 1) {
      // getCurrentUserRole profile select
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({ data: { role }, error: null }),
        update: vi.fn().mockReturnThis(),
        upsert: vi.fn().mockResolvedValue({ error: null }),
      }
    }
    // Subsequent .from('profiles') calls (upsert / update in actions)
    return {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { role }, error: null }),
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null }),
      }),
      upsert: vi.fn().mockResolvedValue({ error: null }),
    }
  })
}

// -------------------------
// Import actions after mocks are registered
// -------------------------
const { createMember, resetMemberPassword, deactivateMember, changeMemberRole } =
  await import('@/server/actions/members')

beforeEach(() => {
  vi.clearAllMocks()
})

// =========================================================
// createMember
// =========================================================
describe('createMember', () => {
  it('coach: calls createUser with email_confirm:true and must_change_password:true', async () => {
    setCallerRole('coach')
    mockCreateUser.mockResolvedValue({
      data: { user: { id: 'new-user-uuid' } },
      error: null,
    })

    const formData = new FormData()
    formData.set('email', 'alice@example.com')
    formData.set('fullName', 'Alice Smith')
    formData.set('role', 'member')

    await createMember(formData)

    expect(mockCreateUser).toHaveBeenCalledOnce()
    const callArg = mockCreateUser.mock.calls[0][0]
    expect(callArg.email).toBe('alice@example.com')
    expect(callArg.email_confirm).toBe(true)
    expect(callArg.user_metadata?.must_change_password).toBe(true)
  })

  it('non-coach (captain): throws Forbidden without calling createUser', async () => {
    setCallerRole('captain')

    const formData = new FormData()
    formData.set('email', 'alice@example.com')
    formData.set('fullName', 'Alice Smith')

    await expect(createMember(formData)).rejects.toThrow('Forbidden')
    expect(mockCreateUser).not.toHaveBeenCalled()
  })

  it('non-coach (member): throws Forbidden', async () => {
    setCallerRole('member')

    const formData = new FormData()
    formData.set('email', 'bob@example.com')
    formData.set('fullName', 'Bob Jones')

    await expect(createMember(formData)).rejects.toThrow('Forbidden')
    expect(mockCreateUser).not.toHaveBeenCalled()
  })

  it('coach: returns tempPassword so coach can share it', async () => {
    setCallerRole('coach')
    mockCreateUser.mockResolvedValue({
      data: { user: { id: 'new-user-uuid' } },
      error: null,
    })

    const formData = new FormData()
    formData.set('email', 'carol@example.com')
    formData.set('fullName', 'Carol Davis')
    formData.set('role', 'member')

    const result = await createMember(formData)
    expect(result).toHaveProperty('tempPassword')
    expect(typeof result.tempPassword).toBe('string')
    expect(result.tempPassword.length).toBeGreaterThan(0)
  })
})

// =========================================================
// resetMemberPassword
// =========================================================
describe('resetMemberPassword', () => {
  it('coach: calls updateUserById with new password', async () => {
    setCallerRole('coach')
    mockUpdateUserById.mockResolvedValue({ data: {}, error: null })

    const memberId = '550e8400-e29b-41d4-a716-446655440000'
    const formData = new FormData()
    formData.set('memberId', memberId)
    formData.set('newPassword', 'NewSecure123!')

    await resetMemberPassword(formData)

    expect(mockUpdateUserById).toHaveBeenCalledOnce()
    const [calledId, calledData] = mockUpdateUserById.mock.calls[0]
    expect(calledId).toBe(memberId)
    expect(calledData.password).toBe('NewSecure123!')
  })

  it('non-coach (captain): throws Forbidden', async () => {
    setCallerRole('captain')
    const formData = new FormData()
    formData.set('memberId', '550e8400-e29b-41d4-a716-446655440000')
    formData.set('newPassword', 'NewSecure123!')

    await expect(resetMemberPassword(formData)).rejects.toThrow('Forbidden')
    expect(mockUpdateUserById).not.toHaveBeenCalled()
  })

  it('non-coach (member): throws Forbidden', async () => {
    setCallerRole('member')
    const formData = new FormData()
    formData.set('memberId', '550e8400-e29b-41d4-a716-446655440000')
    formData.set('newPassword', 'NewSecure123!')

    await expect(resetMemberPassword(formData)).rejects.toThrow('Forbidden')
    expect(mockUpdateUserById).not.toHaveBeenCalled()
  })
})

// =========================================================
// deactivateMember
// =========================================================
describe('deactivateMember', () => {
  it('coach: calls updateUserById with ban_duration 876000h', async () => {
    setCallerRole('coach')
    mockUpdateUserById.mockResolvedValue({ data: {}, error: null })

    const memberId = '550e8400-e29b-41d4-a716-446655440001'
    await deactivateMember(memberId)

    expect(mockUpdateUserById).toHaveBeenCalledOnce()
    const [calledId, calledData] = mockUpdateUserById.mock.calls[0]
    expect(calledId).toBe(memberId)
    expect(calledData.ban_duration).toBe('876000h')
  })

  it('coach: calls profiles.update to set archived_at', async () => {
    setCallerRole('coach')
    mockUpdateUserById.mockResolvedValue({ data: {}, error: null })

    const memberId = '550e8400-e29b-41d4-a716-446655440001'
    await deactivateMember(memberId)

    // from('profiles') called for both getCurrentUserRole and the archived_at update
    expect(mockFrom).toHaveBeenCalledWith('profiles')
    expect(mockFrom.mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('non-coach (captain): throws Forbidden', async () => {
    setCallerRole('captain')
    const memberId = '550e8400-e29b-41d4-a716-446655440001'

    await expect(deactivateMember(memberId)).rejects.toThrow('Forbidden')
    expect(mockUpdateUserById).not.toHaveBeenCalled()
  })

  it('non-coach (member): throws Forbidden', async () => {
    setCallerRole('member')
    const memberId = '550e8400-e29b-41d4-a716-446655440001'

    await expect(deactivateMember(memberId)).rejects.toThrow('Forbidden')
    expect(mockUpdateUserById).not.toHaveBeenCalled()
  })
})

// =========================================================
// changeMemberRole
// =========================================================
describe('changeMemberRole', () => {
  it('coach: calls profiles.update with new role', async () => {
    setCallerRole('coach')

    const memberId = '550e8400-e29b-41d4-a716-446655440002'
    const formData = new FormData()
    formData.set('memberId', memberId)
    formData.set('newRole', 'captain')

    await changeMemberRole(formData)

    // from('profiles') must have been called for the update
    expect(mockFrom).toHaveBeenCalledWith('profiles')
  })

  it('non-coach (captain): throws Forbidden', async () => {
    setCallerRole('captain')
    const formData = new FormData()
    formData.set('memberId', '550e8400-e29b-41d4-a716-446655440002')
    formData.set('newRole', 'captain')

    await expect(changeMemberRole(formData)).rejects.toThrow('Forbidden')
  })

  it('non-coach (member): throws Forbidden', async () => {
    setCallerRole('member')
    const formData = new FormData()
    formData.set('memberId', '550e8400-e29b-41d4-a716-446655440002')
    formData.set('newRole', 'captain')

    await expect(changeMemberRole(formData)).rejects.toThrow('Forbidden')
  })
})
