"use client";

import { useMemo, useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import type { Priority, Recurrence, Task } from "@/lib/types";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Panel,
  Select,
} from "@/components/ui/primitives";

export function TasksView() {
  const { tasks, projects, mutate, remove, newId, settings } = useCitadel();
  const lang = settings.language;
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);

  const roots = useMemo(
    () => tasks.filter((t) => !t.parent_id && (showDone || !t.completed)),
    [tasks, showDone],
  );
  const overdue = roots.filter(
    (t) => !t.completed && t.due_at && +new Date(t.due_at) < Date.now(),
  );
  const open = roots.filter(
    (t) => !t.completed && (!t.due_at || +new Date(t.due_at) >= Date.now()),
  );
  const done = roots.filter((t) => t.completed);
  const selectedTask = tasks.find((t) => t.id === selected) ?? null;
  const subtasks = tasks.filter((t) => t.parent_id === selected);

  async function addTask(title: string, parent_id: string | null = null) {
    if (!title.trim()) return;
    const id = newId();
    await mutate("tasks", {
      id,
      title: title.trim(),
      notes: "",
      priority: "medium",
      due_at: null,
      completed: false,
      completed_at: null,
      project_id: null,
      parent_id,
      recurrence: null,
    });
    if (!parent_id) setSelected(id);
  }

  async function save(task: Task, partial: Partial<Task>) {
    await mutate("tasks", {
      ...task,
      ...partial,
      updated_at: new Date().toISOString(),
    });
  }

  async function toggleComplete(task: Task) {
    const completed = !task.completed;
    await save(task, {
      completed,
      completed_at: completed ? new Date().toISOString() : null,
    });
  }

  function TaskRow({ task }: { task: Task }) {
    return (
      <div className="flex items-start gap-2 rounded-lg px-2 py-2 hover:bg-slate-900/80">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => void toggleComplete(task)}
          className="mt-1"
        />
        <button
          type="button"
          className="min-w-0 flex-1 text-left"
          onClick={() => setSelected(task.id)}
        >
          <div
            className={`truncate text-sm ${task.completed ? "text-slate-500 line-through" : "text-slate-100"}`}
          >
            {task.title}
          </div>
          <div className="mt-0.5 flex flex-wrap gap-1">
            <Badge
              tone={
                task.priority === "critical" || task.priority === "high"
                  ? "rose"
                  : task.priority === "medium"
                    ? "amber"
                    : "slate"
              }
            >
              {task.priority}
            </Badge>
            {task.due_at && (
              <Badge
                tone={
                  !task.completed && +new Date(task.due_at) < Date.now()
                    ? "rose"
                    : "cyan"
                }
              >
                {new Date(task.due_at).toLocaleDateString(
                  lang === "nl" ? "nl-NL" : "en-GB",
                )}
              </Badge>
            )}
          </div>
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-3 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void addTask(draft).then(() => setDraft(""));
          }}
        >
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={lang === "nl" ? "Nieuwe taak…" : "New task…"}
          />
          <Button type="submit">{t(lang, "add")}</Button>
        </form>

        <label className="flex items-center gap-2 text-xs text-slate-400">
          <input
            type="checkbox"
            checked={showDone}
            onChange={(e) => setShowDone(e.target.checked)}
          />
          {lang === "nl" ? "Toon voltooid" : "Show completed"}
        </label>

        {overdue.length > 0 && (
          <Panel>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-rose-300">
              {t(lang, "overdue")}
            </div>
            {overdue.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </Panel>
        )}

        <Panel>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-400/80">
            {t(lang, "tasks")}
          </div>
          {open.length === 0 ? (
            <EmptyState>{t(lang, "noTasks")}</EmptyState>
          ) : (
            open.map((task) => <TaskRow key={task.id} task={task} />)
          )}
        </Panel>

        {showDone && done.length > 0 && (
          <Panel>
            <div className="mb-2 text-xs uppercase tracking-wider text-slate-500">
              {t(lang, "complete")}
            </div>
            {done.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </Panel>
        )}
      </div>

      <Panel>
        {!selectedTask ? (
          <EmptyState>
            {lang === "nl" ? "Selecteer een taak" : "Select a task"}
          </EmptyState>
        ) : (
          <div className="space-y-3">
            <Input
              value={selectedTask.title}
              onChange={(e) => void save(selectedTask, { title: e.target.value })}
            />
            <textarea
              className="w-full rounded-lg border border-cyan-500/20 bg-slate-900/80 px-3 py-2 text-sm"
              rows={4}
              value={selectedTask.notes}
              onChange={(e) => void save(selectedTask, { notes: e.target.value })}
              placeholder={lang === "nl" ? "Notities" : "Notes"}
            />
            <div>
              <div className="mb-1 text-xs text-slate-500">{t(lang, "priority")}</div>
              <Select
                value={selectedTask.priority}
                onChange={(e) =>
                  void save(selectedTask, {
                    priority: e.target.value as Priority,
                  })
                }
              >
                {(["low", "medium", "high", "critical"] as Priority[]).map(
                  (p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ),
                )}
              </Select>
            </div>
            <div>
              <div className="mb-1 text-xs text-slate-500">{t(lang, "due")}</div>
              <Input
                type="datetime-local"
                value={
                  selectedTask.due_at
                    ? new Date(selectedTask.due_at).toISOString().slice(0, 16)
                    : ""
                }
                onChange={(e) =>
                  void save(selectedTask, {
                    due_at: e.target.value
                      ? new Date(e.target.value).toISOString()
                      : null,
                  })
                }
              />
            </div>
            <div>
              <div className="mb-1 text-xs text-slate-500">Project</div>
              <Select
                value={selectedTask.project_id ?? ""}
                onChange={(e) =>
                  void save(selectedTask, {
                    project_id: e.target.value || null,
                  })
                }
              >
                <option value="">—</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <div className="mb-1 text-xs text-citadel-mist">
                {lang === "nl" ? "Herhaling" : "Recurring"}
              </div>
              <Select
                value={selectedTask.recurrence?.kind ?? ""}
                onChange={(e) => {
                  const kind = e.target.value;
                  const recurrence: Recurrence | null = kind
                    ? ({ kind } as Recurrence)
                    : null;
                  void save(selectedTask, { recurrence });
                }}
              >
                <option value="">—</option>
                <option value="daily">daily</option>
                <option value="weekly">weekly</option>
                <option value="monthly">monthly</option>
              </Select>
            </div>

            <div>
              <div className="mb-1 text-xs text-citadel-mist">
                {lang === "nl" ? "Subtaken" : "Subtasks"}
              </div>
              {subtasks.map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={s.completed}
                    onChange={() => void toggleComplete(s)}
                  />
                  <span className={s.completed ? "line-through text-slate-500" : ""}>
                    {s.title}
                  </span>
                </label>
              ))}
              <SubtaskAdd
                lang={lang}
                onAdd={(title) => void addTask(title, selectedTask.id)}
              />
            </div>

            <div className="flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void toggleComplete(selectedTask)}
              >
                {t(lang, "complete")}
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  void remove("tasks", selectedTask.id);
                  setSelected(null);
                }}
              >
                {t(lang, "delete")}
              </Button>
            </div>
            {selectedTask.completed_at && (
              <p className="text-xs text-slate-500">
                {t(lang, "complete")}:{" "}
                {new Date(selectedTask.completed_at).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}

function SubtaskAdd({
  lang,
  onAdd,
}: {
  lang: "nl" | "en";
  onAdd: (title: string) => void;
}) {
  const [v, setV] = useState("");
  return (
    <form
      className="mt-2 flex gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        onAdd(v);
        setV("");
      }}
    >
      <Input
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder={lang === "nl" ? "Subtaak…" : "Subtask…"}
      />
      <Button type="submit" size="sm">
        +
      </Button>
    </form>
  );
}
