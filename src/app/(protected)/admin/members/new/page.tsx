'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createMember } from '@/server/actions/members'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RoleSelector } from '@/components/app/RoleSelector'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export default function CreateMemberPage() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdInfo, setCreatedInfo] = useState<{ name: string; tempPassword: string } | null>(null)
  const [copied, setCopied] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)

    const formData = new FormData(event.currentTarget)
    const name = formData.get('fullName') as string

    try {
      const result = await createMember(formData)
      setCreatedInfo({ name, tempPassword: result.tempPassword })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create member')
    } finally {
      setPending(false)
    }
  }

  async function copyPassword() {
    if (createdInfo) {
      await navigator.clipboard.writeText(createdInfo.tempPassword)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      {/* Breadcrumb */}
      <nav className="text-sm text-zinc-500">
        <Link href="/admin" className="hover:text-zinc-900">Admin</Link>
        {' / '}
        <span>Create Member</span>
      </nav>

      <Card>
        <CardHeader>
          <CardTitle>Create Member Account</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                name="fullName"
                placeholder="Jane Smith"
                required
                minLength={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="jane@example.com"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <RoleSelector name="role" defaultValue="member" />
            </div>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={pending}>
                {pending ? 'Creating...' : 'Create Account'}
              </Button>
              <Button variant="outline" asChild>
                <Link href="/admin">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Temp password dialog */}
      <Dialog open={!!createdInfo} onOpenChange={(open) => !open && setCreatedInfo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Account Created</DialogTitle>
            <DialogDescription>
              Share this temporary password with {createdInfo?.name}. They will be prompted to change it on first login.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-zinc-50 rounded-md p-4 border border-zinc-200">
              <p className="text-xs text-zinc-500 mb-1">Temporary password</p>
              <p className="font-mono text-lg font-semibold tracking-wider">
                {createdInfo?.tempPassword}
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={copyPassword} variant="outline" className="flex-1">
                {copied ? 'Copied!' : 'Copy Password'}
              </Button>
              <Button asChild className="flex-1">
                <Link href="/admin">Back to Admin</Link>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
