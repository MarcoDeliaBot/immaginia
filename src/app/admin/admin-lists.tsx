"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LE TRE SEZIONI-ELENCO DEL PANNELLO ADMIN — estratte da `page.tsx` (30/7).
//
// ── PERCHÉ SONO USCITE ──
// La roadmap chiede da giorni una **barra laterale** che mostri un'area per
// volta, e la prima riga di quella voce è una misura: «`admin/page.tsx` è a
// 1055 righe contro un tetto di 1056. Non c'è spazio per aggiungere una barra
// laterale: va **estratta** roba prima». Queste tre — commenti segnalati,
// feedback, attività — sono le candidate naturali: rendono un elenco e basta,
// non hanno stato proprio, e ricevono tutto quello che serve come proprietà.
//
// Il tetto scende insieme all'estrazione, come si è sempre fatto qui: un tetto
// che non si abbassa mai diventa un permesso.
//
// ── COSA NON È CAMBIATO ──
// Nemmeno una riga di JSX: sono le stesse identiche sezioni, spostate. Le prove
// del pannello si agganciano ai `data-testid`, che restano quelli — quindi se
// qualcosa si fosse rotto nello spostamento, lo dicono loro.
//
// ── E COSA È CAMBIATO IL 2/8 ──
// Le tre sezioni sono diventate blocchi richiudibili (`AdminBlocco`), e le tre
// `<h2>` col conteggio accanto sono sparite: quel conteggio è ora il `conteggio`
// del blocco, cioè sta nel titolo che si vede anche da chiuso. Non è una
// semplificazione, è la condizione che rende lecito richiuderle — dietro queste
// tre non c'è uno strumento che aspetta di essere cercato, c'è del lavoro
// arrivato. Segnalazioni e feedback non letti hanno il tono «attesa» (ambra),
// perché lì dentro c'è qualcuno che aspetta una risposta; l'attività no, è un
// registro che si consulta.
// ─────────────────────────────────────────────────────────────────────────────
import { Check, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";

import {
  CONDIZIONI_SEGNALAZIONE,
  condizioneDi,
  eCondizione,
} from "@/features/premi/segnalazioni";

import { AdminBlocco } from "./admin-blocco";
import { fmtDate, type ActivityRow, type FeedbackRow, type ReportRow } from "./admin-types";

export const AdminReportsSection = ({
  reports,
  resolveReport,
}: {
  reports: ReportRow[];
  resolveReport: (id: string, azione: "delete" | "dismiss") => void;
}) => (
  <>
        <AdminBlocco
          testId="admin-reports"
          titolo="Commenti segnalati"
          sottotitolo="Chi ha segnalato cosa, e la decisione: rimuovere o archiviare."
          conteggio={reports.length}
          tono="attesa"
        >
          {reports.length === 0 ? (
            <p data-testid="admin-no-reports" className="adm-stato-vuoto">
              Nessun commento segnalato. Quando qualcuno segnala un commento
              nella galleria, lo trovi qui per decidere se rimuoverlo.
            </p>
          ) : (
            <ul data-testid="admin-reports-list" className="space-y-2">
              {reports.map((r) => (
                <li
                  key={r.id}
                  data-testid="admin-report-item"
                  className="rounded-xl border border-adm-allerta-bordo bg-adm-allerta-soft p-4"
                >
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px] text-adm-muted">
                    <span className="inline-flex items-center gap-1 font-semibold text-adm-allerta">
                      <ShieldAlert className="size-3.5" />
                      {r.reportCount} {r.reportCount === 1 ? "segnalazione" : "segnalazioni"}
                    </span>
                    <span className="tabular-nums">{fmtDate(r.createdAt)}</span>
                    {r.authorHandle ? (
                      <a href={`/u/${r.authorHandle}`} target="_blank" rel="noreferrer" className="font-medium text-adm-muted hover:text-adm-accento-testo">
                        {r.authorName ?? `@${r.authorHandle}`}
                      </a>
                    ) : (
                      <span>utente {r.userId.slice(0, 8)}…</span>
                    )}
                    <a href={`/d/${r.designId}`} target="_blank" rel="noreferrer" className="hover:text-adm-accento-testo">
                      su &laquo;{r.designTitle ?? "design"}&raquo;
                    </a>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[15px] text-adm-fg">
                    {r.text}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="report-delete"
                      onClick={() => resolveReport(r.id, "delete")}
                      className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-adm-guasto-pieno px-3.5 text-[14px] font-medium text-adm-su-accento transition hover:bg-adm-guasto-pieno"
                    >
                      <Trash2 className="size-4" /> Rimuovi commento
                    </button>
                    <button
                      type="button"
                      data-testid="report-dismiss"
                      onClick={() => resolveReport(r.id, "dismiss")}
                      className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-bordo"
                    >
                      <Check className="size-4" /> Ignora (falso allarme)
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </AdminBlocco>
  </>
);

export const AdminFeedbackList = ({
  rows,
  toggleFeedbackRead,
  toggleFeedbackAccetta,
  decidiFeedback,
}: {
  rows: FeedbackRow[];
  toggleFeedbackRead: (id: string, letto: boolean) => void | Promise<void>;
  toggleFeedbackAccetta: (id: string, accettata: boolean) => void | Promise<void>;
  decidiFeedback: (id: string, condizione: string) => void | Promise<void>;
}) => (
  <>


        {/* feedback */}
        <AdminBlocco
          testId="admin-feedback"
          titolo="Ultimi feedback"
          sottotitolo="Chi ha scritto dal sito. Accettare vale dei mesi di Pro, leggere no."
          conteggio={rows.filter((r) => !r.readAt).length}
          suffisso="da leggere"
          tono="attesa"
          testIdConteggio="feedback-unread-badge"
        >
          {rows.length === 0 ? (
            <p data-testid="admin-no-feedback" className="adm-stato-vuoto">
              Ancora nessun feedback. Quando qualcuno scrive dal sito
              (File → Invia un suggerimento), lo trovi qui.
            </p>
          ) : (
            <ul data-testid="admin-feedback-list" className="space-y-2">
              {rows.map((r) => (
                <li
                  key={r.id}
                  data-testid="feedback-item"
                  data-read={r.readAt ? "true" : "false"}
                  data-accettato={r.accettato ? "1" : "0"}
                  data-esito={r.esito ?? "in-attesa"}
                  className={
                    r.readAt
                      ? "adm-pannello opacity-70"
                      : "rounded-xl border border-adm-accento-testo bg-adm-accento-soft p-4"
                  }
                >
                  {/* Le informazioni e i due pulsanti stanno su RIGHE diverse
                      (2/8). Prima erano nello stesso `flex-wrap` con `ml-auto`:
                      su un telefono i metadati vanno a capo e «Accetta» finiva
                      spinto in fondo a una riga a caso, lontano dal feedback a
                      cui appartiene. Un comando si mette dove si capisce su
                      cosa agisce. */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-adm-muted">
                    {!r.readAt && (
                      <span className="inline-flex items-center rounded-full bg-adm-accento-soft px-2 py-0.5 text-[13px] font-bold uppercase tracking-wide text-adm-accento-testo">
                        Nuovo
                      </span>
                    )}
                    <span className="tabular-nums">{fmtDate(r.createdAt)}</span>
                    {r.email && <span className="font-medium text-adm-muted">{r.email}</span>}
                    {r.userId && <span>utente {r.userId.slice(0, 8)}…</span>}
                    {r.page && <span>da {r.page}</span>}
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[15px] text-adm-fg">
                    {r.message}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {/* ── ACCETTA (30/7) ──
                        Non e' «letto»: leggere e' archiviare, accettare e' un
                        giudizio che vale dei soldi — 2 accettate valgono 3 mesi
                        di Pro, 5 ne valgono 12. Due pulsanti diversi, apposta. */}
                    <button
                      type="button"
                      data-testid="feedback-toggle-accetta"
                      onClick={() => void toggleFeedbackAccetta(r.id, !r.accettato)}
                      className={
                        r.accettato
                          ? "inline-flex h-11 items-center gap-1.5 rounded-lg border border-adm-ok-bordo bg-adm-ok-soft px-3.5 text-[14px] font-semibold text-adm-ok transition"
                          : "inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-ok-bordo"
                      }
                      title="Vale per la scala dei beta tester: 2 accettate = 3 mesi, 5 = 12 mesi"
                    >
                      <Check className="size-4" />
                      {r.accettato ? "Accettata" : "Accetta"}
                    </button>
                    {/* ── NON ACCOLGO, E DICO PERCHE' (9/8) ──
                        I Termini (sez. 23) promettono: «se non accogliamo una
                        segnalazione ti diciamo quale delle tre condizioni
                        manca». Con il solo pulsante qui accanto la promessa era
                        impossibile da mantenere — il suo «off» rimette la riga
                        nello stesso stato di quelle **non ancora guardate**,
                        quindi non esisteva nemmeno il concetto di rifiuto.
                        ⚠️ La condizione si sceglie PRIMA di rifiutare: la rotta
                        respinge un rifiuto in bianco con un 400, e qui il
                        pulsante resta spento finche' non c'e' una scelta. Le
                        tre voci arrivano da `features/premi/segnalazioni.ts`,
                        la stessa fonte che leggono /beta e /premi. */}
                    <select
                      data-testid="feedback-condizione"
                      defaultValue=""
                      id={`cond-${r.id}`}
                      aria-label="Quale condizione manca"
                      className="h-11 rounded-lg border bg-adm-surface px-2.5 text-[14px] text-adm-fg"
                    >
                      <option value="">Quale condizione manca…</option>
                      {CONDIZIONI_SEGNALAZIONE.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.titolo}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      data-testid="feedback-non-accolgo"
                      onClick={() => {
                        const sel = document.getElementById(
                          `cond-${r.id}`,
                        ) as HTMLSelectElement | null;
                        if (sel?.value) void decidiFeedback(r.id, sel.value);
                      }}
                      className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-danger-bordo"
                      title="Registra il rifiuto con il motivo, e lo fa vedere a chi ha scritto"
                    >
                      Non accolgo
                    </button>
                    {r.esito === "non-accolta" && (
                      <span
                        data-testid="feedback-esito"
                        className="text-[13.5px] text-adm-muted"
                      >
                        Non accolta
                        {r.condizioneMancante && eCondizione(r.condizioneMancante)
                          ? ` — ${condizioneDi(r.condizioneMancante).titolo}`
                          : ""}
                      </span>
                    )}
                    <button
                      type="button"
                      data-testid="feedback-toggle-read"
                      onClick={() => void toggleFeedbackRead(r.id, !r.readAt)}
                      className="inline-flex h-11 items-center gap-1.5 rounded-lg border bg-adm-surface px-3.5 text-[14px] font-medium text-adm-muted transition hover:border-adm-accento-testo"
                    >
                      {r.readAt ? (
                        <>
                          <RotateCcw className="size-4" /> Da leggere
                        </>
                      ) : (
                        <>
                          <Check className="size-4" /> Segna come letto
                        </>
                      )}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </AdminBlocco>
  </>
);

export const AdminActivityList = ({ acts }: { acts: ActivityRow[] }) => (
  <>


        {/* attività globale */}
        <AdminBlocco
          testId="admin-activity"
          titolo="Attività recente (tutti gli utenti)"
          // «ultime 200» sta scritto perche' il conteggio si ferma li': la
          // rotta `/api/admin/activity` ha `.limit(200)`. Senza dirlo, il
          // pallino segnerebbe 200 mentre la card «Azioni loggate» segna 3.100,
          // e uno dei due numeri sarebbe una bugia. Cosi' sono due misure
          // diverse di due cose diverse, e si capisce quale e' quale.
          sottotitolo="Le ultime 200 azioni registrate: si consulta quando qualcosa non torna."
          conteggio={acts.length}
        >
          {acts.length === 0 ? (
            <p className="adm-stato-vuoto">
              Nessuna azione registrata per ora.
            </p>
          ) : (
            <ul data-testid="admin-activity-list" className="space-y-1.5">
              {acts.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-lg border bg-adm-surface px-3 py-2 text-[14px]"
                >
                  <span className="tabular-nums text-[13px] text-adm-muted">
                    {fmtDate(a.createdAt)}
                  </span>
                  <span className="font-medium text-adm-fg">{a.action}</span>
                  {a.meta && <span className="text-adm-muted">{a.meta}</span>}
                  <span className="text-[13px] text-adm-muted">
                    utente {a.userId.slice(0, 8)}…
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminBlocco>
  </>
);
