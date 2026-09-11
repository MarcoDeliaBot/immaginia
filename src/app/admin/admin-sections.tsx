"use client";

// ─────────────────────────────────────────────────────────────────────────────
// SEZIONI ANALITICHE DEL PANNELLO ADMIN — estratte da `src/app/admin/page.tsx`
// nel quarto split (24/7). Ogni sezione è un componente puro: riceve i dati già
// caricati e le azioni del pannello, non chiama nulla e non possiede stato.
// `AdminAnalyticsSections` in fondo fa da dispatcher: la pagina passa la sezione
// aperta e questo modulo decide che cosa disegnare.
// ─────────────────────────────────────────────────────────────────────────────
import { Fragment, useEffect } from "react";
import { ChevronDown } from "lucide-react";

import { DayBars, HBars } from "./admin-charts";
import { AdminProjectList } from "./admin-project-list";
import {
  USAGE_LABELS,
  fmtDate,
  formatName,
  type ActivityDetail,
  type AdminProject,
  type FeedbackDetail,
  type ProductDetail,
  type ProjectsDetail,
  type Section,
  type UsersDetail,
} from "./admin-types";

/** Le risposte di /api/admin/analytics, indicizzate per sezione. */
type AnalyticsDetail = Partial<Record<Section, unknown>>;

/** Stato vuoto condiviso: la sezione è aperta ma la risposta non è arrivata. */
import { AdminPianoCell } from "./admin-piano-cell";
import { usePiani } from "./use-piani";
import type { RuoloAssegnabile } from "@/lib/server/admin-auth";

const NoData = () => (
  <p className="text-[15px] text-adm-muted">Nessun dato.</p>
);

