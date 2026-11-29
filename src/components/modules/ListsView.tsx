"use client";

import { useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import type { List, ListItem } from "@/lib/types";
import {
  Button,
  EmptyState,
  Input,
  Panel,
  Select,
} from "@/components/ui/primitives";

export function ListsView() {
  const { lists, mutate, remove, newId, settings } = useCitadel();
  const lang = settings.language;
  const [selected, setSelected] = useState<string | null>(null);
  const [quick, setQuick] = useState("");
  const list = lists.find((l) => l.id === selected) ?? null;
  const items = [...(list?.items ?? [])].sort((a, b) => a.position - b.position);

  async function createList() {
    const id = newId();
    await mutate("lists", {
      id,
      name: lang === "nl" ? "Nieuwe lijst" : "New list",
      kind: "checklist",
      reusable: false,
    });
    setSelected(id);
  }

  async function saveList(l: List, partial: Partial<List>) {
    const { items: _ignored, ...rest } = { ...l, ...partial };
    void _ignored;
    await mutate("lists", {
      ...rest,
      updated_at: new Date().toISOString(),
    });
  }

  async function addItem() {
    if (!list || !quick.trim()) return;
    const position = items.length
      ? Math.max(...items.map((i) => i.position)) + 1
      : 0;
    await mutate("list_items", {
      id: newId(),
      list_id: list.id,
      text: quick.trim(),
      checked: false,
      position,
    });
    setQuick("");
  }

  async function saveItem(item: ListItem, partial: Partial<ListItem>) {
    await mutate("list_items", { ...item, ...partial });
  }

  async function move(item: ListItem, dir: -1 | 1) {
    const idx = items.findIndex((i) => i.id === item.id);
    const j = idx + dir;
    if (j < 0 || j >= items.length) return;
    const other = items[j];
    await saveItem(item, { position: other.position });
    await saveItem(other, { position: item.position });
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-3 lg:grid-cols-[240px_1fr]">
      <div className="space-y-2">
        <Button onClick={() => void createList()}>{t(lang, "add")}</Button>
        {lists.length === 0 && <EmptyState>{t(lang, "empty")}</EmptyState>}
        {lists.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setSelected(l.id)}
            className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${
              selected === l.id
                ? "border-cyan-400/40 bg-cyan-500/10"
                : "border-transparent hover:bg-slate-900"
            }`}
          >
            <div className="font-medium">{l.name}</div>
            <div className="text-xs text-slate-500">
              {l.kind} · {(l.items ?? []).length}
            </div>
          </button>
        ))}
      </div>

      <Panel>
        {!list ? (
          <EmptyState>
            {lang === "nl" ? "Selecteer een lijst" : "Select a list"}
          </EmptyState>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Input
                value={list.name}
                onChange={(e) => void saveList(list, { name: e.target.value })}
                className="flex-1 text-lg font-semibold"
              />
              <Select
                value={list.kind}
                onChange={(e) => void saveList(list, { kind: e.target.value })}
                className="w-auto"
              >
                <option value="checklist">checklist</option>
                <option value="shopping">shopping</option>
              </Select>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  void remove("lists", list.id);
                  setSelected(null);
                }}
              >
                {t(lang, "delete")}
              </Button>
            </div>

            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void addItem();
              }}
            >
              <Input
                value={quick}
                onChange={(e) => setQuick(e.target.value)}
                placeholder={lang === "nl" ? "Snel toevoegen…" : "Quick add…"}
              />
              <Button type="submit">{t(lang, "add")}</Button>
            </form>

            <ul className="space-y-1">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-slate-900/60"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() =>
                      void saveItem(item, { checked: !item.checked })
                    }
                  />
                  <input
                    className={`min-w-0 flex-1 bg-transparent text-sm outline-none ${
                      item.checked ? "text-slate-500 line-through" : ""
                    }`}
                    value={item.text}
                    onChange={(e) =>
                      void saveItem(item, { text: e.target.value })
                    }
                  />
                  <Button
                    size="sm"
                    variant="subtle"
                    onClick={() => void move(item, -1)}
                  >
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    variant="subtle"
                    onClick={() => void move(item, 1)}
                  >
                    ↓
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void remove("list_items", item.id)}
                  >
                    ×
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>
    </div>
  );
}
