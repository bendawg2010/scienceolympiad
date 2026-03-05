export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="rounded-2xl bg-[#1B5E20] text-white px-8 py-8">
        <p className="text-white/70 text-sm font-medium uppercase tracking-widest mb-1">Bishop England Science Olympiad</p>
        <h1 className="text-2xl font-bold mb-1">Welcome back</h1>
        <p className="text-white/70 text-sm">2025–2026 Season</p>
      </div>

      {/* Placeholder cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1">Roster</p>
          <p className="text-2xl font-bold text-zinc-900">—</p>
          <p className="text-xs text-zinc-400 mt-1">Active members</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1">Events</p>
          <p className="text-2xl font-bold text-zinc-900">—</p>
          <p className="text-xs text-zinc-400 mt-1">Coming in Phase 2</p>
        </div>
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-1">Readiness</p>
          <p className="text-2xl font-bold text-zinc-900">—</p>
          <p className="text-xs text-zinc-400 mt-1">Coming in Phase 3</p>
        </div>
      </div>
    </div>
  )
}
