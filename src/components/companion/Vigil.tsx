"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";

export type VigilMood = "idle" | "ack" | "alert";

type VigilProps = {
  mood?: VigilMood;
  compact?: boolean;
  className?: string;
};

/**
 * VIGIL — sophisticated HUD drone companion.
 * Dark metallic chassis with cyan optics. Not childish.
 */
export function Vigil({ mood = "idle", compact = false, className }: VigilProps) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const size = compact ? 40 : 56;

  return (
    <div
      className={clsx(
        "vigil-root inline-flex select-none items-center justify-center",
        className,
      )}
      data-mood={mood}
      data-reduced={reduced ? "true" : undefined}
      role="img"
      aria-label="VIGIL"
      style={reduced ? { animation: "none" } : undefined}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={clsx(compact ? "max-w-16" : "max-w-[4.5rem]")}
        aria-hidden
      >
        <defs>
          <linearGradient id="vigil-hull" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#1a2740" />
            <stop offset="0.45" stopColor="#0c1524" />
            <stop offset="1" stopColor="#061018" />
          </linearGradient>
          <linearGradient id="vigil-rim" x1="18" y1="14" x2="46" y2="42" gradientUnits="userSpaceOnUse">
            <stop stopColor="#67e8f9" stopOpacity="0.85" />
            <stop offset="1" stopColor="#0ea5e9" stopOpacity="0.55" />
          </linearGradient>
          <radialGradient
            id="vigil-lens"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(32 30) rotate(90) scale(8)"
          >
            <stop stopColor="#ecfeff" />
            <stop offset="0.4" stopColor="#22d3ee" />
            <stop offset="1" stopColor="#0e7490" />
          </radialGradient>
        </defs>

        <ellipse cx="32" cy="54" rx="10" ry="3" fill="#22d3ee" opacity="0.12" className="vigil-light" />

        <rect x="14" y="42" width="8" height="10" rx="2" fill="#0b1524" stroke="#1e3a5f" strokeWidth="1" />
        <rect x="42" y="42" width="8" height="10" rx="2" fill="#0b1524" stroke="#1e3a5f" strokeWidth="1" />
        <rect x="16" y="49" width="4" height="2" rx="1" fill="#22d3ee" opacity="0.7" className="vigil-light" />
        <rect x="44" y="49" width="4" height="2" rx="1" fill="#22d3ee" opacity="0.7" className="vigil-light" />

        <path
          d="M20 22 C20 14 25 10 32 10 C39 10 44 14 44 22 L44 38 C44 44 39 48 32 48 C25 48 20 44 20 38 Z"
          fill="url(#vigil-hull)"
          stroke="#1e3a5f"
          strokeWidth="1.25"
        />
        <path
          d="M24 18 C24 15 27 13 32 13 C37 13 40 15 40 18"
          stroke="url(#vigil-rim)"
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        <path d="M32 10 V5" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        <circle cx="32" cy="4" r="1.6" fill="#22d3ee" className="vigil-light" />

        <path d="M20 28 L14 26 L14 34 L20 36 Z" fill="#0f1a2c" stroke="#1e3a5f" strokeWidth="1" />
        <path d="M44 28 L50 26 L50 34 L44 36 Z" fill="#0f1a2c" stroke="#1e3a5f" strokeWidth="1" />

        <g className="vigil-gaze" style={reduced ? { animation: "none" } : undefined}>
          <circle cx="32" cy="30" r="9" fill="#061018" stroke="url(#vigil-rim)" strokeWidth="1.4" />
          <g className="vigil-eye" style={reduced ? { animation: "none" } : undefined}>
            <circle cx="32" cy="30" r="5.5" fill="url(#vigil-lens)" />
            <circle cx="32" cy="30" r="2" fill="#020617" />
            <circle cx="33.2" cy="28.6" r="1" fill="#ecfeff" opacity="0.85" />
          </g>
          <path d="M32 21.5 V23.5" stroke="#67e8f9" strokeWidth="1" opacity="0.55" />
          <path d="M23.5 30 H25.5" stroke="#67e8f9" strokeWidth="1" opacity="0.4" />
          <path d="M38.5 30 H40.5" stroke="#67e8f9" strokeWidth="1" opacity="0.4" />
        </g>

        <rect x="26" y="40" width="12" height="2" rx="1" fill="#0b1524" stroke="#1e3a5f" strokeWidth="0.75" />
        <rect
          x="27"
          y="40.4"
          width={mood === "alert" ? 10 : mood === "ack" ? 8 : 5}
          height="1.2"
          rx="0.6"
          fill={mood === "alert" ? "#f87171" : "#22d3ee"}
          className="vigil-light"
          opacity={0.9}
        />

        {mood === "alert" && (
          <path d="M32 16 L34 19 H30 Z" fill="#f87171" opacity="0.9" className="vigil-light" />
        )}
      </svg>
    </div>
  );
}

export default Vigil;
