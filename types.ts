// Shared types

export type JournalEntry = {
  id: string
  date: string // ISO-8601 date or datetime
  imageUrl: string
  rating: number // 1..5
  categories: string[]
  description: string
}

export type EntriesByDate = Record<string, JournalEntry[]>
