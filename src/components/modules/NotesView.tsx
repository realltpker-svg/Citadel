"use client";

import { useMemo, useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import type { Note } from "@/lib/types";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Panel,
  Textarea,
} from "@/components/ui/primitives";

type SpeechRec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
};

export function NotesView() {
  const { notes, folders, mutate, remove, newId, settings } = useCitadel();
  const lang = settings.language;
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [folderFilter, setFolderFilter] = useState<string | "all" | "archived">("all");
  const [listening, setListening] = useState(false);

  const filtered = useMemo(() => {
    return notes.filter((n) => {
      if (folderFilter === "archived") return n.archived;
      if (n.archived) return false;
      if (folderFilter !== "all" && n.folder !== folderFilter) return false;
      if (!q.trim()) return true;
      const s = q.toLowerCase();
      return (
        n.title.toLowerCase().includes(s) ||
        n.body.toLowerCase().includes(s) ||
        n.tags.some((t) => t.toLowerCase().includes(s))
      );
    });
  }, [notes, q, folderFilter]);

  const note = notes.find((n) => n.id === selected) ?? null;

  async function createNote() {
    const id = newId();
    await mutate("notes", {
      id,
      title: "",
      body: "",
      folder: folderFilter !== "all" && folderFilter !== "archived" ? folderFilter : null,
      tags: [],
      checklist: [],
      pinned: false,
      archived: false,
      attachments: [],
    });
    setSelected(id);
  }

  async function save(partial: Partial<Note>) {
    if (!note) return;
    await mutate("notes", { ...note, ...partial, updated_at: new Date().toISOString() });
  }

  async function addFolder() {
    const name = window.prompt(lang === "nl" ? "Mapnaam" : "Folder name");
    if (!name?.trim()) return;
    await mutate("note_folders", {
      id: newId(),
      name: name.trim(),
      color: "#22d3ee",
    });
  }

  function startVoice() {
    const SR =
      (window as unknown as { SpeechRecognition?: new () => SpeechRec }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec })
        .webkitSpeechRecognition;
    if (!SR || !note) return;
    const rec = new SR();
    rec.lang = lang === "nl" ? "nl-NL" : "en-US";
    rec.continuous = false;
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const text = ev.results[0]?.[0]?.transcript ?? "";
      void save({ body: (note.body ? note.body + "\n" : "") + text });
    };
    rec.onend = () => setListening(false);
    rec.start();
  }

  async function attachImage(file: File) {
    if (!note) return;
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    await save({
      attachments: [
        ...note.attachments,
        { id: newId(), name: file.name, mime: file.type, dataUrl },
      ],
    });
  }

  async function convertToTask() {
    if (!note) return;
    await mutate("tasks", {
      id: newId(),
      title: note.title || note.body.slice(0, 60) || "Note",
      notes: note.body,
      priority: "medium",
      due_at: null,
      completed: false,
      completed_at: null,
      project_id: null,
      parent_id: null,
      recurrence: null,
    });
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-3 lg:grid-cols-[240px_1fr]">
      <aside className="space-y-3">
        <div className="flex gap-2">
          <Button onClick={() => void createNote()}>{t(lang, "add")}</Button>
          <Button variant="ghost" onClick={() => void addFolder()}>
            +
          </Button>
        </div>
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t(lang, "searchPlaceholder")}
        />
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            className={`rounded px-2 py-1 text-xs ${folderFilter === "all" ? "bg-cyan-500/20 text-cyan-200" : "text-slate-400"}`}
            onClick={() => setFolderFilter("all")}
          >
            All
          </button>
          {folders.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`rounded px-2 py-1 text-xs ${folderFilter === f.name ? "bg-cyan-500/20 text-cyan-200" : "text-slate-400"}`}
              onClick={() => setFolderFilter(f.name)}
            >
              {f.name}
            </button>
          ))}
          <button
            type="button"
            className={`rounded px-2 py-1 text-xs ${folderFilter === "archived" ? "bg-cyan-500/20 text-cyan-200" : "text-slate-400"}`}
            onClick={() => setFolderFilter("archived")}
          >
            {t(lang, "archive")}
          </button>
        </div>
        <div className="max-h-[50vh] space-y-1 overflow-y-auto lg:max-h-[70vh]">
          {filtered.length === 0 && <EmptyState>{t(lang, "empty")}</EmptyState>}
          {filtered.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setSelected(n.id)}
              className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                selected === n.id
                  ? "border-cyan-500/40 bg-cyan-500/10"
                  : "border-transparent hover:bg-slate-900"
              }`}
            >
              <div className="flex items-center gap-2">
                {n.pinned && <Badge>pin</Badge>}
                <span className="truncate font-medium">
                  {n.title || (lang === "nl" ? "Zonder titel" : "Untitled")}
                </span>
              </div>
              <div className="mt-0.5 truncate text-xs text-slate-500">
                {n.body.slice(0, 80)}
              </div>
            </button>
          ))}
        </div>
      </aside>

      <Panel className="min-h-[50vh]">
        {!note ? (
          <EmptyState>{lang === "nl" ? "Selecteer of maak een notitie" : "Select or create a note"}</EmptyState>
        ) : (
          <div className="space-y-3">
            <Input
              value={note.title}
              onChange={(e) => void save({ title: e.target.value })}
              placeholder={lang === "nl" ? "Titel" : "Title"}
              className="border-0 bg-transparent px-0 text-xl font-semibold"
            />
            <Textarea
              value={note.body}
              onChange={(e) => void save({ body: e.target.value })}
              rows={10}
              placeholder={lang === "nl" ? "Inhoud…" : "Body…"}
              className="min-h-[200px] border-0 bg-transparent px-0"
            />

            <div className="space-y-2">
              <div className="text-xs uppercase tracking-wider text-slate-500">
                Checklist
              </div>
              {(note.checklist ?? []).map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={c.checked}
                    onChange={() =>
                      void save({
                        checklist: note.checklist.map((x) =>
                          x.id === c.id ? { ...x, checked: !x.checked } : x,
                        ),
                      })
                    }
                  />
                  <input
                    className="flex-1 bg-transparent outline-none"
                    value={c.text}
                    onChange={(e) =>
                      void save({
                        checklist: note.checklist.map((x) =>
                          x.id === c.id ? { ...x, text: e.target.value } : x,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  void save({
                    checklist: [
                      ...note.checklist,
                      { id: newId(), text: "", checked: false },
                    ],
                  })
                }
              >
                + checklist
              </Button>
            </div>

            <Input
              value={note.tags.join(", ")}
              onChange={(e) =>
                void save({
                  tags: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="tags"
            />

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void save({ pinned: !note.pinned })}
              >
                {t(lang, "pin")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void save({ archived: !note.archived })}
              >
                {t(lang, "archive")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void convertToTask()}>
                {t(lang, "convertTask")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={startVoice}
                disabled={listening}
              >
                {listening ? t(lang, "listening") : t(lang, "voice")}
              </Button>
              <label className="inline-flex cursor-pointer items-center rounded-lg border border-cyan-500/25 px-2.5 py-1.5 text-xs text-cyan-100">
                Image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void attachImage(f);
                  }}
                />
              </label>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  void remove("notes", note.id);
                  setSelected(null);
                }}
              >
                {t(lang, "delete")}
              </Button>
            </div>

            {note.attachments?.length > 0 && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {note.attachments.map((a) => (
                  <img
                    key={a.id}
                    src={a.dataUrl}
                    alt={a.name}
                    className="h-24 w-full rounded-lg object-cover"
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}
