'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { refreshRecent } from '@/app/dashboard/actions'

// Sync errors arrive as "WakaTime 403: {...raw JSON...}"; say what to fix instead.
function describeError(message: string): string {
  if (/^WakaTime 40[13]\b/.test(message)) return 'WakaTime rejected the token. Check WAKATIME_API_KEY.'
  if (/^WakaTime 429\b/.test(message)) return 'WakaTime rate limit hit. Try again in a minute.'
  return 'Refresh failed. Try again.'
}

// `label` shows text beside the icon, for places where it's the primary action.
export default function RefreshButton({ label }: { label?: string } = {}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<{ text: string; detail?: string; error?: boolean } | null>(null)

  const busy = loading || isPending

  async function refresh() {
    setLoading(true)
    setStatus(null)
    try {
      const result = await refreshRecent(2)
      if (result.error) throw new Error(result.error)
      setStatus({ text: 'Refreshed' })
      setTimeout(() => setStatus(null), 3000)
      // Re-render the server component with fresh data.
      startTransition(() => router.refresh())
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      setStatus({ text: describeError(message), detail: message, error: true })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center gap-3">
      <span
        role="status"
        title={status?.detail}
        className={`text-xs ${status?.error ? 'text-error' : 'text-outline'}`}
      >
        {status?.text}
      </span>
      <button
        onClick={refresh}
        disabled={busy}
        // Icon-only needs a name; with a visible label, that text is the name.
        aria-label={label ? undefined : 'Refresh data'}
        title={label ? undefined : 'Refresh data'}
        className="flex items-center gap-2 rounded-lg border border-line bg-transparent p-2 text-sm font-medium text-onsurface-variant hover:border-outline-variant hover:text-onsurface disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <svg
          className={`w-4 h-4 ${busy ? 'animate-spin motion-reduce:animate-none' : ''}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
          <path d="M3 21v-5h5" />
        </svg>
        {label && <span className="pr-1">{label}</span>}
      </button>
    </div>
  )
}
