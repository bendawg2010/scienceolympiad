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
        <p className="text-muted-foreground text-sm">No members yet.</p>
        {showActions && (
          <Link href="/admin/members/new" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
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
              className={member.archivedAt ? 'opacity-50' : ''}
            >
              <TableCell className="font-medium">{member.fullName}</TableCell>
              <TableCell>
                <RoleBadge role={member.role} />
              </TableCell>
              <TableCell className="hidden sm:table-cell text-zinc-500 text-xs">
                {format(new Date(member.createdAt), 'MMM d, yyyy')}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                {member.archivedAt ? (
                  <Badge variant="destructive">Deactivated</Badge>
                ) : (
                  <Badge variant="secondary">Active</Badge>
                )}
              </TableCell>
              {showActions && (
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Actions for {member.fullName}</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href={`/admin/members/${member.id}`}>Edit Member</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/admin/members/${member.id}#reset-password`}>
                          Reset Password
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-red-600 focus:text-red-600"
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
