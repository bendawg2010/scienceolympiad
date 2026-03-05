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
      <nav className="text-sm text-zinc-500 flex items-center gap-1.5">
        <Link href="/admin" className="hover:text-[#1B5E20] transition-colors cursor-pointer">Admin</Link>
        <span>/</span>
        <span className="text-zinc-900 font-medium">Create Member</span>
      </nav>

      <Card className="rounded-xl border-zinc-200 shadow-sm">
        <CardHeader className="bg-zinc-50 border-b border-zinc-200 px-6 py-4">
          <CardTitle className="text-base font-semibold text-zinc-900">Create Member Account</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fullName" className="text-sm font-medium text-zinc-700">Full Name</Label>
              <Input
                id="fullName"
                name="fullName"
                placeholder="Jane Smith"
                required
                minLength={2}
                className="h-10 border-zinc-200 focus-visible:ring-[#1B5E20]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-zinc-700">Email Address</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="jane@example.com"
                required
                className="h-10 border-zinc-200 focus-visible:ring-[#1B5E20]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="role" className="text-sm font-medium text-zinc-700">Role</Label>
              <RoleSelector name="role" defaultValue="member" />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={pending}>
                {pending ? 'Creating...' : 'Create Account'}
              </Button>
              <Button variant="outline" asChild className="cursor-pointer">
                <Link href="/admin">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Temp password dialog */}
      <Dialog open={!!createdInfo} onOpenChange={(open) => !open && setCreatedInfo(null)}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle>Account Created</DialogTitle>
            <DialogDescription>
              Share this temporary password with {createdInfo?.name}. They will be prompted to change it on first login.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-[#E8F5E9] rounded-lg p-4 border border-[#A5D6A7]">
              <p className="text-xs font-medium text-[#1B5E20] mb-1">Temporary password</p>
              <p className="font-mono text-lg font-bold tracking-wider text-[#1B5E20]">
                {createdInfo?.tempPassword}
              </p>
            </div>
            <div className="flex gap-3">
              <Button onClick={copyPassword} variant="outline" className="flex-1 cursor-pointer">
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
