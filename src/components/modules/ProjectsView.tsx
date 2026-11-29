"use client";

import { useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import type { Project, ProjectCategory } from "@/lib/types";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Panel,
  ProgressBar,
  Select,
  Textarea,
} from "@/components/ui/primitives";

export function ProjectsView() {
  const { projects, notes, tasks, mutate, remove, newId, settings } =
    useCitadel();
  const lang = settings.language;
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<ProjectCategory | "all">("all");
  const project = projects.find((p) => p.id === selected) ?? null;
  const list =
    filter === "all" ? projects : projects.filter((p) => p.category === filter);

  async function create() {
    const id = newId();
    await mutate("projects", {
      id,
      name: lang === "nl" ? "Nieuw project" : "New project",
      description: "",
      category: "personal",
      status: "active",
      progress: 0,
      color: "#22d3ee",
      linked: { notes: [], tasks: [] },
    });
    setSelected(id);
  }

  async function save(p: Project, partial: Partial<Project>) {
    await mutate("projects", {
      ...p,
      ...partial,
      updated_at: new Date().toISOString(),
    });
  }

  function toggleLink(kind: "notes" | "tasks", id: string) {
    if (!project) return;
    const linked = { ...(project.linked ?? {}) };
    const arr = new Set(linked[kind] ?? []);
    if (arr.has(id)) arr.delete(id);
    else arr.add(id);
    linked[kind] = Array.from(arr);
    void save(project, { linked });
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-3 lg:grid-cols-[280px_1fr]">
      <div className="space-y-3">
        <div className="flex gap-2">
          <Button onClick={() => void create()}>{t(lang, "add")}</Button>
          <Select
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value as ProjectCategory | "all")
            }
            className="w-auto"
          >
            <option value="all">all</option>
            <option value="personal">personal</option>
            <option value="business">business</option>
            <option value="creative">creative</option>
          </Select>
        </div>
        {list.length === 0 && <EmptyState>{t(lang, "empty")}</EmptyState>}
        {list.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelected(p.id)}
            className={`w-full rounded-xl border p-3 text-left ${
              selected === p.id
                ? "border-cyan-400/40 bg-cyan-500/10"
                : "border-cyan-500/10 bg-slate-950/50"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{p.name}</span>
              <Badge>{p.category}</Badge>
            </div>
            <div className="mt-2">
              <ProgressBar value={p.progress} />
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {p.status} · {p.progress}%
            </div>
          </button>
        ))}
      </div>

      <Panel>
        {!project ? (
          <EmptyState>
            {lang === "nl" ? "Selecteer een project" : "Select a project"}
          </EmptyState>
        ) : (
          <div className="space-y-3">
            <Input
              value={project.name}
              onChange={(e) => void save(project, { name: e.target.value })}
              className="text-xl font-semibold"
            />
            <Textarea
              value={project.description}
              onChange={(e) =>
                void save(project, { description: e.target.value })
              }
              rows={4}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <div className="mb-1 text-xs text-slate-500">
                  {t(lang, "category")}
                </div>
                <Select
                  value={project.category}
                  onChange={(e) =>
                    void save(project, {
                      category: e.target.value as ProjectCategory,
                    })
                  }
                >
                  <option value="personal">personal</option>
                  <option value="business">business</option>
                  <option value="creative">creative</option>
                </Select>
              </div>
              <div>
                <div className="mb-1 text-xs text-slate-500">
                  {t(lang, "status")}
                </div>
                <Select
                  value={project.status}
                  onChange={(e) =>
                    void save(project, { status: e.target.value })
                  }
                >
                  <option value="active">active</option>
                  <option value="paused">paused</option>
                  <option value="done">done</option>
                </Select>
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>Progress</span>
                <span>{project.progress}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={project.progress}
                onChange={(e) =>
                  void save(project, { progress: Number(e.target.value) })
                }
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-2 text-xs uppercase tracking-wider text-slate-500">
                Linked notes
              </div>
              <div className="max-h-32 space-y-1 overflow-y-auto">
                {notes.slice(0, 40).map((n) => (
                  <label key={n.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={(project.linked?.notes ?? []).includes(n.id)}
                      onChange={() => toggleLink("notes", n.id)}
                    />
                    <span className="truncate">
                      {n.title || n.body.slice(0, 40) || n.id.slice(0, 8)}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs uppercase tracking-wider text-slate-500">
                Linked tasks
              </div>
              <div className="max-h-32 space-y-1 overflow-y-auto">
                {tasks
                  .filter((x) => !x.parent_id)
                  .slice(0, 40)
                  .map((task) => (
                    <label
                      key={task.id}
                      className="flex items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={(project.linked?.tasks ?? []).includes(task.id)}
                        onChange={() => toggleLink("tasks", task.id)}
                      />
                      <span className="truncate">{task.title}</span>
                    </label>
                  ))}
              </div>
            </div>

            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                void remove("projects", project.id);
                setSelected(null);
              }}
            >
              {t(lang, "delete")}
            </Button>
          </div>
        )}
      </Panel>
    </div>
  );
}
