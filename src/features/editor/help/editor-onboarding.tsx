"use client";

import {
  CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutTemplate,
  MousePointer2,
  Sparkles,
  WandSparkles,
  X,
} from "lucide-react";

import { useI18n } from "@/lib/i18n";

export const EDITOR_ONBOARDING_EVENT = "immaginia:onboarding:start";
const STORAGE_KEY = "immaginia.onboarding.v1";

type Copy = { it: string; en: string };
type Target = "sidebar" | "canvas" | "export";
type Step = {
  id: string;
  icon: typeof Sparkles;
  title: Copy;
  body: Copy;
  hint: Copy;
  target?: Target;
};

const STEPS: Step[] = [
  {
    id: "welcome",
    icon: Sparkles,
    title: { it: "Benvenuto in Immaginia", en: "Welcome to Immaginia" },
    body: {
      it: "In 30 secondi scoprirai il percorso essenziale per creare, collaborare e pubblicare il tuo primo progetto.",
      en: "In 30 seconds, you will learn the essential flow to create, collaborate and publish your first project.",
    },
    hint: {
      it: "Potrai riaprire questo tour in qualsiasi momento da Come funziona.",
      en: "You can restart this tour at any time from How it works.",
    },
  },
  {
    id: "create",
    icon: LayoutTemplate,
    target: "sidebar",
    title: { it: "Inizia dai contenuti", en: "Start with content" },
    body: {
      it: "La barra laterale raccoglie template, immagini, testo, forme, stili e gli strumenti AI. Scegli una voce per aggiungere o trasformare contenuti.",
      en: "The sidebar contains templates, images, text, shapes, styles and AI tools. Choose an item to add or transform content.",
    },
    hint: {
      it: "Suggerimento: un template è il modo più rapido per partire.",
      en: "Tip: a template is the fastest way to get started.",
    },
  },
  {
    id: "edit",
    icon: MousePointer2,
    target: "canvas",
    title: { it: "Seleziona e modifica", en: "Select and edit" },
    body: {
      it: "Clicca un elemento sul foglio: appariranno i controlli contestuali. Puoi spostarlo, ridimensionarlo e usare Magic Layers per riconoscere e modificare le parti di un'immagine.",
      en: "Click an element on the canvas to reveal contextual controls. Move it, resize it, or use Magic Layers to recognize and edit parts of an image.",
    },
    hint: {
      it: "Le modifiche vengono salvate automaticamente.",
      en: "Your changes are saved automatically.",
    },
  },
  {
    id: "share",
    icon: Download,
    target: "export",
    title: { it: "Esporta, condividi, cresci", en: "Export, share, grow" },
    body: {
      it: "Scarica il risultato nel formato giusto oppure usa Condividi per invitare collaboratori e pubblicarlo nella community.",
      en: "Download the result in the right format, or use Share to invite collaborators and publish it to the community.",
    },
    hint: {
      it: "Ora sei pronto: crea qualcosa di tuo.",
      en: "You are ready: create something of your own.",
    },
  },
];

const copy = (value: Copy, lang: string) => (lang === "it" ? value.it : value.en);
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

interface EditorOnboardingProps {
  autoStart?: boolean;
}

