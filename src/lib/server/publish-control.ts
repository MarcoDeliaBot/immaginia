import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import { sql } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { readSettings, writeSettings } from "@/lib/server/app-settings";
import { onlineReceipt, type OnlineReceipt } from "@/lib/server/deploy-receipt";
import { rowsOf } from "@/lib/server/sql-rows";

const KEYS = {
  schedule: "publish.schedule.v1",
  ready: "publish.ready_commit.v1",
  command: "publish.command.v1",
  agent: "publish.agent.v1",
  result: "publish.result.v1",
  tokenHash: "publish.agent_token_hash.v1",
  progress: "publish.progress.v1",
  logRequest: "publish.log.request.v1",
} as const;

export const PUBLISH_SETTING_KEYS = Object.values(KEYS);
export const PUBLISH_SHA = /^[0-9a-f]{40}$/;
export const PUBLISH_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const AGENT_FRESH_MS = 15 * 60 * 1000;

export type PublishKind = "preview" | "publish";

export interface PublishSchedule {
  enabled: boolean;
  time: string;
  timezone: "Europe/Rome";
}

export interface PublishAgentState {
  head: string;
  branch: string;
  clean: boolean;
  ahead: number;
  observedAt: string;
  vercelReady: boolean;
}

export interface PublishCommand {
  id: string;
  kind: PublishKind;
  commit: string;
  requestedAt: string;
  status: "pending" | "done";
}

export interface PublishResult {
  kind: PublishKind;
  commit: string;
  ok: boolean;
  message: string;
  completedAt: string;
  commandId?: string;
  url?: string;
  /** Voce 182: la corsa che ha prodotto questo esito, per aprire log e scheda. */
  runId?: string;
}

/** Il passo corrente di una corsa in volo, portato dal Linux ogni ~20 secondi. */
export interface PublishProgress {
  runId?: string;
  kind: PublishKind;
  passo: string;
  passoInizioAt: string | null;
  startedAt: string | null;
  commandId?: string;
  suite?: { nome: string; indice: number; totale: number };
  aggiornatoIl: string;
}

const DEFAULT_SCHEDULE: PublishSchedule = {
  enabled: false,
  time: "23:00",
  timezone: "Europe/Rome",
};

