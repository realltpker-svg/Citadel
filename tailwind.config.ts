import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        citadel: {
          void: "#020617",
          abyss: "#030b1a",
          navy: "#0a1628",
          steel: "#132038",
          edge: "#1e3a5f",
          mist: "#94a3b8",
          frost: "#e2e8f0",
          cyan: "#22d3ee",
          blue: "#38bdf8",
          ice: "#67e8f9",
          alert: "#f87171",
          warn: "#fbbf24",
          ok: "#34d399",
        },
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      fontFamily: {
        display: ["var(--font-oxanium)", "ui-sans-serif", "sans-serif"],
        body: ["var(--font-sora)", "ui-sans-serif", "sans-serif"],
        sans: ["var(--font-sora)", "ui-sans-serif", "sans-serif"],
      },
      boxShadow: {
        hud: "0 0 0 1px rgba(34, 211, 238, 0.12), 0 8px 32px rgba(2, 6, 23, 0.55)",
        panel: "0 1px 0 rgba(255,255,255,0.04) inset, 0 12px 40px rgba(0,0,0,0.35)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-4px)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        scan: {
          "0%": { transform: "translateY(-100%)", opacity: "0" },
          "15%": { opacity: "0.45" },
          "100%": { transform: "translateY(220%)", opacity: "0" },
        },
        "vigil-blink": {
          "0%, 92%, 100%": { transform: "scaleY(1)" },
          "96%": { transform: "scaleY(0.08)" },
        },
        "vigil-look": {
          "0%, 100%": { transform: "translateX(0)" },
          "30%": { transform: "translateX(1.5px)" },
          "60%": { transform: "translateX(-1.5px)" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        float: "float 4.5s ease-in-out infinite",
        "pulse-soft": "pulse-soft 2.8s ease-in-out infinite",
        scan: "scan 6s ease-in-out infinite",
        "vigil-blink": "vigil-blink 5.5s ease-in-out infinite",
        "vigil-look": "vigil-look 7s ease-in-out infinite",
        "fade-up": "fade-up 0.45s ease-out both",
      },
      spacing: {
        "safe-top": "var(--safe-top)",
        "safe-bottom": "var(--safe-bottom)",
        "safe-left": "var(--safe-left)",
        "safe-right": "var(--safe-right)",
        "nav-h": "var(--nav-h)",
        "topbar-h": "var(--topbar-h)",
      },
    },
  },
  plugins: [],
} satisfies Config;
