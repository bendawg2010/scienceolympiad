'use client'

import { useActionState } from 'react'
import { login, type LoginState } from '@/server/actions/auth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState<LoginState, FormData>(
    login,
    null
  )

  return (
    <div className="min-h-screen flex">
      {/* Left panel — BE green, desktop only */}
      <div className="hidden lg:flex flex-col justify-between w-[420px] bg-[#1B5E20] px-10 py-12 text-white flex-shrink-0">
        <div>
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-lg">BE</div>
            <span className="font-semibold text-white/90 text-sm tracking-wide">Bishop England H.S.</span>
          </div>
          <h1 className="text-3xl font-bold leading-tight mb-4">Science Olympiad<br />Team Manager</h1>
          <p className="text-white/70 text-sm leading-relaxed">Track preparation, manage your roster, and build toward competition — all in one place.</p>
        </div>
        <p className="text-white/40 text-xs">2025–2026 Season</p>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 flex items-center justify-center bg-zinc-50 px-6 py-12">
        <div className="w-full max-w-sm">
          {/* Mobile header */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#1B5E20] text-white font-bold text-xl mb-3">BE</div>
            <h1 className="text-xl font-bold text-zinc-900">Bishop England</h1>
            <p className="text-sm text-zinc-500">Science Olympiad Team Manager</p>
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-8">
            <h2 className="text-lg font-semibold text-zinc-900 mb-1">Sign in</h2>
            <p className="text-sm text-zinc-500 mb-6">Enter your credentials to continue</p>

            <form action={formAction} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email" className="text-sm font-medium text-zinc-700">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className="h-10 border-zinc-200 focus-visible:ring-[#1B5E20]"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="password" className="text-sm font-medium text-zinc-700">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="h-10 border-zinc-200 focus-visible:ring-[#1B5E20]"
                />
              </div>
              {state?.error && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <p className="text-sm text-red-700">{state.error}</p>
                </div>
              )}
              <Button type="submit" disabled={isPending} className="w-full h-10 mt-1">
                {isPending ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