const jsonObject = (raw: string | undefined): Record<string, unknown> | null => {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

export const parsePublishSchedule = (raw?: string): PublishSchedule => {
  const value = jsonObject(raw);
  return {
    enabled: value?.enabled === true,
    time:
      typeof value?.time === "string" && PUBLISH_TIME.test(value.time)
        ? value.time
        : DEFAULT_SCHEDULE.time,
    timezone: "Europe/Rome",
  };
};

export const parsePublishAgent = (raw?: string): PublishAgentState | null => {
  const value = jsonObject(raw);
  if (
    !value ||
    typeof value.head !== "string" ||
    !PUBLISH_SHA.test(value.head) ||
    typeof value.branch !== "string" ||
    typeof value.clean !== "boolean" ||
    typeof value.ahead !== "number" ||
    !Number.isInteger(value.ahead) ||
    value.ahead < 0 ||
    typeof value.observedAt !== "string" ||
    !Number.isFinite(Date.parse(value.observedAt)) ||
    typeof value.vercelReady !== "boolean"
  ) {
    return null;
  }
  return {
    head: value.head,
    branch: value.branch.slice(0, 80),
    clean: value.clean,
    ahead: value.ahead,
    observedAt: value.observedAt,
    vercelReady: value.vercelReady,
  };
};

export const parsePublishCommand = (raw?: string): PublishCommand | null => {
  const value = jsonObject(raw);
  if (
    !value ||
    typeof value.id !== "string" ||
    (value.kind !== "preview" && value.kind !== "publish") ||
    typeof value.commit !== "string" ||
    !PUBLISH_SHA.test(value.commit) ||
    typeof value.requestedAt !== "string" ||
    (value.status !== "pending" && value.status !== "done")
  ) {
    return null;
  }
  return value as unknown as PublishCommand;
};

export const parsePublishResult = (raw?: string): PublishResult | null => {
  const value = jsonObject(raw);
  if (
    !value ||
    (value.kind !== "preview" && value.kind !== "publish") ||
    typeof value.commit !== "string" ||
    !PUBLISH_SHA.test(value.commit) ||
    typeof value.ok !== "boolean" ||
    typeof value.message !== "string" ||
    typeof value.completedAt !== "string"
  ) {
    return null;
  }
  return {
    kind: value.kind,
    commit: value.commit,
    ok: value.ok,
    message: value.message.slice(0, 1_000),
    completedAt: value.completedAt,
    ...(typeof value.commandId === "string"
      ? { commandId: value.commandId }
      : {}),
    ...(typeof value.url === "string" ? { url: value.url } : {}),
    ...(typeof value.runId === "string" && value.runId.length <= 120
      ? { runId: value.runId }
      : {}),
  };
};

const PASSI_NOTI = new Set([
  "controlli",
  "staging",
  "backup",
  "push",
  "anteprima",
  "finito",
]);

export const parsePublishProgress = (raw?: string): PublishProgress | null => {
  const value = jsonObject(raw);
  if (
    !value ||
    (value.kind !== "preview" && value.kind !== "publish") ||
    typeof value.passo !== "string" ||
    !PASSI_NOTI.has(value.passo)
  ) {
    return null;
  }
  const suite =
    value.suite &&
    typeof value.suite === "object" &&
    typeof (value.suite as Record<string, unknown>).nome === "string" &&
    typeof (value.suite as Record<string, unknown>).indice === "number" &&
    typeof (value.suite as Record<string, unknown>).totale === "number"
      ? {
          nome: String((value.suite as Record<string, unknown>).nome).slice(0, 100),
          indice: Math.max(0, Math.min(2_000, Math.trunc((value.suite as Record<string, unknown>).indice as number))),
          totale: Math.max(0, Math.min(2_000, Math.trunc((value.suite as Record<string, unknown>).totale as number))),
        }
      : undefined;
  const iso = (x: unknown): string | null =>
    typeof x === "string" && Number.isFinite(Date.parse(x)) ? x : null;
  return {
    ...(typeof value.runId === "string" && value.runId.length <= 120
      ? { runId: value.runId }
      : {}),
    kind: value.kind,
    passo: value.passo,
    passoInizioAt: iso(value.passoInizioAt),
    startedAt: iso(value.startedAt),
    ...(typeof value.commandId === "string" && value.commandId.length <= 80
      ? { commandId: value.commandId }
      : {}),
    ...(suite ? { suite } : {}),
    aggiornatoIl:
      typeof value.aggiornatoIl === "string" && Number.isFinite(Date.parse(value.aggiornatoIl))
        ? value.aggiornatoIl
        : new Date().toISOString(),
  };
};

export const publishAgentIsFresh = (
  agent: PublishAgentState | null,
  now = new Date(),
): boolean =>
  Boolean(
    agent &&
      now.getTime() - Date.parse(agent.observedAt) >= 0 &&
      now.getTime() - Date.parse(agent.observedAt) <= AGENT_FRESH_MS,
  );

export const publishReadyReason = (
  readyCommit: string,
  agent: PublishAgentState | null,
  now = new Date(),
): string | null => {
  if (!PUBLISH_SHA.test(readyCommit)) return "Nessun commit segnato PRONTO.";
  if (!publishAgentIsFresh(agent, now)) return "Linux non risponde da più di 15 minuti.";
  if (agent?.branch !== "main") return "Linux non è sul branch main.";
  if (!agent.clean) return "Il checkout Linux contiene modifiche non registrate.";
  if (agent.head !== readyCommit) return "Il commit Linux è cambiato: PRONTO è scaduto.";
  if (agent.ahead < 1) return "Non ci sono commit locali da pubblicare.";
  return null;
};

/**
 * «Versione in preparazione» (voce 137): esiste soltanto quando lo sappiamo
 * per certo, cioè quando la ricevuta online c'è E il Linux risponde dal ramo
 * main. Confronta il main Linux con il commit DISTRIBUITO — non con quello
 * segnalato PRONTO — perché la domanda è «c'è qualcosa che non è ancora
 * online», a prescindere dal via libera. Negli altri casi torna `null`:
 * «non lo so» non si può colorare né di sì né di no.
 */
export const publishPreparation = (
  online: OnlineReceipt | null,
  agent: PublishAgentState | null,
  now = new Date(),
): boolean | null => {
  if (!online) return null;
  if (!publishAgentIsFresh(agent, now)) return null;
  if (agent?.branch !== "main") return null;
  return agent.head !== online.commit;
};

const readValues = async (): Promise<Record<string, string>> => {
  const read = await readSettings(PUBLISH_SETTING_KEYS);
  if (read.stato !== "ok") throw new Error("Impostazioni di pubblicazione non disponibili");
  return read.values;
};

export const loadPublishOverview = async (now = new Date()) => {
  const values = await readValues();
  const schedule = parsePublishSchedule(values[KEYS.schedule]);
  const agent = parsePublishAgent(values[KEYS.agent]);
  const readyCommit = values[KEYS.ready] ?? "";
  const readyReason = publishReadyReason(readyCommit, agent, now);
  const command = parsePublishCommand(values[KEYS.command]);
  // La ricevuta online non passa dal database: la porta la build stessa
  // (voce 137). Se non c'è, i campi restano null e il pannello lo dice —
  // senza mai sostituirvi il commit del checkout Linux.
  const online = onlineReceipt();
  return {
    schedule,
    agent,
    agentOnline: publishAgentIsFresh(agent, now),
    paired: /^[0-9a-f]{64}$/.test(values[KEYS.tokenHash] ?? ""),
    ready: {
      commit: PUBLISH_SHA.test(readyCommit) ? readyCommit : "",
      active: readyReason === null,
      reason: readyReason,
    },
    command: command?.status === "pending" ? command : null,
    result: parsePublishResult(values[KEYS.result]),
    progresso: parsePublishProgress(values[KEYS.progress]),
    logRichiesto: parsePublishLogRequest(values[KEYS.logRequest]),
    online,
    inPreparazione: publishPreparation(online, agent, now),
  };
};

export const savePublishSchedule = async (
  schedule: PublishSchedule,
  updatedBy: string | null,
): Promise<boolean> =>
  writeSettings({ [KEYS.schedule]: JSON.stringify(schedule) }, updatedBy);

export const savePublishReady = async (
  ready: boolean,
  updatedBy: string | null,
): Promise<{ ok: boolean; error?: string; commit?: string }> => {
  if (!ready) {
    return (await writeSettings({ [KEYS.ready]: "" }, updatedBy))
      ? { ok: true, commit: "" }
      : { ok: false, error: "Il salvataggio non è riuscito." };
  }
  const overview = await loadPublishOverview();
  const agent = overview.agent;
  const invalid = publishReadyReason(agent?.head ?? "", agent);
  if (invalid) return { ok: false, error: invalid };
  const ok = await writeSettings({ [KEYS.ready]: agent!.head }, updatedBy);
  return ok
    ? { ok: true, commit: agent!.head }
    : { ok: false, error: "Il salvataggio non è riuscito." };
};

export const queuePublishCommand = async (
  kind: PublishKind,
  updatedBy: string | null,
): Promise<{ ok: boolean; error?: string; command?: PublishCommand }> => {
  const overview = await loadPublishOverview();
  const agent = overview.agent;
  if (!publishAgentIsFresh(agent)) return { ok: false, error: "Linux non è collegato." };
  if (agent?.branch !== "main" || !agent.clean) {
    return { ok: false, error: "Il checkout Linux non è pulito sul branch main." };
  }
  if (kind === "preview" && !agent.vercelReady) {
    return { ok: false, error: "Vercel non è ancora collegato sul Linux." };
  }
  if (kind === "publish" && !overview.ready.active) {
    return { ok: false, error: overview.ready.reason ?? "Il commit non è PRONTO." };
  }
  if (overview.command) return { ok: false, error: "C'è già un comando in attesa." };
  const command: PublishCommand = {
    id: randomUUID(),
    kind,
    commit: agent.head,
    requestedAt: new Date().toISOString(),
    status: "pending",
  };
  // Voce 182: il avanzamento della corsa PRECEDENTE non deve sopravvivere al
  // suo risultato: il pannello mostrerebbe i passi di ieri sopra il comando
  // di oggi, finché il Linux non porta il primo aggiornamento vero.
  const ok = await writeSettings(
    {
      [KEYS.command]: JSON.stringify(command),
      [KEYS.progress]: "",
    },
    updatedBy,
  );
  return ok
    ? { ok: true, command }
    : { ok: false, error: "Il comando non è stato salvato." };
};

const tokenDigest = (token: string): string =>
  createHash("sha256").update(token, "utf8").digest("hex");

export const createPublishAgentToken = async (
  updatedBy: string | null,
): Promise<string | null> => {
  const token = randomBytes(32).toString("base64url");
  const ok = await writeSettings({ [KEYS.tokenHash]: tokenDigest(token) }, updatedBy);
  return ok ? token : null;
};

export const revokePublishAgentToken = async (updatedBy: string | null): Promise<boolean> =>
  writeSettings({ [KEYS.tokenHash]: "" }, updatedBy);

export const verifyPublishAgentToken = async (token: string): Promise<boolean> => {
  if (token.length < 32 || token.length > 200) return false;
  const values = await readValues();
  const expected = values[KEYS.tokenHash] ?? "";
  const actual = tokenDigest(token);
  if (!/^[0-9a-f]{64}$/.test(expected)) return false;
  return timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expected, "hex"));
};

