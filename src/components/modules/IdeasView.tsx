"use client";

import { useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import type { Idea, IdeaStatus } from "@/lib/types";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Panel,
  Select,
  Textarea,
} from "@/components/ui/primitives";

const STATUSES: IdeaStatus[] = [
  "new",
  "exploring",
  "planned",
  "in_progress",
  "completed",
  "on_hold",
];

export function IdeasView() {
  const { ideas, mutate, remove, newId, settings } = useCitadel();
  const lang = settings.language;
  const [selected, setSelected] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<IdeaStatus | "all">("all");
  const idea = ideas.find((i) => i.id === selected) ?? null;
  const list =
    statusFilter === "all"
      ? ideas
      : ideas.filter((i) => i.status === statusFilter);

  async function create() {
    const id = newId();
    await mutate("ideas", {
      id,
      title: lang === "nl" ? "Nieuw idee" : "New idea",
      body: "",
      category: "general",
      status: "new",
      tags: [],
    });
    setSelected(id);
  }

  async function save(i: Idea, partial: Partial<Idea>) {
    await mutate("ideas", {
      ...i,
      ...partial,
      updated_at: new Date().toISOString(),
    });
  }

  async function toProject() {
    if (!idea) return;
    await mutate("projects", {
      id: newId(),
      name: idea.title,
      description: idea.body,
      category: "creative",
      status: "active",
      progress: 0,
      color: "#22d3ee",
      linked: {},
    });
  }

  async function toNote() {
    if (!idea) return;
    await mutate("notes", {
      id: newId(),
      title: idea.title,
      body: idea.body,
      folder: null,
      tags: idea.tags,
      checklist: [],
      pinned: false,
      archived: false,
      attachments: [],
    });
  }

  async function toTask() {
    if (!idea) return;
    await mutate("tasks", {
      id: newId(),
      title: idea.title,
      notes: idea.body,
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
    <div className="mx-auto grid max-w-5xl gap-3 lg:grid-cols-[280px_1fr]">
      <div className="space-y-3">
        <div className="flex gap-2">
          <Button onClick={() => void create()}>{t(lang, "add")}</Button>
          <Select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as IdeaStatus | "all")
            }
            className="w-auto"
          >
            <option value="all">all</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        {list.length === 0 && <EmptyState>{t(lang, "empty")}</EmptyState>}
        {list.map((i) => (
          <button
            key={i.id}
            type="button"
            onClick={() => setSelected(i.id)}
            className={`w-full rounded-xl border p-3 text-left ${
              selected === i.id
                ? "border-cyan-400/40 bg-cyan-500/10"
                : "border-cyan-500/10"
            }`}
          >
            <div className="font-medium">{i.title}</div>
            <div className="mt-1 flex gap-1">
              <Badge tone="cyan">{i.status}</Badge>
              {i.category && <Badge tone="slate">{i.category}</Badge>}
            </div>
          </button>
        ))}
      </div>

      <Panel>
        {!idea ? (
          <EmptyState>
            {lang === "nl" ? "Selecteer een idee" : "Select an idea"}
          </EmptyState>
        ) : (
          <div className="space-y-3">
            <Input
              value={idea.title}
              onChange={(e) => void save(idea, { title: e.target.value })}
              className="text-xl font-semibold"
            />
            <Textarea
              value={idea.body}
              onChange={(e) => void save(idea, { body: e.target.value })}
              rows={8}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <Select
                value={idea.status}
                onChange={(e) =>
                  void save(idea, { status: e.target.value as IdeaStatus })
                }
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
              <Input
                value={idea.category}
                onChange={(e) => void save(idea, { category: e.target.value })}
                placeholder={t(lang, "category")}
              />
            </div>
            <Input
              value={idea.tags.join(", ")}
              onChange={(e) =>
                void save(idea, {
                  tags: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="tags"
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="ghost" onClick={() => void toProject()}>
                {t(lang, "convertProject")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void toNote()}>
                {t(lang, "convertNote")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void toTask()}>
                {t(lang, "convertTask")}
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  void remove("ideas", idea.id);
                  setSelected(null);
                }}
              >
                {t(lang, "delete")}
              </Button>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
