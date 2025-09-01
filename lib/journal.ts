import type { JournalEntry, EntriesByDate } from "@/types";
import { parseISO, formatISO, isValid, parse } from "date-fns";
import { sampleEntries } from "@/lib/journal-sample";

const REMOTE_DATA_URL =
  "https://www.notion.so/Quinn-Assignment-Infinite-Scrollable-Calendar-22eb0799b5af8098a4bcfabeb24cbdc1?pvs=21";

export async function getJournalEntries(): Promise<JournalEntry[]> {
  try {
    const res = await fetch(REMOTE_DATA_URL, { cache: "no-store" });
    const contentType = res.headers.get("content-type") || "";

    if (!res.ok) throw new Error(`Failed to fetch: ${res.status}`);
    if (!contentType.includes("application/json")) {
      return normalizeEntries(sampleEntries);
    }
    const data = await res.json();

    const entries = Array.isArray(data)
      ? data
      : Array.isArray(data?.entries)
      ? data.entries
      : [];
    if (!entries.length) return normalizeEntries(sampleEntries);
    return normalizeEntries(entries);
  } catch {
    return normalizeEntries(sampleEntries);
  }
}

function normalizeEntries(entries: any[]): JournalEntry[] {
  const normalized = entries
    .map((e, idx) => {
      const id = String(e.id ?? idx);

      const dateRaw = String(
        e.date ?? e.createdAt ?? e.created_at ?? ""
      ).trim();

      let d = parseISO(dateRaw);
      if (!isValid(d)) {
        const ddmmyyyy = /^(\d{2})\/(\d{2})\/(\d{4})$/;
        const mdyyyy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
        if (ddmmyyyy.test(dateRaw)) {
          d = parse(dateRaw, "dd/MM/yyyy", new Date());
        } else if (mdyyyy.test(dateRaw)) {
          d = parse(dateRaw, "MM/dd/yyyy", new Date());
        }
      }
      const validDate = isValid(d) ? formatISO(d) : null;

      const imageUrl = String(
        e.imageUrl ?? e.imgUrl ?? e.image_url ?? e.image ?? ""
      ).trim();
      const ratingNum = Number(e.rating ?? 0);
      const categoriesArr = Array.isArray(e.categories)
        ? e.categories.map(String)
        : [];
      const description = String(e.description ?? e.text ?? "").trim();
      if (!validDate) return null;
      return {
        id,
        date: validDate,
        imageUrl,
        rating: Number.isFinite(ratingNum) ? ratingNum : 0,
        categories: categoriesArr,
        description,
      } as JournalEntry;
    })
    .filter(Boolean) as JournalEntry[];

  normalized.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  return normalized;
}

export function groupEntriesByDate(entries: JournalEntry[]): EntriesByDate {
  const grouped: EntriesByDate = {};
  for (const e of entries) {
    const dateOnly = e.date.slice(0, 10);
    if (!grouped[dateOnly]) grouped[dateOnly] = [];
    grouped[dateOnly].push(e);
  }
  return grouped;
}
