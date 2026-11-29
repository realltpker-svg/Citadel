"use client";

import { useEffect, useRef, useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import { Panel } from "@/components/ui/primitives";

export function QuickNotepad() {
  const { quickNote, mutate, newId, settings } = useCitadel();
  const lang = settings.language;
  const [body, setBody] = useState(quickNote?.body ?? "");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const idRef = useRef(quickNote?.id ?? newId());
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (quickNote) {
      idRef.current = quickNote.id;
      setBody(quickNote.body);
    }
  }, [quickNote?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void (async () => {
        await mutate("quick_notes", {
          id: idRef.current,
          body,
          updated_at: new Date().toISOString(),
        });
        setSavedAt(new Date().toLocaleTimeString());
      })();
    }, 500);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [body, mutate]);

  return (
    <div className="mx-auto flex h-[calc(100dvh-8rem)] max-w-3xl flex-col">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-500/70">
          {t(lang, "notepad")}
        </p>
        <span className="text-[11px] text-slate-500">
          {savedAt
            ? lang === "nl"
              ? `Opgeslagen ${savedAt}`
              : `Saved ${savedAt}`
            : lang === "nl"
              ? "Autosave 500ms"
              : "Autosave 500ms"}
        </span>
      </div>
      <Panel className="flex flex-1 flex-col p-0">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={
            lang === "nl"
              ? "Begin met schrijven…"
              : "Start writing…"
          }
          className="min-h-0 flex-1 resize-none rounded-xl border-0 bg-transparent px-4 py-4 font-mono text-base leading-relaxed text-slate-100 outline-none placeholder:text-slate-600"
          autoFocus
        />
      </Panel>
    </div>
  );
}
