'use client'

import { useActionState } from 'react'
import { changePassword, type ChangePasswordState } from '@/server/actions/change-password'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

export default function ChangePasswordPage() {
  const [state, formAction, isPending] = useActionState<ChangePasswordState, FormData>(
    changePassword,
    null
  )

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#1B5E20] text-white font-bold text-lg mb-3">BE</div>
          <h1 className="text-lg font-semibold text-zinc-900">Bishop England SO</h1>
        </div>
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-8">
          <h2 className="text-lg font-semibold text-zinc-900 mb-1">Set your password</h2>
          <p className="text-sm text-zinc-500 mb-6">Your coach created this account. Choose a new password to get started.</p>
          <form action={formAction} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password" className="text-sm font-medium text-zinc-700">New Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Min 8 characters"
                required
                minLength={8}
                autoComplete="new-password"
                className="h-10 border-zinc-200 focus-visible:ring-[#1B5E20]"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="confirmPassword" className="text-sm font-medium text-zinc-700">Confirm Password</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Repeat your password"
                required
                minLength={8}
                autoComplete="new-password"
                className="h-10 border-zinc-200 focus-visible:ring-[#1B5E20]"
              />
            </div>
            {state?.error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <p className="text-sm text-red-700">{state.error}</p>
              </div>
            )}
            <Button type="submit" disabled={isPending} className="w-full h-10 mt-1">
              {isPending ? 'Saving...' : 'Set Password'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
