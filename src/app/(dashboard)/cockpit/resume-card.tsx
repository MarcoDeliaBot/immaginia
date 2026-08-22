"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «RIPRENDI DA DOVE AVEVI LASCIATO» (Creative Cockpit, intervento 1 — Marco 27/7).
//
// La scheda grande della colonna principale. Prende il posto del blocco viola
// «Che cosa vuoi creare oggi?», che era gradevole e non accompagnava nessuno.
//
// La regola che regge tutta la riprogettazione, parole di Marco:
// «La dashboard non deve mostrare tutto ciò che l'utente ha fatto. Deve
// suggerirgli la cosa migliore da fare adesso.»
//
// Due scelte che vengono da errori già pagati altrove:
//
// · **Senza progetti questa scheda cambia mestiere.** Una scheda «riprendi»
//   vuota sarebbe peggio del blocco viola che sostituisce: a chi si è appena
//   registrato mostrerebbe un buco. Diventa un invito, e manda a destra.
// · **Lo stato del lavoro è una frase, non un pallino.** «Il progetto è pronto
//   per essere completato» dice cosa fare; un badge grigio «bozza» no.
// ─────────────────────────────────────────────────────────────────────────────

import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Copy,
  Eye,
  Globe,
  Loader2,
  Pencil,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";

import { useI18n } from "@/lib/i18n";
import { projectKind, type ProjectItem } from "../projects-view";
import { ThumbImg } from "../thumb-img";
import { enCockpit } from "@/lib/i18n/en-cockpit";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enDash } from "@/lib/i18n/en-dash";

registraDizionarioExtra(enDash);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enCockpit);


interface ResumeCardProps {
  project: ProjectItem | null;
  loading?: boolean;
  onDuplicate: (id: string) => void;
  onPublish: (id: string) => void;
  duplicating?: boolean;
  publishing?: boolean;
}

/** Saluto per fascia oraria. L'ora è quella di CHI GUARDA, non del server. */
export const greetingKey = (hour: number) =>
  hour < 12
    ? "cockpit.greet.morning"
    : hour < 18
      ? "cockpit.greet.afternoon"
      : "cockpit.greet.evening";

/**
 * La frase di stato. L'ordine conta: «pubblico» vince perché il lavoro è già
 * fuori, e «senza nome» viene prima di «pronto per essere completato» perché è
 * l'unico dei tre che chiede un'azione precisa.
 *
 * `untitledLabel` è `t("dash.untitled")`, e va passata: il nome predefinito è
 * **tradotto** — «Progetto senza titolo», «Untitled project», «Unbenanntes
 * Projekt». La prima versione di questa funzione lo indovinava con
 * `/^(untitled|senza titolo)/i`, che sbagliava su tutte e trentadue le lingue
 * tranne l'inglese (e anche in italiano, perché la stringa comincia con
 * «Progetto»). L'ha bocciata il test unitario, non un utente.
 */
export const resumeStateKey = (project: ProjectItem, untitledLabel?: string) => {
  if (project.isPublic) return "cockpit.resume.state.public";
  const name = project.name?.trim() ?? "";
  const isUntitled =
    !name ||
    (untitledLabel ? name.toLowerCase() === untitledLabel.trim().toLowerCase() : false);
  return isUntitled ? "cockpit.resume.state.untitled" : "cockpit.resume.state.draft";
};

