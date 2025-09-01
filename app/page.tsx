import { Suspense } from "react"
import { getJournalEntries } from "@/lib/journal"
import InfiniteCalendar from "@/components/calendar/infinite-calendar"

export const dynamic = "force-dynamic"

export default async function Page() {
  const entries = await getJournalEntries()

  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto w-full max-w-5xl px-4 py-2 md:py-4">
        <Suspense fallback={<div className="py-10 text-center text-sm text-muted-foreground">Loading calendar…</div>}>
          <InfiniteCalendar allEntries={entries} />
        </Suspense>
      </div>
    </main>
  )
}
