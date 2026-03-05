'use client'

import { useState } from 'react'
import Link from 'next/link'
import { format } from 'date-fns'
import { MoreHorizontal } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { deactivateMember } from '@/server/actions/members'

export interface Member {
  id: string
  fullName: string
  role: 'coach' | 'captain' | 'member'
  createdAt: string
  archivedAt?: string | null
}

interface MemberTableProps {
  members: Member[]
  showActions: boolean
}

function RoleBadge({ role }: { role: 'coach' | 'captain' | 'member' }) {
  if (role === 'coach') return <Badge variant="blue">Coach</Badge>
  if (role === 'captain') return <Badge variant="amber">Captain</Badge>
  return <Badge variant="slate">Member</Badge>
}

function DeactivateDialog({
  member,
  open,
  onClose,
}: {
  member: Member
  open: boolean
  onClose: () => void
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDeactivate() {
    setPending(true)
    setError(null)
    try {
      await deactivateMember(member.id)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to deactivate member')
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deactivate Account</DialogTitle>
          <DialogDescription>
            Are you sure you want to deactivate {member.fullName}? They will no longer be able to log in.
            This action can be reversed by contacting Supabase support.
          </DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDeactivate} disabled={pending}>
            {pending ? 'Deactivating...' : 'Deactivate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function MemberTable({ members, showActions }: MemberTableProps) {
  const [deactivateTarget, setDeactivateTarget] = useState<Member | null>(null)

  if (members.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-zinc-400 text-sm">No members yet.</p>
        {showActions && (
          <Link href="/admin/members/new" className="text-sm text-[#1B5E20] hover:underline mt-2 inline-block cursor-pointer">
            Add the first member
          </Link>
        )}
      </div>
    )
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
            <TableHead className="hidden sm:table-cell">Joined</TableHead>
            <TableHead className="hidden sm:table-cell">Status</TableHead>
            {showActions && <TableHead className="w-[50px]" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => (
            <TableRow
              key={member.id}
              className={`hover:bg-zinc-50 transition-colors${member.archivedAt ? ' opacity-50' : ''}`}
            >
              <TableCell className="font-semibold text-zinc-900 py-3">{member.fullName}</TableCell>
              <TableCell className="py-3">
                <RoleBadge role={member.role} />
              </TableCell>
              <TableCell className="hidden sm:table-cell text-zinc-400 text-xs py-3">
                {format(new Date(member.createdAt), 'MMM d, yyyy')}
              </TableCell>
              <TableCell className="hidden sm:table-cell py-3">
                {member.archivedAt ? (
                  <Badge variant="destructive">Deactivated</Badge>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs text-[#1B5E20] font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#43A047] inline-block" />
                    Active
                  </span>
                )}
              </TableCell>
              {showActions && (
                <TableCell className="py-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="cursor-pointer hover:bg-zinc-100">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Actions for {member.fullName}</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-xl">
                      <DropdownMenuLabel className="text-xs text-zinc-500">Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild className="cursor-pointer">
                        <Link href={`/admin/members/${member.id}`}>Edit Member</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild className="cursor-pointer">
                        <Link href={`/admin/members/${member.id}#reset-password`}>
                          Reset Password
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-red-600 focus:text-red-600 cursor-pointer"
                        onClick={() => setDeactivateTarget(member)}
                        disabled={!!member.archivedAt}
                      >
                        Deactivate Account
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {deactivateTarget && (
        <DeactivateDialog
          member={deactivateTarget}
          open={!!deactivateTarget}
          onClose={() => setDeactivateTarget(null)}
        />
      )}
    </>
  )
}
