"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { JournalEntry } from "@/types";
import { format } from "date-fns";

type Props = {
  entries: JournalEntry[];
  index: number | null;
  onChangeIndex: (i: number | null) => void;
  onClose: () => void;
};

export default function JournalModal({
  entries,
  index,
  onChangeIndex,
  onClose,
}: Props) {
  const open = index !== null && index >= 0 && index < entries.length;
  const current = open ? entries[index!] : null;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dragX, setDragX] = useState(0);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!open) return;
      if (e.key === "Escape") {
        handleClose();
        return;
      }
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index]);

  useEffect(() => {
    if (!open) {
      setAnimating(false);
      setDragX(0);
    }
  }, [open]);

  const handleClose = useCallback(
    (e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      setAnimating(false);
      setDragX(0);
      onClose();
    },
    [onClose]
  );

  const go = useCallback(
    (delta: 1 | -1) => {
      if (index === null) return;
      const next = index + delta;
      if (next < 0 || next >= entries.length) return;
      onChangeIndex(next);
    },
    [index, entries.length, onChangeIndex]
  );

  // Swipe gestures
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let dragging = false;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      setAnimating(false);
      setDragX(0);
      el.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > Math.abs(dy)) {
        setDragX(dx);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      el.releasePointerCapture(e.pointerId);
      const dx = e.clientX - startX;
      const threshold = 60;
      if (dx > threshold) {
        setAnimating(true);
        setDragX(300);
        setTimeout(() => {
          setAnimating(false);
          setDragX(0);
          go(-1);
        }, 150);
      } else if (dx < -threshold) {
        setAnimating(true);
        setDragX(-300);
        setTimeout(() => {
          setAnimating(false);
          setDragX(0);
          go(1);
        }, 150);
      } else {
        setAnimating(true);
        setDragX(0);
        setTimeout(() => setAnimating(false), 150);
      }
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
    };
  }, [go]);

  if (!open || !current) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
      role="dialog"
      aria-modal="true"
      onClick={handleClose}
    >
      <div
        ref={containerRef}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-2xl bg-background shadow-xl"
        style={{
          transform: `translateX(${dragX}px)`,
          transition: animating ? "transform 150ms ease-out" : "none",
          willChange: "transform",
          touchAction: "pan-y",
        }}
      >
        <header className="flex items-center justify-between border-b px-4 py-3">
          <div className="text-sm font-medium text-muted-foreground">
            {format(new Date(current.date), "PPpp")}
          </div>
        </header>

        <article className="p-4">
          <div className="mb-3">
            <img
              src={
                current.imageUrl ||
                "/placeholder.svg?height=300&width=512&query=journal%20image"
              }
              alt="Journal"
              className="h-48 w-full rounded object-cover sm:h-56"
              crossOrigin="anonymous"
              draggable={false}
            />
          </div>

          <div className="mb-2 flex items-center gap-2">
            <span className="text-amber-500">
              {renderStars(current.rating)}
            </span>
            {current.categories?.length ? (
              <div className="flex flex-wrap gap-1">
                {current.categories.map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700"
                  >
                    {c}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <p className="text-pretty text-sm leading-relaxed text-foreground">
            {current.description}
          </p>
        </article>
      </div>
    </div>
  );
}

function renderStars(rating: number) {
  const r = Math.max(0, Math.min(5, Math.round(rating)));
  return "★".repeat(r) + "☆".repeat(5 - r);
}
