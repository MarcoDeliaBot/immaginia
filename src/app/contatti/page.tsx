"use client";

// ─────────────────────────────────────────────────────────────────────────────
// /contatti — LE RICHIESTE DI CONTATTO (voce 36).
//
// ── PERCHÉ UNA PAGINA SUA, E NON UNA SCHEDA DENTRO /messages ──
// Perché sono due cose diverse e vanno guardate con due teste diverse. In
// `/messages` ci sono conversazioni **già aperte**: si legge e si risponde. Qui
// ci sono richieste **da decidere**: accetto, rifiuto, blocco, segnalo. Mischiarle
// avrebbe portato le decisioni dentro un elenco che si scorre distrattamente —
// ed è esattamente lì che si accettano cose che non si volevano accettare.
//
// Quando una richiesta viene accettata, da lì in poi si passa in `/messages`:
// la conversazione è una sola, e vive dove vivono le conversazioni.
//
// Pagina client PUBBLICA (niente `protectServer`): da sloggato l'API risponde
// 401 e si mostra l'invito ad accedere. È lo stesso schema di `/messages`, e
// serve anche a poterla provare con le API finte.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Ban,
  Check,
  Clock,
  Flag,
  Inbox,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { timeAgo } from "@/features/social/notifications";
import { ThumbImg } from "@/app/(dashboard)/thumb-img";
import {
  SchedeContatti,
  idPannello,
  idScheda,
} from "@/features/social/schede-contatti";
import { ReportDialog } from "@/features/social/report-dialog";
import { azioneAmmessa, type StatoContatto } from "@/lib/contatti";
import {
  agisci,
  leggiRichieste,
  segnaLette,
  segnalaRichiesta,
  type RichiestaContatto,
} from "@/features/social/contatti";
import { enGallery } from "@/lib/i18n/en-gallery";
import { enSocial } from "@/lib/i18n/en-social";
import { enSupport } from "@/lib/i18n/en-support";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enMessaggi } from "@/lib/i18n/en-messaggi";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enMessaggi);

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import.
registraDizionarioExtra(enSocial);
// La finestra di segnalazione usa anche le stringhe dell'assistenza.
registraDizionarioExtra(enSupport);
// E l'invito ad accedere e' una stringa della galleria, come in `/messages`.
registraDizionarioExtra(enGallery);

const COLORE_STATO: Record<StatoContatto, string> = {
  in_attesa: "bg-amber-500/10 text-amber-800 border-amber-200",
  accettata: "bg-emerald-500/10 text-emerald-800 border-emerald-200",
  rifiutata: "bg-muted text-muted-foreground border-border",
  ritirata: "bg-muted text-muted-foreground border-border",
};

