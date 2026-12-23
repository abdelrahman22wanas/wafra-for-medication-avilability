"use client";

import { useEffect } from "react";
import { Button } from "./index";

/** Says what just changed and offers to take it back, until the time is up. Give it a new `key` for each change. */
export function UndoBar({ text, action, seconds = 8, loading, onUndo, onDone }: { text: string; action: string; seconds?: number; loading?: boolean; onUndo: () => void; onDone: () => void }) {
  useEffect(() => {
    if (loading) return;
    const id = setTimeout(onDone, seconds * 1000);
    return () => clearTimeout(id);
  }, [seconds, loading, onDone]);
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-24 z-30 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-2 shadow-lg md:bottom-8"
    >
      <span className="min-w-0">
        <bdi>{text}</bdi>
      </span>
      <Button size="md" variant="ghost" className="shrink-0" loading={loading} onClick={onUndo}>
        {action}
      </Button>
    </div>
  );
}
