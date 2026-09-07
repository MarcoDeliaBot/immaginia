"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ASSISTENTE "COME FUNZIONA" (Marco 20/7) — pulsante flottante in basso a destra
// nell'editor. Apre un pannello che: SCRIVE i passi, li mostra con una DEMO
// ANIMATA e li LEGGE ad alta voce (Web Speech, voce nella lingua dell'utente).
// Ricerca per parole chiave. Contenuti in assist-content.ts (it+en).
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, Keyboard, PlayCircle, Search, Sparkles, Volume2, Square, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import {
  HELP_TOPICS,
  HelpTopic,
  loc,
  topicSpeech,
} from "./assist-content";
import { AssistDemo } from "./assist-demo";
import { EDITOR_ONBOARDING_EVENT } from "./editor-onboarding";

const speechOK = () =>
  typeof window !== "undefined" && "speechSynthesis" in window;

export const HelpAssistant = () => {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  // La porta del menu Aiuto (il «?» della colonna di sinistra): stessa
  // forma degli altri eventi dell'editor (scorciatoie, trovae-sostituisci).
  useEffect(() => {
    const apri = () => setOpen(true);
    window.addEventListener("immaginia:aiuto", apri);
    return () => window.removeEventListener("immaginia:aiuto", apri);
  }, []);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const supported = useRef(false);

  useEffect(() => {
    supported.current = speechOK();
    if (speechOK()) window.speechSynthesis.getVoices(); // scalda l'elenco voci
  }, []);

  // ferma la voce quando si chiude, si cambia argomento o si smonta
  const stopSpeech = () => {
    if (speechOK()) window.speechSynthesis.cancel();
    setSpeakingId(null);
  };
  useEffect(() => stopSpeech, []);
  useEffect(() => {
    if (!open) stopSpeech();
  }, [open]);

  const pickVoice = (): SpeechSynthesisVoice | undefined => {
    const voices = window.speechSynthesis.getVoices();
    return (
      voices.find((v) => v.lang?.toLowerCase().startsWith(lang)) ??
      voices.find((v) => v.lang?.toLowerCase().startsWith("en"))
    );
  };

  const speak = (topic: HelpTopic) => {
    if (!speechOK()) return;
    window.speechSynthesis.cancel();
    if (speakingId === topic.id) {
      setSpeakingId(null);
      return;
    }
    const u = new SpeechSynthesisUtterance(topicSpeech(topic, lang));
    u.lang = lang === "en" ? "en-US" : lang;
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = 1;
    u.onend = () => setSpeakingId(null);
    u.onerror = () => setSpeakingId(null);
    setSpeakingId(topic.id);
    window.speechSynthesis.speak(u);
  };

  const topic = useMemo(
    () => HELP_TOPICS.find((x) => x.id === topicId) ?? null,
    [topicId],
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HELP_TOPICS;
    return HELP_TOPICS.filter(
      (x) =>
        loc(x.title, lang).toLowerCase().includes(q) ||
        x.keywords.toLowerCase().includes(q),
    );
  }, [query, lang]);

  const back = () => {
    stopSpeech();
    setTopicId(null);
  };

  const startTour = () => {
    stopSpeech();
    setOpen(false);
    window.dispatchEvent(new Event(EDITOR_ONBOARDING_EVENT));
  };

  return (
    <>
      {/* pulsante flottante: solo icona, si apre al clic (tooltip col nome) */}
      <button
        type="button"
        data-testid="help-fab"
        onClick={() => setOpen((o) => !o)}
        title={t("help.button")}
        aria-label={t("help.button")}
        className="fixed bottom-[calc(84px+env(safe-area-inset-bottom))] right-3 z-[67] grid size-12 place-items-center rounded-full grad-magia text-primary-foreground shadow-lg transition hover:brightness-105 lg:bottom-4 lg:right-4 lg:z-[45]"
      >
        <Sparkles className="size-5" />
      </button>

      {open && (
        <div
          data-testid="help-panel"
          className="fixed bottom-[calc(144px+env(safe-area-inset-bottom))] right-3 z-[67] flex max-h-[64vh] w-[360px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl lg:bottom-20 lg:right-4 lg:z-[46] lg:max-h-[74vh] lg:max-w-[calc(100vw-2rem)]"
        >
          {/* header */}
          {/* La fascia segue il tema (bg-muted, il ruolo delle superfici
              secondarie — lo stesso delle intestazioni vicine): prima portava
              from-violet-50 to-fuchsia-50 FISSI, e di notte il titolo misurava
              1,01 e il secondario 2,34 (voce 201; prova
              test-voce-201-aiuto.mjs: rossa prima, verde dopo). Le anteprime
              vuote degli altri file che portano lo stesso gradiente restano
              come sono: li' non c'e' testo sopra, ed e' legittimo. */}
          <div className="flex items-center gap-2 px-4 py-3 border-b bg-muted">
            {topic ? (
              <button
                type="button"
                data-testid="help-back"
                onClick={back}
                // ⚠️ `hover:bg-accent`, non `hover:bg-primary-foreground/70` (22/8):
                // vedi la nota sul pulsante di chiusura qui sotto.
                className="size-8 -ml-1 rounded-full hover:bg-accent flex items-center justify-center text-muted-foreground"
                aria-label={t("help.back")}
              >
                <ChevronLeft className="size-5" />
              </button>
            ) : (
              <span className="size-8 rounded-full grad-magia text-primary-foreground flex items-center justify-center">
                <Sparkles className="size-4" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-foreground leading-tight truncate">
                {topic ? loc(topic.title, lang) : t("help.title")}
              </p>
              {!topic && (
                <p className="text-min text-muted-foreground leading-tight">
                  {t("help.subtitle")}
                </p>
              )}
            </div>
            <button
              type="button"
              data-testid="help-close"
              onClick={() => setOpen(false)}
              // ⚠️ `hover:bg-accent`, non `hover:bg-primary-foreground/70` (22/8).
              // Il secondo è il token del TESTO sopra il viola, bianco puro nei due
              // temi, e qui faceva da fondo dell’hover: un velo bianco al 70% sopra
              // un’intestazione già quasi bianca, cioè un hover invisibile (stacco
              // 1,05) che per giunta SCHIARISCE. `--accent` è il ruolo fatto per
              // questo — la superficie di ciò che si sta puntando — e segue il tema:
              // di notte l’icona passa da 2,39 a 5,71.
              className="size-8 rounded-full hover:bg-accent flex items-center justify-center text-muted-foreground"
              aria-label={t("common.close")}
            >
              <X className="size-4" />
            </button>
          </div>

          {/* corpo */}
          {!topic ? (
            <>
              <div className="p-3 border-b">
                <div className="flex items-center gap-2 rounded-xl border bg-muted px-3 h-10 focus-within:bg-card focus-within:border-primary/40 transition">
                  <Search className="size-4 text-muted-foreground shrink-0" />
                  <input
                    data-testid="help-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("help.search")}
                    className="w-full bg-transparent text-[14px] outline-none"
                  />
                </div>
              </div>
              <div className="overflow-y-auto p-2" data-testid="help-list">
                {!query.trim() && (
                  <button
                    type="button"
                    data-testid="help-shortcuts"
                    onClick={() => {
                      window.dispatchEvent(new Event("immaginia.sc-apri"));
                      setOpen(false);
                    }}
                    className="mb-1 w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted transition"
                  >
                    <span className="size-9 shrink-0 rounded-lg bg-primary/10 text-marchio-testo flex items-center justify-center">
                      <Keyboard className="size-[18px]" />
                    </span>
                    <span className="text-[14px] font-medium text-foreground">
                      {t("sc.title")}
                    </span>
                  </button>
                )}
                {!query.trim() && (
                  <button
                    type="button"
                    data-testid="help-start-tour"
                    onClick={startTour}
                    className="mb-1 w-full flex items-center gap-3 rounded-xl border border-primary/15 bg-primary/5 px-3 py-3 text-left transition hover:bg-primary/10"
                  >
                    <span className="size-9 shrink-0 rounded-lg grad-magia text-primary-foreground flex items-center justify-center">
                      <PlayCircle className="size-[18px]" />
                    </span>
                    <span>
                      <span className="block text-[14px] font-semibold text-foreground">
                        {lang === "it" ? "Tour rapido di 30 secondi" : "30-second quick tour"}
                      </span>
                      <span className="block text-min text-muted-foreground">
                        {lang === "it" ? "Scopri le azioni essenziali" : "Learn the essential actions"}
                      </span>
                    </span>
                  </button>
                )}
                {results.length === 0 ? (
                  <p className="text-min text-muted-foreground text-center py-8">
                    {t("help.empty")}
                  </p>
                ) : (
                  results.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      data-testid={`help-topic-${x.id}`}
                      onClick={() => setTopicId(x.id)}
                      className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted transition"
                    >
                      <span className="size-9 shrink-0 rounded-lg bg-primary/10 text-marchio-testo flex items-center justify-center">
                        <x.icon className="size-[18px]" />
                      </span>
                      <span className="text-[14px] font-medium text-foreground">
                        {loc(x.title, lang)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="overflow-y-auto p-4 space-y-4" data-testid="help-detail">
              <AssistDemo scene={topic.scene} />
              <ol className="space-y-2.5">
                {topic.steps.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="size-6 shrink-0 rounded-full bg-primary/10 text-marchio-testo text-min font-semibold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="text-[14px] text-foreground leading-relaxed">
                      {loc(s, lang)}
                    </span>
                  </li>
                ))}
              </ol>
              {supported.current && (
                <button
                  type="button"
                  data-testid="help-listen"
                  onClick={() => speak(topic)}
                  className={cn(
                    "w-full h-11 rounded-xl text-[14px] font-medium inline-flex items-center justify-center gap-2 transition",
                    speakingId === topic.id
                      ? "bg-primary/10 text-marchio-testo"
                      : "grad-magia text-primary-foreground hover:brightness-105",
                  )}
                >
                  {speakingId === topic.id ? (
                    <>
                      <Square className="size-4" /> {t("help.stop")}
                    </>
                  ) : (
                    <>
                      <Volume2 className="size-4" /> {t("help.listen")}
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
};