export const AdminUsersSection = ({
  detail,
  adminKey,
  canEditRoles,
  expandedUserId,
  setExpandedUserId,
  changeRole,
  setPreviewProject,
}: {
  detail: AnalyticsDetail;
  adminKey: string;
  canEditRoles: boolean;
  expandedUserId: string | null;
  setExpandedUserId: (update: (current: string | null) => string | null) => void;
  changeRole: (userId: string, role: RuoloAssegnabile) => unknown;
  setPreviewProject: (project: AdminProject) => void;
}) => {
  // ── VOCE 66 (3/8, ritrovata il 6/8) ──
  // La sezione che mostra la colonna si prende anche i dati: cosi' `page.tsx`
  // non cambia di una riga, ed e' esattamente al suo tetto (regola 18: il tetto
  // non si alza, si paga il posto). Il gancio sta PRIMA del `return` anticipato
  // perche' React vieta di chiamarlo in modo condizionato.
  const { piani, caricaPiani, assegnaPiano } = usePiani(adminKey);
  const d = detail.users as UsersDetail | undefined;
  const ids = (d?.list ?? []).map((u) => u.id).join(",");
  useEffect(() => {
    if (ids) void caricaPiani(ids.split(","));
  }, [ids, caricaPiani]);
  if (!d) return <NoData />;
  return (
    <>
      <div>
        <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Iscrizioni per giorno</h3>
        {d.perDay.length ? (
          <DayBars data={d.perDay} />
        ) : (
          <p className="text-[14px] text-adm-muted">
            Le date d&apos;iscrizione partono da oggi (colonna nuova): i grafici si riempiranno con le prossime registrazioni.
          </p>
        )}
      </div>
      <div>
        <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Tutti gli utenti ({d.list.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-[14px]" data-testid="users-table">
            <thead>
              <tr className="border-b text-left text-[13px] text-adm-muted">
                <th className="py-2 pr-4 font-medium">Nome</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">Ruolo</th>
                {/* voce 66 (3/8, ritrovata il 6/8): fino a oggi il piano di una
                    persona non si poteva vedere ne' cambiare da qui. */}
                <th className="py-2 pr-4 font-medium">Piano</th>
                <th className="py-2 pr-4 font-medium">Uso</th>
                <th className="py-2 pr-4 font-medium">Progetti</th>
                <th className="py-2 pr-4 font-medium">Iscritto il</th>
                {/* Ultimo accesso (29/7, richiesta di Marco). Accanto a
                    «Iscritto il» perche' le due colonne si leggono INSIEME: la
                    prima da sola dice quanti si sono registrati, le due
                    affiancate dicono quanti sono rimasti. */}
                <th className="py-2 font-medium">Ultimo accesso</th>
              </tr>
            </thead>
            <tbody>
              {d.list.map((u) => {
                const expanded = expandedUserId === u.id;
                return (
                  <Fragment key={u.id}>
                    <tr className="border-b">
                      <td className="py-2 pr-4 text-adm-fg">{u.name ?? "—"}</td>
                      <td className="py-2 pr-4 font-medium text-adm-fg">{u.email}</td>
                      <td className="py-2 pr-4">
                        {u.role === "superuser" ? (
                          <span
                            data-testid={`role-super-${u.id}`}
                            className="inline-flex items-center rounded-full bg-adm-allerta-soft px-2.5 py-0.5 text-[12px] font-semibold text-adm-allerta"
                          >
                            SUPER
                          </span>
                        ) : canEditRoles ? (
                          <select
                            data-testid={`role-select-${u.id}`}
                            value={u.role}
                            onChange={(e) =>
                              void changeRole(u.id, e.target.value as RuoloAssegnabile)
                            }
                            className="rounded-lg border px-2 py-1 text-[16px] outline-none focus:border-adm-accento-testo"
                          >
                            <option value="user">user</option>
                            <option value="admin">admin</option>
                            {/* VOCE 163: la scala si allunga, etichette in
                                italiano come le due che c'erano (il select del
                                pannello non è i18n). */}
                            <option value="moderatore">moderatore</option>
                            <option value="revisore">revisore</option>
                          </select>
                        ) : (
                          <span className="text-[13px] text-adm-muted">{u.role}</span>
                        )}
                      </td>
                      <td className="py-2 pr-4">
                        {canEditRoles ? (
                          <AdminPianoCell
                            userId={u.id}
                            corrente={piani[u.id] ?? null}
                            onAssegna={assegnaPiano}
                          />
                        ) : (
                          <span className="text-[13px] text-adm-muted">
                            {piani[u.id] ? piani[u.id].piano : "—"}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-[13px] text-adm-muted">
                        {u.usage ? (USAGE_LABELS[u.usage] ?? u.usage) : "—"}
                      </td>
                      <td className="py-2 pr-4 tabular-nums">
                        <button
                          type="button"
                          data-testid={`admin-user-project-toggle-${u.id}`}
                          aria-expanded={expanded}
                          aria-controls={`admin-user-projects-${u.id}`}
                          disabled={u.projects === 0}
                          onClick={() =>
                            setExpandedUserId((current) => current === u.id ? null : u.id)
                          }
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-2.5 font-semibold text-adm-accento-testo transition hover:bg-adm-accento-soft disabled:cursor-default disabled:border-transparent disabled:text-adm-muted"
                        >
                          {u.projects}
                          {u.projects > 0 && (
                            <ChevronDown
                              aria-hidden="true"
                              className={`size-3.5 transition ${expanded ? "rotate-180" : ""}`}
                            />
                          )}
                        </button>
                      </td>
                      <td className="py-2 pr-4 tabular-nums text-adm-muted">
                        {u.createdAt ? fmtDate(u.createdAt) : "—"}
                      </td>
                      {/* Tre stati, non due, e la differenza e' vera:
                          · una data  → e' tornato, ed ecco quando;
                          · «Mai»     → migrato, ma da quel momento non si e'
                                        piu' visto — e' un FATTO, non un vuoto;
                          · «—»       → il campo non c'e' proprio nella
                                        risposta, cioe' la migrazione v25 non e'
                                        stata ancora eseguita: qui non sappiamo,
                                        e scrivere «Mai» sarebbe un'accusa
                                        inventata a chi magari entra ogni ora. */}
                      <td
                        data-testid={`admin-user-last-seen-${u.id}`}
                        className="py-2 tabular-nums text-adm-muted"
                      >
                        {u.lastSeenAt === undefined
                          ? "—"
                          : u.lastSeenAt === null
                            ? "Mai"
                            : fmtDate(u.lastSeenAt)}
                      </td>
                    </tr>
                    {expanded && (
                      <tr
                        id={`admin-user-projects-${u.id}`}
                        data-testid={`admin-user-projects-${u.id}`}
                        className="border-b bg-adm-surface-2"
                      >
                        {/* Sette colonne dal 29/7 («Ultimo accesso»): con sei
                            la riga espansa dei progetti si fermava prima della
                            fine della tabella e la griglia si vedeva storta. */}
                        <td colSpan={8} className="p-4">
                          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                            <h4 className="font-semibold text-adm-fg">
                              Progetti di {u.name ?? u.email}
                            </h4>
                            <span className="text-[13px] text-adm-muted">
                              {u.projects} {u.projects === 1 ? "progetto" : "progetti"}
                            </span>
                          </div>
                          <AdminProjectList
                            projects={u.projectList ?? []}
                            testId={`admin-user-project-list-${u.id}`}
                            onPreview={setPreviewProject}
                            adminKey={adminKey}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export const AdminProjectsSection = ({
  detail,
  adminKey,
  expandedProjectOwnerId,
  setExpandedProjectOwnerId,
  setPreviewProject,
}: {
  detail: AnalyticsDetail;
  adminKey: string;
  expandedProjectOwnerId: string | null;
  setExpandedProjectOwnerId: (
    update: (current: string | null) => string | null,
  ) => void;
  setPreviewProject: (project: AdminProject) => void;
}) => {
  const d = detail.projects as ProjectsDetail | undefined;
  if (!d) return <NoData />;
  const owners = Array.from(
    (d.catalog ?? []).reduce((groups, project) => {
      const current = groups.get(project.userId) ?? {
        id: project.userId,
        name: project.ownerName,
        email: project.ownerEmail ?? project.userId,
        projects: [] as AdminProject[],
      };
      current.projects.push(project);
      groups.set(project.userId, current);
      return groups;
    }, new Map<string, {
      id: string;
      name: string | null | undefined;
      email: string;
      projects: AdminProject[];
    }>())
    .values(),
  ).sort((a, b) =>
    b.projects.length - a.projects.length ||
    (a.name ?? a.email).localeCompare(b.name ?? b.email, "it"),
  );
  return (
    <>
      <div>
        <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Progetti creati per giorno</h3>
        <DayBars data={d.perDay} />
      </div>
      <div>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[17px] font-semibold text-adm-fg">
            Progetti per utente
          </h3>
          <span className="text-[13px] text-adm-muted">
            {owners.length} {owners.length === 1 ? "utente" : "utenti"} con progetti
          </span>
        </div>
        {owners.length ? (
          <div className="space-y-2" data-testid="admin-project-owners">
            {owners.map((owner) => {
              const expanded = expandedProjectOwnerId === owner.id;
              return (
                <div key={owner.id} className="overflow-hidden rounded-xl border">
                  <button
                    type="button"
                    data-testid={`admin-project-owner-toggle-${owner.id}`}
                    aria-expanded={expanded}
                    aria-controls={`admin-project-owner-${owner.id}`}
                    onClick={() =>
                      setExpandedProjectOwnerId((current) =>
                        current === owner.id ? null : owner.id,
                      )
                    }
                    className="flex min-h-14 w-full items-center justify-between gap-4 bg-adm-surface-2 px-4 py-3 text-left transition hover:bg-adm-surface-2"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-adm-fg">
                        {owner.name ?? owner.email}
                      </span>
                      {owner.name && (
                        <span className="block truncate text-[13px] text-adm-muted">
                          {owner.email}
                        </span>
                      )}
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full bg-adm-accento-soft px-2.5 py-1 text-[13px] font-bold tabular-nums text-adm-accento-testo">
                        {owner.projects.length}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`size-4 text-adm-muted transition ${expanded ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  {expanded && (
                    <div
                      id={`admin-project-owner-${owner.id}`}
                      data-testid={`admin-project-owner-${owner.id}`}
                      className="border-t bg-adm-surface p-4"
                    >
                      <AdminProjectList
                        projects={owner.projects}
                        testId={`admin-project-owner-list-${owner.id}`}
                        onPreview={setPreviewProject}
                        adminKey={adminKey}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed bg-adm-surface-2 px-4 py-3 text-[14px] text-adm-muted">
            Non ci sono ancora progetti.
          </p>
        )}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Formati più usati</h3>
          <HBars items={d.formats.map((f) => ({ label: formatName(f.width, f.height), n: f.n }))} />
        </div>
        <div>
          <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Chi crea di più</h3>
          <HBars items={d.topUsers.map((u) => ({ label: u.who, n: u.n }))} />
        </div>
      </div>
      <div>
        <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Ultimi progetti</h3>
        <ul className="space-y-1.5">
          {d.latest.map((p, i) => (
            <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-lg border px-3 py-2 text-[14px]">
              <span className="tabular-nums text-[13px] text-adm-muted">{fmtDate(p.createdAt)}</span>
              <span className="font-medium text-adm-fg">{p.name}</span>
              <span className="text-adm-muted">{formatName(p.width, p.height)}</span>
              <span className="text-[13px] text-adm-muted">{p.who}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
};

export const AdminFeedbackSection = ({ detail }: { detail: AnalyticsDetail }) => {
  const d = detail.feedback as FeedbackDetail | undefined;
  if (!d) return <NoData />;
  return (
    <>
      <div>
        <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Feedback per giorno</h3>
        <DayBars data={d.perDay} />
      </div>
      {d.perPage.length > 0 && (
        <div>
          <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Da quale pagina scrivono</h3>
          <HBars items={d.perPage.map((p) => ({ label: p.page, n: p.n }))} />
        </div>
      )}
      <p className="text-[14px] text-adm-muted">
        I messaggi completi sono qui sotto, in &quot;Ultimi feedback&quot;.
      </p>
    </>
  );
};

export const AdminActivitySection = ({ detail }: { detail: AnalyticsDetail }) => {
  const d = detail.activity as ActivityDetail | undefined;
  if (!d) return <NoData />;
  return (
    <>
      <div>
        <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Azioni per giorno</h3>
        <DayBars data={d.perDay} />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Che cosa fanno</h3>
          {d.perAction.length ? (
            <HBars items={d.perAction.map((a) => ({ label: a.action, n: a.n }))} />
          ) : (
            <p className="text-[14px] text-adm-muted">Ancora nessuna azione registrata.</p>
          )}
        </div>
        <div>
          <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">Utenti più attivi</h3>
          {d.topUsers.length ? (
            <HBars items={d.topUsers.map((u) => ({ label: u.who, n: u.n }))} />
          ) : (
            <p className="text-[14px] text-adm-muted">—</p>
          )}
        </div>
      </div>
    </>
  );
};

export const AdminProductSection = ({ detail }: { detail: AnalyticsDetail }) => {
  const d = detail.product as ProductDetail | undefined;
  if (!d) return <NoData />;
  const m = d.metrics ?? {};
  const creators = Number(m.creators30d ?? 0);
  const activation = creators
    ? Math.round((Number(m.activated30d ?? 0) / creators) * 1000) / 10
    : 0;
  return (
    <>
      <div>
        <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">
          KPI prodotto
        </h3>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Attivi 1 giorno", Number(m.active1d ?? 0)],
            ["Attivi 7 giorni", Number(m.active7d ?? 0)],
            ["Attivi 30 giorni", Number(m.active30d ?? 0)],
            ["Sessioni 7 giorni", Number(m.sessions7d ?? 0)],
            ["Attivazione 30 giorni", `${activation}%`],
            ["Retention D1", `${Number(m.d1 ?? 0)}%`],
            ["Retention D7", `${Number(m.d7 ?? 0)}%`],
            ["Retention D30", `${Number(m.d30 ?? 0)}%`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border bg-adm-surface-2 p-4">
              <dt className="text-[13px] text-adm-muted">{label}</dt>
              <dd className="mt-1 text-[24px] font-bold tabular-nums text-adm-fg">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {Number(m.errors7d ?? 0) > 0 && (
          <p className="mt-3 text-[14px] font-medium text-adm-guasto">
            Errori client negli ultimi 7 giorni: {Number(m.errors7d)}
          </p>
        )}
      </div>
      <div>
        <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">
          Utenti attivi per giorno
        </h3>
        <DayBars data={d.daily} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">
            Eventi negli ultimi 30 giorni
          </h3>
          {d.events.length ? (
            <HBars items={d.events.map((event) => ({ label: event.name, n: event.n }))} />
          ) : (
            <p className="text-[14px] text-adm-muted">
              La raccolta è attiva: i dati si popoleranno con l&apos;uso.
            </p>
          )}
        </div>
        <div>
          <h3 className="mb-3 text-[17px] font-semibold text-adm-fg">
            Funnel per versione del ranking
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-[14px]">
              <caption className="sr-only">
                Impression, aperture e azioni per algoritmo
              </caption>
              <thead>
                <tr className="border-b text-left text-[13px] text-adm-muted">
                  <th scope="col" className="py-2 pr-3">Versione</th>
                  <th scope="col" className="py-2 pr-3">Impr.</th>
                  <th scope="col" className="py-2 pr-3">Apre</th>
                  <th scope="col" className="py-2">Azioni</th>
                </tr>
              </thead>
              <tbody>
                {d.ranking.map((row) => (
                  <tr key={row.version} className="border-b last:border-0">
                    <th scope="row" className="py-2 pr-3 font-medium">{row.version}</th>
                    <td className="py-2 pr-3 tabular-nums">{row.impressions}</td>
                    <td className="py-2 pr-3 tabular-nums">{row.opens}</td>
                    <td className="py-2 tabular-nums">
                      {row.likes + row.comments + row.remixes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {/* ── STORICO PER BRACCIO (1/8, voce 1) ──────────────────────────────
          Il funnel qui sopra e' un totale: dice chi ha vinto, non quando. Qui
          si vede il tasso di apertura settimana per settimana — e si vede il
          tasso e non le impression perche' i tre bracci non ricevono lo stesso
          traffico, quindi i conteggi grezzi non si confrontano fra loro. */}
      {d.storico && d.storico.length > 0 && (
        <div data-testid="ranking-storico" className="adm-pannello">
          <h3 className="text-[17px] font-semibold text-adm-fg">
            Storico per braccio — tasso di apertura, per settimana
          </h3>
          <p className="mt-1 text-[14px] text-adm-muted">
            Aperture su impression. Le settimane con meno di 50 impression sono
            mostrate in grigio: su numeri piccoli la percentuale balla, e una
            percentuale che balla letta come una tendenza fa prendere decisioni
            su niente.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[14px]">
              <caption className="sr-only">
                Tasso di apertura per versione del ranking, per settimana
              </caption>
              <thead>
                <tr className="border-b text-left text-[13px] text-adm-muted">
                  <th scope="col" className="py-2 pr-3">Settimana</th>
                  <th scope="col" className="py-2 pr-3">Versione</th>
                  <th scope="col" className="py-2 pr-3">Impr.</th>
                  <th scope="col" className="py-2">Apre</th>
                </tr>
              </thead>
              <tbody>
                {d.storico.map((r) => {
                  const scarso = r.impressions < 50;
                  return (
                    <tr
                      key={`${r.settimana}-${r.version}`}
                      className={`border-b last:border-0 ${scarso ? "text-adm-muted" : ""}`}
                    >
                      <th scope="row" className="py-2 pr-3 font-medium tabular-nums">
                        {r.settimana}
                      </th>
                      <td className="py-2 pr-3">{r.version}</td>
                      <td className="py-2 pr-3 tabular-nums">{r.impressions}</td>
                      <td className="py-2 tabular-nums">
                        {r.impressions
                          ? `${Math.round((r.opens / r.impressions) * 100)}%`
                          : "—"}
                        {scarso && <span className="ml-1 text-[12px]">(pochi dati)</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <div data-testid="ranking-replay" className="rounded-2xl border bg-adm-surface-2 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-[17px] font-semibold text-adm-fg">
              Replay ranking: Beauty vs MUSA V1 vs MUSA V2
            </h3>
            <p className="mt-1 text-[14px] text-adm-muted">
              {d.replay.sampleSize} design analizzati · sovrapposizione top 10
              Beauty/MUSA V1: {d.replay.overlapTop10}/10 · MUSA V1/V2:{" "}
              {d.replay.overlapV2Top10 ?? 0}/10 · segnali visuali calcolati sul{" "}
              {d.replay.canvasSignalsCoverage ?? 0}% del campione
            </p>
          </div>
          <div className="rounded-xl border bg-adm-surface px-3 py-2 text-[13px] text-adm-muted">
            Segnali esclusi/ridotti: {d.replay.suspiciousSignals.selfLikes} self-like,{" "}
            {d.replay.suspiciousSignals.freshAccountLikes} da account &lt;24h
          </div>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {[
            ["beauty-v1.0", d.replay.beautyTop],
            ["musa-v1.0", d.replay.musaTop],
            ["musa-v2.0", d.replay.musaV2Top ?? []],
          ].map(([label, rows]) => (
            <div key={label as string} className="adm-pannello">
              <h4 className="mb-2 text-[15px] font-semibold text-adm-fg">
                {label as string}
              </h4>
              <ol className="space-y-1.5">
                {(rows as ProductDetail["replay"]["beautyTop"]).slice(0, 5).map((row, index) => (
                  <li key={row.id} className="flex items-center gap-2 text-[14px]">
                    <span className="w-5 tabular-nums text-adm-muted">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{row.title}</span>
                    <span className="truncate text-[13px] text-adm-muted">{row.author}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

/**
 * Dispatcher: la pagina dice quale sezione è aperta, qui si sceglie il
 * componente. Tenerlo qui evita che `page.tsx` conosca la forma di ogni
 * risposta analitica.
 */
export const AdminAnalyticsSections = ({
  section,
  detail,
  adminKey,
  canEditRoles,
  expandedUserId,
  setExpandedUserId,
  expandedProjectOwnerId,
  setExpandedProjectOwnerId,
  changeRole,
  setPreviewProject,
}: {
  section: Section;
  detail: AnalyticsDetail;
  adminKey: string;
  canEditRoles: boolean;
  expandedUserId: string | null;
  setExpandedUserId: (update: (current: string | null) => string | null) => void;
  expandedProjectOwnerId: string | null;
  setExpandedProjectOwnerId: (
    update: (current: string | null) => string | null,
  ) => void;
  changeRole: (userId: string, role: RuoloAssegnabile) => unknown;
  setPreviewProject: (project: AdminProject) => void;
}) => {
  if (section === "users") {
    return (
      <AdminUsersSection
        detail={detail}
        adminKey={adminKey}
        canEditRoles={canEditRoles}
        expandedUserId={expandedUserId}
        setExpandedUserId={setExpandedUserId}
        changeRole={changeRole}
        setPreviewProject={setPreviewProject}
      />
    );
  }
  if (section === "projects") {
    return (
      <AdminProjectsSection
        detail={detail}
        adminKey={adminKey}
        expandedProjectOwnerId={expandedProjectOwnerId}
        setExpandedProjectOwnerId={setExpandedProjectOwnerId}
        setPreviewProject={setPreviewProject}
      />
    );
  }
  if (section === "feedback") return <AdminFeedbackSection detail={detail} />;
  if (section === "activity") return <AdminActivitySection detail={detail} />;
  return <AdminProductSection detail={detail} />;
};
