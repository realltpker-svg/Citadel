"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import { Vigil, type VigilMood } from "@/components/companion/Vigil";
import { IconButton } from "@/components/ui/primitives";
import { t } from "@/lib/i18n";
import type { Lang, ViewId } from "@/lib/types";

type AppShellProps = {
  view: ViewId;
  setView: (view: ViewId) => void;
  title?: string;
  lang: Lang;
  unread?: number;
  companionEnabled?: boolean;
  companionMood?: VigilMood;
  children: ReactNode;
  onOpenSearch?: () => void;
  onOpenAssistant?: () => void;
};

const PRIMARY_TABS: ViewId[] = ["command", "tasks", "calendar", "assistant"];

const MORE_VIEWS: ViewId[] = [
  "notes",
  "reminders",
  "projects",
  "ideas",
  "lists",
  "timers",
  "alarms",
  "weather",
  "worldclock",
  "notifications",
  "briefing",
  "settings",
  "notepad",
];

function TabIcon({ id, active }: { id: ViewId | "more"; active?: boolean }) {
  const stroke = active ? "#22d3ee" : "currentColor";
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke,
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (id) {
    case "command":
      return (
        <svg {...common}>
          <path d="M12 3 19 7v10l-7 4-7-4V7l7-4Z" />
          <circle cx="12" cy="12" r="2.2" />
        </svg>
      );
    case "tasks":
      return (
        <svg {...common}>
          <path d="M9 6h11M9 12h11M9 18h11" />
          <path d="M4.5 6.5 5.8 7.8 8 5.5" />
          <path d="M4.5 12.5 5.8 13.8 8 11.5" />
          <path d="M4.5 18.5 5.8 19.8 8 17.5" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="15" rx="2" />
          <path d="M8 3.5V7M16 3.5V7M3.5 10h17" />
        </svg>
      );
    case "assistant":
      return (
        <svg {...common}>
          <path d="M12 4v3M12 17v3M4 12h3M17 12h3" />
          <circle cx="12" cy="12" r="4.5" />
        </svg>
      );
    case "more":
      return (
        <svg {...common}>
          <circle cx="6" cy="12" r="1.3" fill={stroke} stroke="none" />
          <circle cx="12" cy="12" r="1.3" fill={stroke} stroke="none" />
          <circle cx="18" cy="12" r="1.3" fill={stroke} stroke="none" />
        </svg>
      );
    case "notes":
      return (
        <svg {...common}>
          <path d="M7 4h8l4 4v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
          <path d="M14 4v5h5M9 13h6M9 17h4" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="6" />
          <path d="M16 16l4 4" />
        </svg>
      );
    case "notifications":
      return (
        <svg {...common}>
          <path d="M6 16V10a6 6 0 1 1 12 0v6" />
          <path d="M5 16h14" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="5" y="5" width="14" height="14" rx="2" />
        </svg>
      );
  }
}