export const ResumeCard = ({
  project,
  loading,
  onDuplicate,
  onPublish,
  duplicating,
  publishing,
}: ResumeCardProps) => {
  const { t, lang } = useI18n();
  const router = useRouter();

  // ───────────────────────────────────────────────────────────────────────────
  // NEMMENO UNA DATA ASSOLUTA SI PUÒ SCRIVERE SUL SERVER (30/7)
  //
  // Qui sotto c'è `toLocaleString`, e dipende da DUE cose che il server non
  // conosce: il **fuso** di chi guarda (il server sta su UTC) e la sua
  // **lingua** (il server parte in inglese, il browser passa all'italiano dopo
  // aver caricato il dizionario). Il server scriveva «Jul 30, 06:59 AM» e il
  // browser «30 lug, 07:00»: per React è una pagina diversa, quindi butta via
  // l'HTML arrivato e ridisegna — errore #418.
  //
  // Non è teoria: è la misura che ha chiuso l'indagine aperta dalla release 57.
  // Il difetto compariva **solo sotto carico** perché con la macchina libera
  // server e browser rendono nello stesso minuto e le due stringhe combaciano
  // per caso; con otto browser in parallelo il minuto cambia, e salta fuori.
  // Un difetto che si vede solo quando c'è traffico è il peggiore da trovare.
  //
  // Stessa cura di `when()` in `projects-view` (rel. 57): al primo giro il
  // browser disegna ESATTAMENTE quello che ha disegnato il server — niente — e
  // la data compare subito dopo, quando a rispondere è un orologio solo.
  // ───────────────────────────────────────────────────────────────────────────
  const [orologio, setOrologio] = useState(false);
  useEffect(() => setOrologio(true), []);

  if (loading) {
    return (
      <div
        data-testid="cockpit-resume-skeleton"
        className="min-h-[264px] animate-pulse rounded-2xl border border-border bg-background p-6"
      >
        <div className="h-5 w-56 rounded bg-muted" />
        <div className="mt-5 flex gap-5">
          <div className="h-32 w-40 rounded-xl bg-muted" />
          <div className="flex-1 space-y-3 pt-2">
            <div className="h-4 w-2/3 rounded bg-muted" />
            <div className="h-4 w-1/2 rounded bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  // ── Nessun progetto: la scheda diventa un invito ─────────────────────────
  if (!project) {
    return (
      <div
        data-testid="cockpit-resume-empty"
        className="flex min-h-[264px] flex-col justify-center rounded-2xl border border-border bg-background p-7"
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-marchio-testo">
          <Sparkles className="size-6" />
        </span>
        <h2 className="mt-4 text-[21px] font-bold text-foreground">
          {t("cockpit.empty.title")}
        </h2>
        <p className="mt-2 max-w-md text-[15px] leading-7 text-muted-foreground">
          {t("cockpit.empty.body")}
        </p>
      </div>
    );
  }

  const kind = projectKind(project.width, project.height);
  const edited = orologio
    ? new Date(project.updatedAt).toLocaleString(lang || "it", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <section
      data-testid="cockpit-resume"
      // GRADIENTE VIOLA (27/7, riferimento approvato). Era bianca come la scheda
      // accanto, e due schede identiche affiancate non dicono quale delle due
      // guardare per prima. Il riferimento usa il colore per fare esattamente
      // quello: «riprendi» è la proposta, «crea» è l'alternativa.
      // È anche il motivo per cui il viola non serve altrove nella pagina —
      // un colore che evidenzia tutto non evidenzia niente.
      className="flex min-w-0 flex-col rounded-[20px] bg-[linear-gradient(135deg,#7738f4_0%,#942be7_50%,#c520c5_100%)] p-4 text-primary-foreground sm:p-6"
      // Da qui in giu' la scheda sta sopra un gradiente del marchio, identico di
      // giorno e di notte: i colori chiari qui dentro restano fissi a posta.
    >
      <h2 className="text-[15px] font-semibold uppercase tracking-wide text-violet-100 sm:text-[24px] sm:font-bold sm:normal-case sm:tracking-normal sm:text-primary-foreground">
        {t("cockpit.resume.title")}
      </h2>

      {/* ⚠️ `min-w-0` NON È COSMETICO (4/8, segnalato da Marco con lo screenshot).
          Senza, un figlio flex non scende MAI sotto la larghezza del suo
          contenuto: `truncate` sul titolo diventa una promessa che non si
          avvera, e il nome del progetto esce dal bordo. Non si vedeva nelle
          misure perché il layout ha `overflow-x-clip`: il documento non
          scrolla, il testo viene TAGLIATO — e `scrollWidth - clientWidth`
          restava 0 mentre il titolo era illeggibile. */}
        <div className="mt-3 flex min-w-0 flex-col gap-3 sm:mt-4 sm:flex-row sm:gap-4">
        {/* Anteprima. Cliccabile: è la cosa più grande della scheda, e non
            potersi cliccare è la delusione che si prova subito. */}
        <button
          type="button"
          data-testid="cockpit-resume-thumb"
          onClick={() => router.push(`/editor/${project.id}`)}
          aria-label={t("cockpit.resume.continue")}
          className="group relative flex h-[104px] w-full shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-white/20 bg-primary-foreground/10 sm:h-[182px] sm:w-[150px]"
        >
          {project.thumbnailUrl ? (
            <ThumbImg
              src={project.thumbnailUrl}
              alt={project.name}
              className="max-h-[88%] max-w-[88%] rounded-sm border border-slate-200/70 object-contain shadow-sm transition-transform duration-200 group-hover:scale-[1.04]"
              style={{ aspectRatio: `${project.width} / ${project.height}` }}
            />
          ) : (
            <span
              className="flex flex-col items-center justify-center gap-1 rounded-sm border border-violet-200/60 bg-gradient-to-br from-violet-50 to-fuchsia-50 text-violet-400 shadow-sm"
              style={{
                aspectRatio: `${project.width} / ${project.height}`,
                ...(project.width >= project.height
                  ? { width: "78%" }
                  : { height: "84%" }),
              }}
            >
              <Sparkles className="size-6" />
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <h3
            data-testid="cockpit-resume-name"
            className="truncate text-[20px] font-bold leading-tight text-primary-foreground sm:text-[19px]"
          >
            {project.name?.trim() || t("dash.untitled")}
          </h3>

          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-min text-violet-100">
            {kind && <span className="font-semibold text-primary-foreground">{t(kind)}</span>}
            {kind && <span aria-hidden>·</span>}
            <span className="tabular-nums">
              {project.width} × {project.height} px
            </span>
            <span aria-hidden>·</span>
            <span>{edited}</span>
          </p>

          {(project.pagesCount ?? 1) > 1 && (
            <p className="mt-1 text-min text-violet-100">
              {t("dash.card.pages", { n: project.pagesCount! })}
            </p>
          )}

          <p
            data-testid="cockpit-resume-state"
            className="mt-3 flex items-center gap-2 text-min font-medium text-violet-50"
          >
            {project.isPublic && <Globe className="size-4 shrink-0 text-emerald-300" />}
            {t(resumeStateKey(project, t("dash.untitled")))}
          </p>
        </div>
      </div>

      {/* Un'azione primaria sola, e un colore dominante solo — punto 12 di
          Marco: «evidenziare il pulsante principale con un solo colore». */}
      <div className="mt-auto flex flex-col gap-2 pt-4">
        <button
          type="button"
          data-testid="cockpit-resume-continue"
          onClick={() => router.push(`/editor/${project.id}`)}
          className="flex h-[46px] w-full items-center justify-center gap-2 rounded-[10px] bg-primary-foreground text-[14px] font-semibold text-marchio-testo transition hover:bg-primary/10"
        >
          <Pencil className="size-4" />
          {t("cockpit.resume.continue")}
          <ArrowRight className="size-4" />
        </button>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <a
            href={`/d/${project.id}`}
            data-testid="cockpit-resume-preview"
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[11px] border border-white/25 bg-primary-foreground/10 text-[14px] font-semibold text-primary-foreground transition hover:bg-primary-foreground/20"
          >
            <Eye className="size-4" />
            {t("cockpit.resume.preview")}
          </a>
          <button
            type="button"
            data-testid="cockpit-resume-duplicate"
            disabled={duplicating}
            onClick={() => onDuplicate(project.id)}
            // `flex-1` come «Anteprima»: una sostituzione troppo larga gli
            // aveva dato lo stile quadrato pensato per «Pubblica», e il testo
            // «Duplica» usciva dal riquadro senza sfondo. Visibile a occhio
            // nello screenshot, invisibile a `tsc` e a eslint.
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[11px] border border-white/25 bg-primary-foreground/10 text-[14px] font-semibold text-primary-foreground transition hover:bg-primary-foreground/20 disabled:opacity-60"
          >
            {duplicating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Copy className="size-4" />
            )}
            {t("cockpit.resume.duplicate")}
          </button>
          {/* Già pubblico: il pulsante lo DICE invece di sparire. Un'azione che
              scompare senza spiegazione sembra un guasto. */}
          <button
            type="button"
            data-testid="cockpit-resume-publish"
            title={
              project.isPublic
                ? t("cockpit.resume.published")
                : t("cockpit.resume.publish")
            }
            aria-label={
              project.isPublic
                ? t("cockpit.resume.published")
                : t("cockpit.resume.publish")
            }
            disabled={publishing || Boolean(project.isPublic)}
            onClick={() => onPublish(project.id)}
            className="flex h-[41px] w-[41px] shrink-0 items-center justify-center rounded-[11px] border border-white/25 bg-primary-foreground/10 text-primary-foreground transition hover:bg-primary-foreground/20 disabled:opacity-60"
          >
            {publishing ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Globe className="size-4" />
            )}
            {/* Solo l'icona: nel riferimento le azioni secondarie sono due —
                Anteprima e Duplica — e un terzo pulsante della stessa larghezza
                sbilanciava la composizione. Il nome resta in `aria-label` e
                `title`, quindi non sparisce per chi usa uno screen reader. */}
            <span className="sr-only">
              {project.isPublic
                ? t("cockpit.resume.published")
                : t("cockpit.resume.publish")}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