export const savePublishAgent = async (agent: PublishAgentState): Promise<boolean> =>
  writeSettings({ [KEYS.agent]: JSON.stringify(agent) }, null);

export const loadPublishAgentControl = async () => {
  const overview = await loadPublishOverview();
  return {
    schedule: overview.schedule,
    ready: overview.ready,
    command: overview.command,
    // Voce 182: la richiesta del log viaggia con la risposta del heartbeat,
    // così il Linux la serve al ciclo successivo senza un secondo giro.
    logRequest: overview.logRichiesto,
  };
};

export const completePublishCommand = async (result: PublishResult): Promise<boolean> => {
  const values = await readValues();
  const command = parsePublishCommand(values[KEYS.command]);
  const changes: Record<string, string> = { [KEYS.result]: JSON.stringify(result) };
  if (command?.status === "pending" && command.id === result.commandId) {
    changes[KEYS.command] = JSON.stringify({ ...command, status: "done" });
  }
  if (result.kind === "publish" && result.ok && values[KEYS.ready] === result.commit) {
    changes[KEYS.ready] = "";
  }
  return writeSettings(changes, null);
};

// ── LO STORICO DELLE CORSE (voce 182, 18/8 — richiesta di Marco) ─────────────
//
// «Le prove sono fallite» e «la macchina non era in condizione di provare»
// sono due problemi diversi con due rimedi diversi: il 18/8 il pannello
// mostrava la stessa frase per entrambi. Qui ogni corsa deposita la sua
// scheda — passi, suite, prove fallite col messaggio esatto, stato della
// macchina all'inizio e alla fine — e il log intero resta sul Linux, pronto
// a essere portato quassù soltanto quando il pannello lo chiede.
//
// ⚠️ I TETTI SI FANNO RISPETTARE QUI, NON SI CHIEDE AL MITTENTE. Chi scrive
// da fuori è l'agente sul Linux: anche fosse compromesso o semplicemente
// vecchio, da questa porta non passa più di quanto è deciso qui sotto.

