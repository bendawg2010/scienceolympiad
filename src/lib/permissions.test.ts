import { describe, it, expect } from 'vitest'
import { can } from './permissions'

describe('can(role, action)', () => {
  describe('coach', () => {
    it('can create members', () => expect(can('coach', 'members:create')).toBe(true))
    it('can reset passwords', () => expect(can('coach', 'members:resetPassword')).toBe(true))
    it('can deactivate members', () => expect(can('coach', 'members:deactivate')).toBe(true))
    it('can change roles', () => expect(can('coach', 'members:changeRole')).toBe(true))
    it('can read roster', () => expect(can('coach', 'roster:read')).toBe(true))
    it('can admin roster', () => expect(can('coach', 'roster:admin')).toBe(true))
  })
  describe('captain', () => {
    it('cannot create members', () => expect(can('captain', 'members:create')).toBe(false))
    it('cannot reset passwords', () => expect(can('captain', 'members:resetPassword')).toBe(false))
    it('cannot deactivate members', () => expect(can('captain', 'members:deactivate')).toBe(false))
    it('cannot change roles', () => expect(can('captain', 'members:changeRole')).toBe(false))
    it('can read roster', () => expect(can('captain', 'roster:read')).toBe(true))
    it('can admin roster', () => expect(can('captain', 'roster:admin')).toBe(true))
  })
  describe('member', () => {
    it('cannot create members', () => expect(can('member', 'members:create')).toBe(false))
    it('cannot reset passwords', () => expect(can('member', 'members:resetPassword')).toBe(false))
    it('cannot deactivate members', () => expect(can('member', 'members:deactivate')).toBe(false))
    it('cannot change roles', () => expect(can('member', 'members:changeRole')).toBe(false))
    it('can read roster', () => expect(can('member', 'roster:read')).toBe(true))
    it('cannot admin roster', () => expect(can('member', 'roster:admin')).toBe(false))
  })
})
