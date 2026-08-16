import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import { readSettings, writeSettings } from "@/lib/server/app-settings";
import { onlineReceipt, type OnlineReceipt } from "@/lib/server/deploy-receipt";

const KEYS = {
  schedule: "publish.schedule.v1",
  ready: "publish.ready_commit.v1",
  command: "publish.command.v1",
  agent: "publish.agent.v1",
  result: "publish.result.v1",
  tokenHash: "publish.agent_token_hash.v1",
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
  const ok = await writeSettings({ [KEYS.command]: JSON.stringify(command) }, updatedBy);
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