export interface PublishLogRequest {
  runId: string;
  richiestoIl: string;
}

export const PUBLISH_RUN_ID = /^[\w:+.-]{1,120}$/;
const MAX_RUNS_LETTI = 20;
const MAX_LOG_TESTO = 400_000;

export const parsePublishLogRequest = (raw?: string): PublishLogRequest | null => {
  const value = jsonObject(raw);
  if (
    !value ||
    typeof value.runId !== "string" ||
    !PUBLISH_RUN_ID.test(value.runId)
  ) {
    return null;
  }
  return {
    runId: value.runId,
    richiestoIl:
      typeof value.richiestoIl === "string" && Number.isFinite(Date.parse(value.richiestoIl))
        ? value.richiestoIl
        : new Date().toISOString(),
  };
};

export interface PublishRunInput {
  runId: string;
  kind: PublishKind;
  mode?: unknown;
  avviatoDa?: unknown;
  commandId?: unknown;
  commit?: unknown;
  ok: boolean;
  stato?: unknown;
  classifica?: unknown;
  inizio?: unknown;
  fine?: unknown;
  durataMs?: unknown;
  logLocale?: unknown;
  logByte?: unknown;
  passi?: unknown;
  suite?: unknown;
  proveFallite?: unknown;
  motivi?: unknown;
  macchina?: unknown;
}