function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="22"
      height="22"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
    >
      <path
        d="M16 3.5 27 9v9.5c0 5.2-4.4 9.4-11 11.5C9.4 27.9 5 23.7 5 18.5V9l11-5.5Z"
        stroke="url(#brand-grad)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="17" r="3.2" fill="#22d3ee" />
      <circle cx="16" cy="17" r="1.2" fill="#020617" />
      <defs>
        <linearGradient id="brand-grad" x1="5" y1="3" x2="27" y2="29">
          <stop stopColor="#67e8f9" />
          <stop offset="1" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function AppShell({
  view,
  setView,
  title,
  lang,
  unread = 0,
  companionEnabled = true,
  companionMood = "idle",
  children,
  onOpenSearch,
  onOpenAssistant,
}: AppShellProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const moreActive = MORE_VIEWS.includes(view);
  const heading = title ?? t(lang, view);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    const onPointer = (e: MouseEvent | TouchEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("touchstart", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("touchstart", onPointer);
    };
  }, [moreOpen]);

  useEffect(() => {
    setMoreOpen(false);
  }, [view]);

  const go = (next: ViewId) => {
    setView(next);
    setMoreOpen(false);
  };

  return (
    <div className="relative z-[1] flex min-h-[100dvh] flex-col">
      <header
        className={clsx(
          "sticky top-0 z-40 border-b border-citadel-edge/40",
          "bg-citadel-void/80 backdrop-blur-xl",
          "pt-safe-top",
        )}
      >
        <div className="safe-px flex h-topbar-h items-center gap-2">
          {/* Left: companion (does not overlap controls) */}
          <div className="flex w-12 shrink-0 items-center justify-start">
            {companionEnabled ? (
              <button
                type="button"
                className="-ml-1 rounded-[10px] p-0.5 transition-opacity hover:opacity-90"
                aria-label={t(lang, "companion")}
                onClick={() => go("assistant")}
              >
                <Vigil compact mood={companionMood} />
              </button>
            ) : (
              <span className="sr-only">{t(lang, "companionOff")}</span>
            )}
          </div>

          {/* Brand */}
          <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
            <BrandMark />
            <div className="min-w-0 text-center">
              <p className="font-display text-[13px] font-semibold tracking-[0.28em] text-citadel-frost">
                {t(lang, "brand")}
              </p>
              <p className="truncate text-[10px] tracking-[0.08em] text-citadel-mist">
                {heading}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex w-auto shrink-0 items-center justify-end gap-0.5">
            <IconButton
              label={t(lang, "search")}
              onClick={() => {
                onOpenSearch?.();
                go("search");
              }}
            >
              <TabIcon id="search" />
            </IconButton>
            <IconButton
              label={t(lang, "notifications")}
              badge={unread}
              onClick={() => go("notifications")}
            >
              <TabIcon id="notifications" />
            </IconButton>
          </div>
        </div>
      </header>

      <main
        className={clsx(
          "relative z-[1] flex-1 overflow-y-auto overscroll-contain",
          "safe-px pt-4",
        )}
        style={{
          paddingBottom: "calc(var(--nav-h) + var(--safe-bottom) + 1rem)",
        }}
      >
        {children}
      </main>

      <nav
        className={clsx(
          "fixed inset-x-0 bottom-0 z-40 border-t border-citadel-edge/50",
          "bg-citadel-void/90 backdrop-blur-xl",
          "pb-safe-bottom",
        )}
        aria-label="CITADEL"
      >
        <div className="safe-px relative mx-auto grid h-nav-h max-w-lg grid-cols-5 items-stretch">
          {PRIMARY_TABS.map((id) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === "assistant") onOpenAssistant?.();
                  go(id);
                }}
                className={clsx(
                  "flex flex-col items-center justify-center gap-1 text-[10px] tracking-[0.06em]",
                  "transition-colors duration-200",
                  active ? "text-citadel-cyan" : "text-citadel-mist hover:text-citadel-frost",
                )}
                aria-current={active ? "page" : undefined}
              >
                <TabIcon id={id} active={active} />
                <span className="font-display font-medium uppercase">
                  {id === "command"
                    ? lang === "nl"
                      ? "Commando"
                      : "Command"
                    : t(lang, id)}
                </span>
              </button>
            );
          })}

          <div className="relative flex" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              className={clsx(
                "flex w-full flex-col items-center justify-center gap-1 text-[10px] tracking-[0.06em]",
                "transition-colors duration-200",
                moreActive || moreOpen
                  ? "text-citadel-cyan"
                  : "text-citadel-mist hover:text-citadel-frost",
              )}
              aria-expanded={moreOpen}
              aria-controls={menuId}
            >
              <TabIcon id="more" active={moreActive || moreOpen} />
              <span className="font-display font-medium uppercase">
                {lang === "nl" ? "Meer" : "More"}
              </span>
            </button>

            {moreOpen && (
              <div
                id={menuId}
                role="menu"
                className={clsx(
                  "absolute bottom-[calc(100%+0.75rem)] right-0 w-[min(18rem,calc(100vw-2rem))]",
                  "rounded-[12px] border border-citadel-edge/70 bg-citadel-navy/95 p-2 shadow-panel backdrop-blur-xl",
                  "animate-fade-up",
                )}
              >
                <p className="px-2 pb-2 pt-1 font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-citadel-mist">
                  {lang === "nl" ? "Modules" : "Modules"}
                </p>
                <div className="grid max-h-[50vh] grid-cols-2 gap-1 overflow-y-auto">
                  {MORE_VIEWS.map((id) => {
                    const active = view === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="menuitem"
                        onClick={() => go(id)}
                        className={clsx(
                          "flex items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-xs",
                          "transition-colors duration-150",
                          active
                            ? "bg-citadel-cyan/15 text-citadel-cyan"
                            : "text-citadel-frost hover:bg-white/[0.04]",
                        )}
                      >
                        <span className="opacity-80">
                          <TabIcon id={id === "notifications" ? "notifications" : "notes"} active={active} />
                        </span>
                        <span className="truncate font-medium">{t(lang, id)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>
    </div>
  );
}

export default AppShell;
