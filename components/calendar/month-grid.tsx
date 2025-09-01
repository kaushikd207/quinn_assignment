"use client";

import {
  addDays,
  eachDayOfInterval,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import type { EntriesByDate } from "@/types";

type Props = {
  monthDate: Date;
  rowHeight: number;
  monthHeight: number;
  grouped: EntriesByDate;
  onOpenEntry: (entryId: string) => void;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MonthGrid({
  monthDate,
  rowHeight,
  monthHeight,
  grouped,
  onOpenEntry,
}: Props) {
  const firstOfMonth = startOfMonth(monthDate);
  const gridStart = startOfWeek(firstOfMonth, { weekStartsOn: 0 });
  const days = eachDayOfInterval({
    start: gridStart,
    end: addDays(gridStart, 6 * 7 - 1),
  });

  return (
    <section
      aria-label={format(firstOfMonth, "MMMM yyyy")}
      className="mb-2 px-2"
      style={{ height: monthHeight }}
    >
      <div className="grid grid-cols-7 gap-x-1 px-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="text-center">
            {wd}
          </div>
        ))}
      </div>
      <div
        className="mt-1 grid grid-cols-7 gap-1"
        style={{ gridTemplateRows: "repeat(6, 1fr)" }}
      >
        {days.map((d) => {
          const inMonth = isSameMonth(d, firstOfMonth);
          const dateKey = format(d, "yyyy-MM-dd");
          const entries = grouped[dateKey] ?? [];

          return (
            <div
              key={dateKey}
              className={`rounded-md border p-1 ${
                inMonth ? "bg-background" : "bg-muted/30 text-muted-foreground"
              }`}
              style={{ minHeight: rowHeight }}
              onClick={
                entries.length > 0
                  ? () => onOpenEntry(entries[0].id)
                  : undefined
              }
              role={entries.length > 0 ? "button" : undefined}
              tabIndex={entries.length > 0 ? 0 : undefined}
              onKeyDown={
                entries.length > 0
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onOpenEntry(entries[0].id);
                      }
                    }
                  : undefined
              }
              aria-label={
                entries.length > 0
                  ? `Open entries for ${format(d, "PP")}`
                  : undefined
              }
            >
              <div className="mb-1 flex items-center justify-between">
                <div
                  className={`text-xs ${
                    inMonth ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {format(d, "d")}
                </div>
                {entries.length > 0 ? (
                  <span className="text-[10px] text-blue-600">
                    {entries.length}
                  </span>
                ) : null}
              </div>
              {entries.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {entries.slice(0, 3).map((e) => (
                    <button
                      key={e.id}
                      onClick={(evt) => {
                        evt.stopPropagation();
                        onOpenEntry(e.id);
                      }}
                      className="group inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-1 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-400"
                      title={e.description}
                    >
                      <img
                        src={
                          e.imageUrl ||
                          "/placeholder.svg?height=24&width=24&query=journal%20image"
                        }
                        alt="Entry image"
                        className="h-5 w-5 rounded object-cover"
                        crossOrigin="anonymous"
                      />
                      <span className="text-[10px] text-blue-700">
                        {renderStars(e.rating)}
                      </span>
                    </button>
                  ))}
                  {entries.length > 3 ? (
                    <span className="inline-flex items-center rounded bg-gray-100 px-1.5 py-1 text-[10px] text-gray-600">
                      +{entries.length - 3}
                    </span>
                  ) : null}
                </div>
              ) : (
                <div className="h-4" />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function renderStars(rating: number) {
  const r = Math.max(0, Math.min(5, Math.round(rating)));
  return "★".repeat(r) + "☆".repeat(5 - r);
}