export interface PublishRun extends PublishRunInput {
  mode: string;
  avviatoDa: string;
  commandId: string | null;
  commit: string;
  stato: number | null;
  classifica: string;
  inizio: string | null;
  fine: string | null;
  durataMs: number | null;
  logLocale: string;
  logByte: number;
  passi: unknown[];
  suite: unknown[];
  proveFallite: unknown[];
  motivi: string[];
  macchina: unknown;
}

const testoCorto = (value: unknown, massimo: number): string =>
  typeof value === "string" ? value.slice(0, massimo) : "";

const numeroONull = (value: unknown): number | null => {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/.test(value)
        ? Number(value)
        : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 2_147_483_647 ? Math.trunc(n) : null;
};

const isoONull = (value: unknown): string | null =>
  typeof value === "string" && value && Number.isFinite(Date.parse(value)) ? value : null;

const lista = (value: unknown, massimo: number): unknown[] =>
  Array.isArray(value) ? value.slice(0, massimo) : [];

/** Il report in ingresso, ripulito e tagliato: la forma che poi si deposita. */
export const capPublishRun = (run: PublishRunInput): PublishRun | null => {
  if (!PUBLISH_RUN_ID.test(String(run.runId ?? ""))) return null;
  const classifica = String(run.classifica ?? "ignoto");
  const provaCorta = (prova: unknown): unknown => {
    if (!prova || typeof prova !== "object") return null;
    const p = prova as Record<string, unknown>;
    return {
      suite: testoCorto(p.suite, 100),
      file: testoCorto(p.file, 200) || null,
      nome: testoCorto(p.nome, 300),
      messaggio: testoCorto(p.messaggio, 500),
    };
  };
  return {
    ...run,
    runId: String(run.runId),
    kind: run.kind === "preview" ? "preview" : "publish",
    mode: testoCorto(run.mode, 40),
    avviatoDa: testoCorto(run.avviatoDa, 40) || "sconosciuto",
    commandId: typeof run.commandId === "string" && run.commandId.length <= 80 ? run.commandId : null,
    commit: typeof run.commit === "string" && PUBLISH_SHA.test(run.commit) ? run.commit : "",
    stato: numeroONull(run.stato),
    classifica: ["ok", "prove-rosse", "macchina", "ignoto"].includes(classifica)
      ? classifica
      : "ignoto",
    inizio: isoONull(run.inizio),
    fine: isoONull(run.fine),
    durataMs: numeroONull(run.durataMs),
    logLocale: testoCorto(run.logLocale, 300),
    logByte: numeroONull(run.logByte) ?? 0,
    passi: lista(run.passi, 12),
    suite: lista(run.suite, 60),
    proveFallite: lista(run.proveFallite, 40).map(provaCorta).filter(Boolean),
    motivi: lista(run.motivi, 10).map((m) => testoCorto(m, 300)).filter(Boolean),
    macchina:
      run.macchina && typeof run.macchina === "object" && !Array.isArray(run.macchina)
        ? run.macchina
        : null,
  };
};

