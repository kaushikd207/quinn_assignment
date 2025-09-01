"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addMonths, format, startOfMonth } from "date-fns";
import { groupEntriesByDate } from "@/lib/journal";
import type { JournalEntry } from "@/types";
import MonthGrid from "@/components/calendar/month-grid";
import JournalModal from "@/components/journal/journal-modal";

const ROW_HEIGHT_MOBILE = 56;
const ROW_HEIGHT_DESKTOP = 64;
const WEEKS_PER_MONTH = 6;
const WEEKDAY_HEADER = 28;
const MONTH_BLOCK_MARGIN = 8;

function useMonthHeights() {
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px)");
    const handler = () => setIsDesktop(mql.matches);
    handler();
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);
  const row = isDesktop ? ROW_HEIGHT_DESKTOP : ROW_HEIGHT_MOBILE;
  const monthHeight =
    WEEKS_PER_MONTH * row + WEEKDAY_HEADER + MONTH_BLOCK_MARGIN;
  return { monthHeight, rowHeight: row };
}

type Props = {
  allEntries: JournalEntry[];
};

export default function InfiniteCalendar({ allEntries }: Props) {
  const grouped = useMemo(() => groupEntriesByDate(allEntries), [allEntries]);
  const allByChrono = useMemo(
    () =>
      [...allEntries].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      ),
    [allEntries]
  );

  const baseMonth = useMemo(() => startOfMonth(new Date()), []);
  const { monthHeight, rowHeight } = useMonthHeights();

  const INITIAL_RANGE = 18;
  const BUFFER_ADD = 6;
  const TRIM_AFTER = 48;
  const TRIM_CHUNK = 12;

  const [startOffset, setStartOffset] = useState(
    -Math.floor(INITIAL_RANGE / 3)
  );
  const [count, setCount] = useState(INITIAL_RANGE);
  const [padTop, setPadTop] = useState(0);
  const [padBottom, setPadBottom] = useState(0);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const ticking = useRef(false);
  const [headerMonth, setHeaderMonth] = useState(startOfMonth(new Date()));

  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const getMonthDate = useCallback(
    (index: number) => addMonths(baseMonth, startOffset + index),
    [baseMonth, startOffset]
  );

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const centerIndex = -startOffset;
    const y =
      padTop +
      centerIndex * monthHeight -
      scroller.clientHeight / 2 +
      monthHeight / 2;
    scroller.scrollTop = Math.max(0, y);
  }, [monthHeight]);

  const updateHeaderOnScroll = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const centerY = scroller.scrollTop + scroller.clientHeight / 2;
    const indexFloat = (centerY - padTop) / monthHeight;
    const idx = Math.max(0, Math.min(count - 1, Math.floor(indexFloat)));
    const monthDate = getMonthDate(idx);
    setHeaderMonth(startOfMonth(monthDate));
  }, [count, getMonthDate, monthHeight, padTop]);

  const onScroll = useCallback(() => {
    if (ticking.current) return;
    ticking.current = true;
    requestAnimationFrame(() => {
      const scroller = scrollerRef.current;
      if (!scroller) {
        ticking.current = false;
        return;
      }

      const top = scroller.scrollTop;
      const viewport = scroller.clientHeight;
      const contentHeight = padTop + count * monthHeight + padBottom;

      if (top - 2 * monthHeight < 0) {
        const add = BUFFER_ADD;
        setStartOffset((prev) => prev - add);
        setCount((prev) => prev + add);
        scroller.scrollTop = top + add * monthHeight;
      }
      if (top + viewport + 2 * monthHeight > contentHeight) {
        const add = BUFFER_ADD;
        setCount((prev) => prev + add);
      }

      if (count > TRIM_AFTER && top > padTop + TRIM_CHUNK * monthHeight) {
        setStartOffset((prev) => prev + TRIM_CHUNK);
        setCount((prev) => prev - TRIM_CHUNK);
        setPadTop((prev) => prev + TRIM_CHUNK * monthHeight);
      }

      if (
        count > TRIM_AFTER &&
        top + viewport + TRIM_CHUNK * monthHeight < padTop + count * monthHeight
      ) {
        setCount((prev) => prev - TRIM_CHUNK);
        setPadBottom((prev) => prev + TRIM_CHUNK * monthHeight);
      }

      updateHeaderOnScroll();
      ticking.current = false;
    });
  }, [count, monthHeight, padTop, padBottom, updateHeaderOnScroll]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!scrollerRef.current) return;
      if (e.key === "ArrowUp") {
        scrollerRef.current.scrollBy({ top: -monthHeight, behavior: "smooth" });
      } else if (e.key === "ArrowDown") {
        scrollerRef.current.scrollBy({ top: monthHeight, behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [monthHeight]);

  const headerLabel = useMemo(
    () => format(headerMonth, "MMMM yyyy"),
    [headerMonth]
  );

  const openEntry = useCallback(
    (entryId: string) => {
      const idx = allByChrono.findIndex((e) => e.id === entryId);
      if (idx >= 0) setActiveIndex(idx);
    },
    [allByChrono]
  );

  return (
    <div className="relative">
      <div className="sticky top-0 z-10 -mx-4 bg-background/80 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-baseline justify-between">
          <h1
            key={headerLabel}
            className="text-pretty text-xl font-semibold text-foreground transition-opacity duration-200 md:text-2xl"
          >
            {headerLabel}
          </h1>
          <div className="text-xs text-muted-foreground hidden md:block">
            Swipe entries • Arrow keys scroll
          </div>
        </div>
      </div>

      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className="h-[calc(100dvh-4rem)] overflow-y-auto rounded-lg border bg-card"
        style={{ willChange: "transform" }}
      >
        <div style={{ height: padTop }} />

        <div className="flex flex-col">
          {Array.from({ length: count }).map((_, i) => {
            const monthDate = getMonthDate(i);
            return (
              <MonthGrid
                key={`${startOffset + i}`}
                monthDate={monthDate}
                rowHeight={rowHeight}
                monthHeight={monthHeight}
                grouped={grouped}
                onOpenEntry={openEntry}
              />
            );
          })}
        </div>

        <div style={{ height: padBottom }} />
      </div>

      <JournalModal
        entries={allByChrono}
        index={activeIndex}
        onChangeIndex={setActiveIndex}
        onClose={() => setActiveIndex(null)}
      />
    </div>
  );
}