export default function ContattiPage() {
  const { t, lang } = useI18n();
  const [scheda, setScheda] = useState<"ricevute" | "inviate">("ricevute");
  const [ricevute, setRicevute] = useState<RichiestaContatto[]>([]);
  const [inviate, setInviate] = useState<RichiestaContatto[]>([]);
  const [caricando, setCaricando] = useState(true);
  const [serveAccesso, setServeAccesso] = useState(false);
  const [inCorso, setInCorso] = useState<string | null>(null);
  const [segnalando, setSegnalando] = useState<string | null>(null);

  const carica = useCallback(async () => {
    const dati = await leggiRichieste();
    setRicevute(dati.ricevute);
    setInviate(dati.inviate);
    setServeAccesso(dati.serveAccesso);
    setCaricando(false);
    // Aprire la pagina spegne il pallino: le ho viste. Non cambia nessuno
    // stato — «vista» e «decisa» restano due cose diverse.
    if (!dati.serveAccesso && dati.ricevute.some((r) => !r.letta)) {
      void segnaLette();
    }
  }, []);

  useEffect(() => {
    void carica();
  }, [carica]);

  const esegui = useCallback(
    async (id: string, azione: "accetta" | "rifiuta" | "ritira") => {
      setInCorso(id);
      const fatto = await agisci(id, azione);
      if (fatto) {
        toast.success(t(`contatti.fatto.${azione}` as never));
        await carica();
      } else {
        toast.error(t("contatti.azione.errore"));
      }
      setInCorso(null);
    },
    [carica, t],
  );

  const elenco = scheda === "ricevute" ? ricevute : inviate;

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-clip bg-muted">
      <header className="sticky top-0 z-10 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-3 sm:px-4">
          <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
            <Sparkles className="size-5 text-marchio-testo" />
            immaginia
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/messages"
              className="hidden text-[14px] text-muted-foreground transition hover:text-foreground sm:inline"
            >
              {t("messages.title")}
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center rounded-full grad-magia px-3 text-[13px] font-medium text-primary-foreground transition hover:brightness-105 sm:px-4 sm:text-[14px]"
            >
              {t("social.openApp")}
            </Link>
          </div>
        </div>
      </header>

      <main
        data-testid="contatti-page"
        className="mx-auto w-full max-w-4xl flex-1 px-3 py-4 sm:px-4 sm:py-6"
      >
        <h1 className="mb-1 flex items-center gap-2 text-[22px] font-bold text-foreground">
          <Inbox className="size-5 text-marchio-testo" />
          {t("contatti.pagina.titolo")}
        </h1>
        <p className="mb-5 text-[14px] text-muted-foreground">
          {t("contatti.pagina.desc")}
        </p>

        {caricando ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : serveAccesso ? (
          <div
            data-testid="contatti-accesso"
            className="flex flex-col items-center justify-center gap-3 py-20 text-center"
          >
            <div className="grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-violet-100 to-fuchsia-100 text-4xl">
              🔒
            </div>
            <p className="text-[17px] font-semibold text-foreground">
              {t("contatti.accesso")}
            </p>
            <Link
              href="/sign-in"
              className="mt-2 inline-flex h-11 items-center rounded-xl grad-magia px-6 text-[14px] font-medium text-primary-foreground transition hover:brightness-105"
            >
              {t("gallery.signin")}
            </Link>
          </div>
        ) : (
          <>
            <SchedeContatti
              attiva={scheda}
              onCambia={setScheda}
              conteggi={{
                ricevute: ricevute.filter((r) => r.stato === "in_attesa").length,
                inviate: inviate.filter((r) => r.stato === "in_attesa").length,
              }}
              etichette={{
                ricevute: t("contatti.tab.ricevute"),
                inviate: t("contatti.tab.inviate"),
              }}
            />

            {/* ⚠️ Il pannello si fa nominare dalla scheda aperta e ne porta
                l'identificativo: senza questo legame `aria-controls` punterebbe
                a un elemento che non esiste, e la barra sarebbe una barra solo
                per finta. `tabIndex` perché quando l'elenco è vuoto qui dentro
                non c'è niente da mettere a fuoco. */}
            <div
              role="tabpanel"
              id={idPannello(scheda)}
              aria-labelledby={idScheda(scheda)}
              tabIndex={0}
              className="outline-none"
            >
            {elenco.length === 0 ? (
              <div
                data-testid="contatti-vuoto"
                className="space-y-2 rounded-2xl border bg-card p-8 text-center"
              >
                <p className="text-base font-semibold text-foreground">
                  {t(`contatti.vuoto.${scheda}` as never)}
                </p>
                <p className="text-[14px] text-muted-foreground">
                  {t(`contatti.vuoto.${scheda}.desc` as never)}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {elenco.map((richiesta) => (
                  <li
                    key={richiesta.id}
                    data-testid="contatto-item"
                    data-stato={richiesta.stato}
                    data-verso={richiesta.verso}
                    className="rounded-2xl border bg-card p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      {richiesta.persona.image ? (
                        <ThumbImg
                          src={richiesta.persona.image}
                          alt=""
                          className="size-11 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/15 text-[16px] font-semibold text-marchio-testo">
                          {(richiesta.persona.name ?? richiesta.persona.handle ?? "?")
                            .slice(0, 1)
                            .toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-foreground">
                          {richiesta.persona.name ??
                            `@${richiesta.persona.handle ?? ""}`}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
                          {richiesta.persona.handle && (
                            <Link
                              href={`/u/${richiesta.persona.handle}`}
                              className="transition hover:text-marchio-testo"
                            >
                              @{richiesta.persona.handle}
                            </Link>
                          )}
                          <span>·</span>
                          <span>{t(`contatti.motivo.${richiesta.motivo}` as never)}</span>
                          <span>·</span>
                          <span>{timeAgo(richiesta.createdAt, lang)}</span>
                        </p>
                      </div>
                      <span
                        data-testid="contatto-stato"
                        className={cn(
                          "shrink-0 rounded-full border px-3 py-1 text-[13px] font-medium",
                          COLORE_STATO[richiesta.stato],
                        )}
                      >
                        {t(`contatti.stato.${richiesta.stato}` as never)}
                      </span>
                    </div>

                    <p className="mt-3 whitespace-pre-wrap break-words text-nota leading-relaxed text-foreground">
                      {richiesta.messaggio}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {richiesta.verso === "ricevuta" &&
                        azioneAmmessa(richiesta.stato, "accetta") && (
                          <>
                            <button
                              type="button"
                              data-testid="contatto-accetta"
                              disabled={inCorso === richiesta.id}
                              onClick={() => void esegui(richiesta.id, "accetta")}
                              className="inline-flex h-10 items-center gap-2 rounded-full grad-magia px-4 text-[14px] font-medium text-primary-foreground transition hover:brightness-105 disabled:opacity-50"
                            >
                              <Check className="size-4" /> {t("contatti.accetta")}
                            </button>
                            <button
                              type="button"
                              data-testid="contatto-rifiuta"
                              disabled={inCorso === richiesta.id}
                              onClick={() => void esegui(richiesta.id, "rifiuta")}
                              className="inline-flex h-10 items-center gap-2 rounded-full border bg-card px-4 text-[14px] font-medium text-foreground transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                            >
                              <X className="size-4" /> {t("contatti.rifiuta")}
                            </button>
                            <button
                              type="button"
                              data-testid="contatto-segnala"
                              onClick={() => setSegnalando(richiesta.id)}
                              className="inline-flex h-10 items-center gap-2 rounded-full border bg-card px-4 text-[14px] font-medium text-muted-foreground transition hover:border-red-300 hover:text-red-600"
                            >
                              <Flag className="size-4" /> {t("social.safety.report")}
                            </button>
                            {richiesta.persona.handle && (
                              <Link
                                href={`/u/${richiesta.persona.handle}`}
                                data-testid="contatto-blocca"
                                className="inline-flex h-10 items-center gap-2 rounded-full border bg-card px-4 text-[14px] font-medium text-muted-foreground transition hover:border-red-300 hover:text-red-600"
                              >
                                <Ban className="size-4" /> {t("social.safety.block")}
                              </Link>
                            )}
                          </>
                        )}

                      {richiesta.verso === "inviata" &&
                        azioneAmmessa(richiesta.stato, "ritira") && (
                          <button
                            type="button"
                            data-testid="contatto-ritira"
                            disabled={inCorso === richiesta.id}
                            onClick={() => void esegui(richiesta.id, "ritira")}
                            className="inline-flex h-10 items-center gap-2 rounded-full border bg-card px-4 text-[14px] font-medium text-foreground transition hover:border-primary/40 disabled:opacity-50"
                          >
                            <Undo2 className="size-4" /> {t("contatti.ritira")}
                          </button>
                        )}

                      {richiesta.stato === "accettata" && richiesta.persona.handle && (
                        <Link
                          href={`/messages?to=${richiesta.persona.handle}`}
                          data-testid="contatto-chat"
                          className="inline-flex h-10 items-center gap-2 rounded-full border bg-card px-4 text-[14px] font-medium text-foreground transition hover:border-primary/50 hover:text-marchio-testo"
                        >
                          <MessageSquare className="size-4" /> {t("contatti.apriChat")}
                        </Link>
                      )}

                      {richiesta.stato === "in_attesa" &&
                        richiesta.verso === "inviata" && (
                          <span className="inline-flex items-center gap-1.5 text-min text-muted-foreground">
                            <Clock className="size-4" /> {t("contatti.attesaRisposta")}
                          </span>
                        )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            </div>

            <p className="mt-6 flex items-start gap-2 rounded-2xl border bg-card p-4 text-min leading-snug text-muted-foreground">
              <Send className="mt-0.5 size-4 shrink-0 text-marchio-testo" />
              {t("contatti.pagina.nota")}
            </p>
          </>
        )}
      </main>

      <ReportDialog
        open={segnalando !== null}
        onClose={() => setSegnalando(null)}
        targetType="profile"
        targetId={segnalando ?? ""}
        invia={async (reason, details) => {
          const id = segnalando;
          if (!id) return false;
          const fatto = await segnalaRichiesta(id, reason, details);
          if (fatto) await carica();
          return fatto;
        }}
      />
    </div>
  );
}
