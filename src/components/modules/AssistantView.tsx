"use client";

import { useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import {
  Button,
  Input,
  Panel,
  PanelTitle,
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

const EXAMPLES_NL = [
  "taak bel de dokter morgen",
  "herinnering vergadering om 15:00",
  "notitie idee voor keuken",
  "timer 10",
  "welke taken",
  "agenda",
];

const EXAMPLES_EN = [
  "task call the doctor tomorrow",
  "remind me meeting at 3pm",
  "note kitchen idea",
  "timer 10",
  "what tasks",
  "schedule",
];

export function AssistantView() {
  const { runAssistant, settings, refresh } = useCitadel();
  const lang = settings.language;
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const examples = lang === "nl" ? EXAMPLES_NL : EXAMPLES_EN;

  async function submit(value = text) {
    const v = value.trim();
    if (!v) return;
    setBusy(true);
    try {
      const res = await runAssistant(v);
      setReply(res.reply);
      setText("");
      await refresh();
    } catch (e) {
      setReply(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  function startVoice() {
    const SR =
      (window as unknown as { SpeechRecognition?: new () => SpeechRec })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec })
        .webkitSpeechRecognition;
    if (!SR) {
      setReply(
        lang === "nl"
          ? "Spraakherkenning niet beschikbaar in deze browser."
          : "Speech recognition not available in this browser.",
      );
      return;
    }
    const rec = new SR();
    rec.lang = lang === "nl" ? "nl-NL" : "en-US";
    rec.continuous = false;
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript ?? "";
      setText(transcript);
      void submit(transcript);
    };
    rec.onend = () => setListening(false);
    rec.start();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Panel>
        <PanelTitle>{t(lang, "assistant")}</PanelTitle>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              lang === "nl"
                ? "Typ een opdracht…"
                : "Type a command…"
            }
            disabled={busy}
          />
          <Button type="submit" disabled={busy}>
            →
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={startVoice}
            disabled={listening || busy}
          >
            {listening ? t(lang, "listening") : t(lang, "voice")}
          </Button>
        </form>
      </Panel>

      {reply && (
        <Panel className="border-cyan-400/30 bg-cyan-950/20">
          <pre className="whitespace-pre-wrap font-sans text-sm text-cyan-50">
            {reply}
          </pre>
        </Panel>
      )}

      <Panel>
        <PanelTitle>
          {lang === "nl" ? "Voorbeelden" : "Examples"}
        </PanelTitle>
        <div className="flex flex-wrap gap-2">
          {examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => void submit(ex)}
              className="rounded-lg border border-cyan-500/20 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-cyan-500/10"
            >
              {ex}
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}