export const savePublishRun = async (run: PublishRunInput): Promise<boolean> => {
  const buono = capPublishRun(run);
  if (!buono) return false;
  const tappa = (x: string | null) => sql`CAST(NULLIF(${x ?? ""}, '') AS timestamptz)`;
  try {
    await db.execute(sql`
      INSERT INTO "publish_run"
        ("runId","kind","mode","avviatoDa","commandId","commit","ok","stato",
         "classifica","inizio","fine","durataMs","logLocale","logByte","report")
      VALUES (
        ${buono.runId}, ${buono.kind}, ${buono.mode}, ${buono.avviatoDa},
        ${buono.commandId}, ${buono.commit}, ${buono.ok}, ${buono.stato},
        ${buono.classifica}, ${tappa(buono.inizio)}, ${tappa(buono.fine)},
        ${buono.durataMs}, ${buono.logLocale}, ${buono.logByte},
        CAST(${JSON.stringify(buono)} AS jsonb)
      )
      ON CONFLICT ("runId") DO UPDATE SET
        "kind" = EXCLUDED."kind",
        "mode" = EXCLUDED."mode",
        "avviatoDa" = EXCLUDED."avviatoDa",
        "commandId" = EXCLUDED."commandId",
        "commit" = EXCLUDED."commit",
        "ok" = EXCLUDED."ok",
        "stato" = EXCLUDED."stato",
        "classifica" = EXCLUDED."classifica",
        "inizio" = EXCLUDED."inizio",
        "fine" = EXCLUDED."fine",
        "durataMs" = EXCLUDED."durataMs",
        "logLocale" = EXCLUDED."logLocale",
        "logByte" = EXCLUDED."logByte",
        "report" = EXCLUDED."report"
    `);
    return true;
  } catch {
    // Tabella non ancora migrata o database momentaneamente irraggiungibile:
    // lo storico manca, la pubblicazione no.
    return false;
  }
};

export interface PublishRunRow {
  runId: string;
  kind: PublishKind;
  mode: string;
  avviatoDa: string;
  commandId: string | null;
  commit: string;
  ok: boolean;
  stato: number | null;
  classifica: string;
  inizio: string | null;
  fine: string | null;
  durataMs: number | null;
  logLocale: string;
  logByte: number;
  report: {
    passi?: unknown[];
    suite?: unknown[];
    suiteRosse?: number;
    proveFallite?: unknown[];
    motivi?: string[];
    macchina?: unknown;
    redazioni?: number;
  };
  logCaricato: boolean;
}

export const loadPublishRuns = async (
  limite = MAX_RUNS_LETTI,
): Promise<PublishRunRow[] | null> => {
  try {
    const result = await db.execute(sql`
      SELECT "runId","kind","mode","avviatoDa","commandId","commit","ok","stato",
             "classifica","inizio","fine","durataMs","logLocale","logByte","report",
             ("logTesto" IS NOT NULL AND "logTesto" <> '') AS "logCaricato"
      FROM "publish_run"
      ORDER BY "fine" DESC NULLS LAST, "createdAt" DESC
      LIMIT ${limite}
    `);
    return rowsOf(result).map((row) => ({
      runId: String(row.runId),
      kind: row.kind === "preview" ? "preview" : "publish",
      mode: String(row.mode ?? ""),
      avviatoDa: String(row.avviatoDa ?? ""),
      commandId: row.commandId == null ? null : String(row.commandId),
      commit: String(row.commit ?? ""),
      ok: row.ok === true,
      stato: row.stato == null ? null : Number(row.stato),
      classifica: String(row.classifica ?? "ignoto"),
      inizio: row.inizio == null ? null : new Date(row.inizio).toISOString(),
      fine: row.fine == null ? null : new Date(row.fine).toISOString(),
      durataMs: row.durataMs == null ? null : Number(row.durataMs),
      logLocale: String(row.logLocale ?? ""),
      logByte: Number(row.logByte ?? 0),
      report:
        row.report && typeof row.report === "object"
          ? (row.report as PublishRunRow["report"])
          : {},
      logCaricato: row.logCaricato === true,
    }));
  } catch {
    return null;
  }
};

