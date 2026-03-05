'use client'

import { useState } from 'react'
import { deactivateMember } from '@/server/actions/members'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

interface DeactivateButtonProps {
  memberId: string
  memberName: string
}

export function DeactivateButton({ memberId, memberName }: DeactivateButtonProps) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDeactivate() {
    setPending(true)
    setError(null)
    try {
      await deactivateMember(memberId)
      setOpen(false)
      // Page will revalidate via revalidatePath('/admin') in the Server Action
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to deactivate account')
      setPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">Deactivate Account</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deactivate Account</DialogTitle>
          <DialogDescription>
            Are you sure you want to deactivate {memberName}? They will no longer be able to log in.
          </DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDeactivate} disabled={pending}>
            {pending ? 'Deactivating...' : 'Confirm Deactivate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
