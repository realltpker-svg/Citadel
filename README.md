# CITADEL — Personal Command System

Premium iPhone-first Progressive Web App: notes, tasks, calendar, reminders, alarms, timers, projects, ideas, lists, weather, world clocks, briefings, assistant, and search — with VIGIL as optional companion.

## Stack

- Next.js App Router + TypeScript + Tailwind
- Postgres (production via `cursor-app.json`) / PGlite locally
- Cursor private-app identity
- Service worker + Web Push (VAPID)
- Open-Meteo weather (no API key)
- Dutch default language, Europe/Amsterdam, 24h time

## Local development

```bash
npm install
npm run icons
npm run dev
```

Open http://127.0.0.1:3000 — local identity is simulated (`cursor/identity.dev.ts`).

## iPhone install (after publish)

1. Open the published CITADEL URL in **Safari** (not in-app browsers).
2. Tap **Deel** → **Zet op beginscherm**.
3. Open CITADEL from the home-screen icon (standalone mode).
4. In **Instellingen**, enable notifications / Web Push when prompted.

### Platform limits (honest)

- iOS PWAs cannot run independent system alarms. Alarm Center works via Web Push and/or while CITADEL is open.
- Web Push requires Home Screen install + notification permission.
- Server reminder scheduling needs VAPID secrets + cron (`/api/cron/reminders`).

## Secrets (published app)

| Name | Purpose |
|------|---------|
| `VAPID_PUBLIC_KEY` | Web Push public key |
| `VAPID_PRIVATE_KEY` | Web Push private key |
| `VAPID_SUBJECT` | e.g. `mailto:you@example.com` |
| `CRON_SECRET` | Optional bearer for cron route |

Generate keys: `npx web-push generate-vapid-keys`

## Modules

Command Center · Quick Notepad · Notes · Tasks · Reminders · Calendar (NL holidays) · Alarms · Timers · Projects · Idea Vault · Lists · World Clock · Weather · Notifications · Assistant (deterministic NL/EN) · Search · Morning/Evening Briefing · Settings

---

## HOLLOW DESCENT

The action RPG lives in [`hollow-descent/`](./hollow-descent/):

```bash
cd hollow-descent
npm install
npm run dev
```

See `hollow-descent/README.md` and `hollow-descent/DEPLOY.md`.