export const savePublishProgress = async (
  progress: Record<string, unknown>,
): Promise<boolean> => {
  // Si ripassa dal parser: la stessa validazione del pannello vale per chi
  // scrive — un passo sconosciuto non entra nel registro, da qualunque parte arrivi.
  const buono = parsePublishProgress(
    JSON.stringify({ ...progress, aggiornatoIl: new Date().toISOString() }),
  );
  return buono ? writeSettings({ [KEYS.progress]: JSON.stringify(buono) }, null) : false;
};

export const requestPublishLog = async (
  runId: string,
  updatedBy: string | null,
): Promise<boolean> =>
  PUBLISH_RUN_ID.test(runId)
    ? writeSettings(
        { [KEYS.logRequest]: JSON.stringify({ runId, richiestoIl: new Date().toISOString() }) },
        updatedBy,
      )
    : false;

export const savePublishLogText = async (
  runId: string,
  contenuto: string,
): Promise<boolean> => {
  if (!PUBLISH_RUN_ID.test(runId)) return false;
  const testo = String(contenuto ?? "").slice(0, MAX_LOG_TESTO);
  try {
    await db.execute(sql`
      UPDATE "publish_run" SET "logTesto" = ${testo}
      WHERE "runId" = ${runId}
    `);
  } catch {
    return false;
  }
  // La richiesta è servita anche se la riga non esisteva più: lasciarla appesa
  // significherebbe un pannello che attende per sempre.
  return writeSettings({ [KEYS.logRequest]: "" }, null);
};

export const readPublishLog = async (
  runId: string,
): Promise<{ runId: string; logTesto: string | null; logLocale: string }> => {
  const vuota = { runId, logTesto: null, logLocale: "" };
  if (!PUBLISH_RUN_ID.test(runId)) return vuota;
  try {
    const result = await db.execute(sql`
      SELECT "logTesto","logLocale" FROM "publish_run" WHERE "runId" = ${runId} LIMIT 1
    `);
    const row = rowsOf(result)[0];
    if (!row) return vuota;
    return {
      runId,
      logTesto: typeof row.logTesto === "string" && row.logTesto ? row.logTesto : null,
      logLocale: String(row.logLocale ?? ""),
    };
  } catch {
    return vuota;
  }
};

/**
 * La stima della durata, ricavata dalle corse realmente registrate: la mediana
 * delle ultime cinque riuscite dello stesso tipo. Non un numero inventato — e
 * quando non c'è storia, il pannello dice che non c'è.
 */
export const stimaDurataCorsa = (
  runs: PublishRunRow[] | null,
  kind: PublishKind,
): { ms: number; corse: number } | null => {
  if (!runs) return null;
  const durate = runs
    .filter((r) => r.kind === kind && r.ok && typeof r.durataMs === "number")
    .slice(0, 5)
    .map((r) => r.durataMs as number)
    .sort((a, b) => a - b);
  if (!durate.length) return null;
  const mediana =
    durate.length % 2
      ? durate[(durate.length - 1) / 2]
      : Math.round((durate[durate.length / 2 - 1] + durate[durate.length / 2]) / 2);
  return { ms: mediana, corse: durate.length };
};
