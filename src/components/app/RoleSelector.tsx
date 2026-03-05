'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Role } from '@/lib/permissions'

interface RoleSelectorProps {
  value?: Role
  name: string
  defaultValue?: Role
}

export function RoleSelector({ value, name, defaultValue = 'member' }: RoleSelectorProps) {
  return (
    <Select name={name} defaultValue={value ?? defaultValue}>
      <SelectTrigger>
        <SelectValue placeholder="Select role" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="coach">Coach</SelectItem>
        <SelectItem value="captain">Captain</SelectItem>
        <SelectItem value="member">Member</SelectItem>
      </SelectContent>
    </Select>
  )
}