export const EditorOnboarding = ({ autoStart = true }: EditorOnboardingProps) => {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  // Spunta esplicita «non mostrare più all'avvio» (Marco 22/7): attiva di
  // default; se l'utente la toglie, il tour ricomparirà al prossimo avvio.
  const [dontShowAgain, setDontShowAgain] = useState(true);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const cardRef = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const step = STEPS[stepIndex];

  const start = useCallback(() => {
    previousFocus.current = document.activeElement as HTMLElement | null;
    setStepIndex(0);
    setOpen(true);
  }, []);

  const closeAndRemember = useCallback(() => {
    try {
      if (dontShowAgain) window.localStorage.setItem(STORAGE_KEY, "1");
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Il tour resta comunque chiudibile quando lo storage non è disponibile.
    }
    setOpen(false);
    requestAnimationFrame(() => {
      const fallback = document.querySelector<HTMLElement>('[data-testid="help-fab"]');
      const destination = previousFocus.current?.isConnected
        ? previousFocus.current
        : fallback;
      destination?.focus();
    });
  }, [dontShowAgain]);

  useEffect(() => {
    const onStart = () => start();
    window.addEventListener(EDITOR_ONBOARDING_EVENT, onStart);

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (autoStart) {
      let alreadySeen = false;
      try {
        alreadySeen = window.localStorage.getItem(STORAGE_KEY) === "1";
      } catch {
        // Un browser che blocca lo storage può comunque mostrare il tour.
      }
      if (!alreadySeen) timer = setTimeout(start, 900);
    }

    return () => {
      window.removeEventListener(EDITOR_ONBOARDING_EVENT, onStart);
      if (timer) clearTimeout(timer);
    };
  }, [autoStart, start]);

  useEffect(() => {
    if (!open) return;
    const focusFrame = requestAnimationFrame(() => cardRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAndRemember();
      if (event.key === "ArrowRight" && stepIndex < STEPS.length - 1) {
        setStepIndex((current) => current + 1);
      }
      if (event.key === "ArrowLeft" && stepIndex > 0) {
        setStepIndex((current) => current - 1);
      }
      if (event.key === "Tab" && cardRef.current) {
        const focusable = Array.from(
          cardRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === cardRef.current)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeAndRemember, open, stepIndex]);

  useEffect(() => {
    if (!open || !step.target) {
      setTargetRect(null);
      return;
    }
    const update = () => {
      const element = document.querySelector<HTMLElement>(
        `[data-onboarding="${step.target}"]`,
      );
      setTargetRect(element?.getBoundingClientRect() ?? null);
    };
    const frame = requestAnimationFrame(update);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
    };
  }, [open, step.target]);

  const cardStyle = useMemo<CSSProperties>(() => {
    if (!targetRect || !step.target) {
      return {
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
      };
    }

    const width = Math.min(400, window.innerWidth - 32);
    if (step.target === "sidebar") {
      return {
        left: clamp(targetRect.right + 20, 16, window.innerWidth - width - 16),
        top: clamp(targetRect.top + 52, 16, window.innerHeight - 440),
      };
    }
    if (step.target === "export") {
      return {
        right: 16,
        top: clamp(targetRect.bottom + 18, 16, window.innerHeight - 440),
      };
    }
    return {
      right: 24,
      top: clamp(targetRect.top + 84, 16, window.innerHeight - 440),
    };
  }, [step.target, targetRect]);

  if (!open) return null;

  const isLast = stepIndex === STEPS.length - 1;
  const StepIcon = step.icon;

  return (
    <div
      data-testid="editor-onboarding"
      data-step={step.id}
      className="fixed inset-0 z-[90]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-onboarding-title"
    >
      {targetRect ? (
        <div
          data-testid="onboarding-highlight"
          data-target={step.target}
          className="fixed rounded-xl ring-4 ring-white/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.66)] transition-all duration-300"
          style={{
            left: Math.max(6, targetRect.left - 6),
            top: Math.max(6, targetRect.top - 6),
            width: Math.max(12, targetRect.width + 12),
            height: Math.max(12, targetRect.height + 12),
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-[var(--sovrapposizione)]" />
      )}

      <section
        ref={cardRef}
        tabIndex={-1}
        data-testid="onboarding-card"
        style={cardStyle}
        // ⚠️ `border-border`, non `border-primary-foreground/50` (22/8): quello è
        // il token del testo sopra il viola, bianco puro nei due temi. Su una
        // carta `bg-card` significava un bordo bianco su carta bianca — di
        // giorno spariva nel proprio fondo (contrasto 1,00), di notte diventava
        // un anello marcato che nessun'altra carta ha. `--border` è il token
        // fatto per questo, e segue il tema invece di ignorarlo.
        className="fixed max-h-[calc(100vh-2rem)] w-[min(400px,calc(100vw-2rem))] overflow-y-auto rounded-3xl border border-border bg-card shadow-2xl outline-none"
      >
        <div className="relative bg-gradient-to-br from-violet-600 via-fuchsia-600 to-orange-400 px-6 pb-7 pt-6 text-primary-foreground">
          <button
            type="button"
            onClick={closeAndRemember}
            aria-label={lang === "it" ? "Chiudi il tour" : "Close tour"}
            data-testid="onboarding-close"
            className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-primary-foreground/15 transition hover:bg-primary-foreground/25"
          >
            <X className="size-4" />
          </button>
          <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary-foreground/20 shadow-inner">
            <StepIcon className="size-6" />
          </span>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary-foreground/75">
            {lang === "it" ? "Tour rapido" : "Quick tour"} · {stepIndex + 1}/{STEPS.length}
          </p>
          <h2 id="editor-onboarding-title" className="text-2xl font-bold leading-tight">
            {copy(step.title, lang)}
          </h2>
        </div>

        <div className="space-y-5 p-6">
          <p className="text-[15px] leading-relaxed text-foreground">
            {copy(step.body, lang)}
          </p>
          <div className="flex gap-2.5 rounded-2xl bg-violet-50 px-3.5 py-3 text-[13px] leading-relaxed text-violet-800">
            <WandSparkles className="mt-0.5 size-4 shrink-0" />
            <span>{copy(step.hint, lang)}</span>
          </div>

          <label className="flex cursor-pointer select-none items-center gap-2.5 text-min font-medium text-muted-foreground">
            <input
              type="checkbox"
              data-testid="onboarding-dont-show"
              checked={dontShowAgain}
              onChange={(event) => setDontShowAgain(event.target.checked)}
              className="size-4 shrink-0 accent-primary"
            />
            {lang === "it"
              ? "Non mostrare più questo tour all'avvio"
              : "Don't show this tour again on startup"}
          </label>

          <div className="flex gap-1.5" aria-hidden="true">
            {STEPS.map((item, index) => (
              <span
                key={item.id}
                className={`h-1.5 flex-1 rounded-full transition ${
                  index <= stepIndex ? "bg-primary" : "bg-muted"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            {stepIndex > 0 ? (
              <button
                type="button"
                data-testid="onboarding-back"
                onClick={() => setStepIndex((current) => current - 1)}
                className="inline-flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-medium text-muted-foreground transition hover:bg-muted"
              >
                <ChevronLeft className="size-4" />
                {lang === "it" ? "Indietro" : "Back"}
              </button>
            ) : (
              <button
                type="button"
                data-testid="onboarding-skip"
                onClick={closeAndRemember}
                className="h-10 rounded-xl px-3 text-sm font-medium text-muted-foreground transition hover:bg-muted"
              >
                {lang === "it" ? "Salta" : "Skip"}
              </button>
            )}
            <button
              type="button"
              data-testid={isLast ? "onboarding-finish" : "onboarding-next"}
              onClick={() =>
                isLast
                  ? closeAndRemember()
                  : setStepIndex((current) => current + 1)
              }
              className="inline-flex h-11 items-center gap-1.5 rounded-xl grad-magia px-5 text-sm font-semibold text-primary-foreground shadow-lg transition hover:brightness-105"
            >
              {isLast
                ? lang === "it"
                  ? "Inizia a creare"
                  : "Start creating"
                : lang === "it"
                  ? "Avanti"
                  : "Next"}
              {!isLast && <ChevronRight className="size-4" />}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
