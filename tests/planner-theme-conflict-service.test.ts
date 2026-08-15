// ─────────────────────────────────────────────────────────────────────────────
// APPLICAZIONE DELLA SCELTA SUL CONFLITTO (voce 126) — prove di comportamento.
//
// ⚠️ PERCHE' IL BANCO E' CON STATO. La prima stesura aveva un finto server
// senza memoria: `updateCloud` accettava QUALUNQUE `expectedRevision` e ogni
// «ritentativo» costruiva un banco nuovo. Cosi' la prova 5 era un falso verde:
// diceva «si puo ritentare» provando due tentativi indipendenti, cioe' la
// situazione che in produzione non capita mai. Qui il server ricorda la
// revisione e rifiuta una attesa stantia, e il ritentativo e' LO STESSO
// tentativo: stesso conflitto, stesso progresso.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createPlannerCustomStyle,
  type PlannerCustomStyle,
} from "../src/features/planner/planner-style";
import { PlannerStyleApiError, type PlannerCloudStyle } from "../src/features/planner/planner-style-api";
import {
  PLANNER_STYLE_LIBRARY_SCHEMA,
  type PlannerStyleLibraryV1,
} from "../src/features/planner/planner-style-storage";
import { comparePlannerThemeRevisions } from "../src/features/planner/planner-theme-reconcile";
import { restorePlannerThemeBackup } from "../src/features/planner/planner-theme-transfer";
import {
  adoptPlannerCloudRevision,
  applyPlannerThemeConflictChoice,
  type PlannerThemeConflictProgress,
} from "../src/features/planner/planner-theme-conflict-service";

const NOW = 1_723_600_000_000;

const tema = (id: string, nome: string, revisione: number, quando: number): PlannerCustomStyle => ({
  ...createPlannerCustomStyle("studio", "botanical", nome, id),
  revision: revisione,
  createdAt: 1_700_000_000_000,
  updatedAt: quando,
});

const LOCALE = tema("style_uno", "Versione mia", 3, 2_000);
const CLOUD = tema("style_uno", "Versione cloud", 5, 9_000);

const libreria = (...stili: PlannerCustomStyle[]): PlannerStyleLibraryV1 => ({
  schema: PLANNER_STYLE_LIBRARY_SCHEMA,
  schemaVersion: 1,
  revision: 4,
  styles: stili,
});

const conflitto = () =>
  comparePlannerThemeRevisions(
    { source: "local", theme: LOCALE, revision: 3, updatedAt: 2_000 },
    { source: "cloud", theme: CLOUD, revision: 5, updatedAt: 9_000 },
  );

/** Finto server CON MEMORIA: la revisione conta e una attesa stantia viene rifiutata. */
const banco = (opzioni: { falliscono?: string[]; removeLocalFallisce?: number } = {}) => {
  const ordine: string[] = [];
  const server = { revision: 5, style: CLOUD, copie: [] as string[] };
  let removeFalliti = 0;
  const rompe = (nome: string) => (opzioni.falliscono ?? []).includes(nome);
  return {
    ordine,
    server,
    deps: {
      updateCloud: async (id: string, style: PlannerCustomStyle, expectedRevision: number) => {
        ordine.push(`updateCloud:${id}:${expectedRevision}`);
        if (rompe("updateCloud")) throw new Error("rete");
        if (expectedRevision !== server.revision) {
          throw new PlannerStyleApiError("revision-conflict", 409);
        }
        server.revision += 1;
        server.style = style;
        return {
          id, userId: "u", name: style.name, revision: server.revision,
          style, createdAt: 0, updatedAt: NOW,
        } satisfies PlannerCloudStyle;
      },
      createCloud: async (style: PlannerCustomStyle) => {
        ordine.push(`createCloud:${style.id}`);
        if (rompe("createCloud")) throw new Error("rete");
        server.copie.push(style.id);
        return {
          id: style.id, userId: "u", name: style.name, revision: 1,
          style, createdAt: 0, updatedAt: NOW,
        } satisfies PlannerCloudStyle;
      },
      removeLocal: (id: string) => {
        ordine.push(`removeLocal:${id}`);
        if (removeFalliti < (opzioni.removeLocalFallisce ?? 0)) {
          removeFalliti += 1;
          return { ok: false, error: "storage-write-failed" as const };
        }
        return { ok: true };
      },
      hasLocal: (id: string) => id === LOCALE.id,
    },
  };
};

/** Un tentativo. `progress` e `newId` sono quello che rende il ritentativo LO STESSO. */
const tentativo = (
  b: ReturnType<typeof banco>,
  c: ReturnType<typeof conflitto>,
  scelta: "keep-local" | "keep-cloud" | "keep-both",
  progress?: PlannerThemeConflictProgress,
  newId = "style_copia",
) =>
  applyPlannerThemeConflictChoice(c, scelta, b.deps, {
    now: NOW,
    newId,
    copyName: "Versione mia (local copy)",
    library: libreria(LOCALE),
    progress,
  });

const conta = (ordine: string[], prefisso: string) =>
  ordine.filter((voce) => voce.startsWith(prefisso)).length;

describe("applicazione della scelta sul conflitto", () => {
  it("1 · keep-cloud adotta la revisione del server e SOLO DOPO toglie la locale", async () => {
    const b = banco();
    const esito = await tentativo(b, conflitto(), "keep-cloud");
    assert.equal(esito.settled, true);
    assert.equal(esito.keep.name, "Versione cloud");
    assert.deepEqual(b.ordine, ["removeLocal:style_uno"], "nessuna scrittura: la revisione esiste gia");
    assert.equal(esito.cloud?.style.name, "Versione cloud");
  });

  it("2 · keep-local scrive con la revisione cloud attesa, poi toglie la locale", async () => {
    const b = banco();
    const esito = await tentativo(b, conflitto(), "keep-local");
    assert.equal(esito.settled, true);
    assert.equal(esito.keep.name, "Versione mia");
    assert.deepEqual(b.ordine, ["updateCloud:style_uno:5", "removeLocal:style_uno"]);
    assert.equal(esito.cloud?.style.name, "Versione mia");
    assert.equal(b.server.revision, 6, "il server deve essere avanzato di uno");
  });

  it("3 · keep-both crea la copia e non perde nessuna delle due revisioni", async () => {
    const b = banco();
    const esito = await tentativo(b, conflitto(), "keep-both");
    assert.equal(esito.settled, true);
    assert.equal(esito.keep.name, "Versione cloud");
    assert.equal(esito.copy?.id, "style_copia");
    assert.deepEqual(b.ordine, ["createCloud:style_copia", "removeLocal:style_uno"]);
  });

  it("4 · OGNI scelta trattiene un backup ripristinabile con tutte e due le revisioni", async () => {
    for (const scelta of ["keep-local", "keep-cloud", "keep-both"] as const) {
      const esito = await tentativo(banco(), conflitto(), scelta);
      const tornata = restorePlannerThemeBackup(esito.backup);
      assert.equal(tornata.ok, true, `${scelta}: il backup deve rileggersi`);
      if (!tornata.ok) throw new Error("unreachable");
      const nomi = tornata.library.styles.map((s) => s.name);
      assert.ok(nomi.includes("Versione mia") && nomi.includes("Versione cloud"), scelta);
    }
  });

  it("5 · se la scrittura fallisce non si tocca niente, e LO STESSO tentativo riesce dopo", async () => {
    const b = banco({ falliscono: ["updateCloud"] });
    const c = conflitto();
    const primo = await tentativo(b, c, "keep-local");
    assert.equal(primo.settled, false);
    assert.ok(primo.error);
    assert.equal(conta(b.ordine, "removeLocal"), 0, "niente si tocca se il server non ha confermato");
    assert.equal(b.server.revision, 5, "il server non deve essere avanzato");

    // Stesso conflitto, stesso progresso, banco SANO: e' il medesimo tentativo.
    const b2 = banco();
    const secondo = await tentativo(b2, c, "keep-local", primo.progress);
    assert.equal(secondo.settled, true, "la stessa scelta deve poter essere ritentata");
    assert.equal(conta(b2.ordine, "updateCloud"), 1, "la scrittura non era ancora andata: si rifa");
  });

  it("6 · il ripristino riporta la libreria locale allo stato precedente alla scelta", async () => {
    const esito = await tentativo(banco(), conflitto(), "keep-cloud");
    const tornata = restorePlannerThemeBackup(esito.backup);
    assert.equal(tornata.ok, true);
    if (!tornata.ok) throw new Error("unreachable");
    const originale = tornata.library.styles.find((s) => s.id === LOCALE.id);
    assert.equal(originale?.name, "Versione mia");
  });
});

// ─── SUCCESSO PARZIALE: il passo remoto e' andato, quello locale no ──────────

describe("ripresa dopo un successo parziale", () => {
  it("A · keep-local: scrittura riuscita e pulizia fallita, il ritentativo NON riscrive", async () => {
    const b = banco({ removeLocalFallisce: 1 });
    const c = conflitto();

    const primo = await tentativo(b, c, "keep-local");
    assert.equal(primo.settled, false, "la pulizia locale non e riuscita");
    assert.equal(b.server.revision, 6, "ma la scrittura remota E andata a buon fine");
    assert.equal(primo.progress?.cloudDone, true, "il progresso deve ricordare il passo gia fatto");
    assert.ok(primo.progress?.serverCloud, "e deve conservare la risposta del server");

    const secondo = await tentativo(b, c, "keep-local", primo.progress);
    assert.equal(secondo.settled, true, "il ritentativo deve concludere");
    assert.equal(
      conta(b.ordine, "updateCloud"),
      1,
      "updateCloud NON si ripete: con la revisione attesa vecchia il server rifiuterebbe",
    );
    assert.equal(b.server.revision, 6, "il server non deve avanzare due volte");
    assert.equal(conta(b.ordine, "removeLocal"), 2, "si ripete solo il passo locale mancante");
    assert.equal(secondo.cloud?.style.name, "Versione mia", "la risposta del server viene riusata");
  });

  it("B · keep-both: copia creata e pulizia fallita, il ritentativo NON duplica la copia", async () => {
    const b = banco({ removeLocalFallisce: 1 });
    const c = conflitto();

    const primo = await tentativo(b, c, "keep-both");
    assert.equal(primo.settled, false);
    assert.deepEqual(b.server.copie, ["style_copia"], "la copia e stata creata una volta");
    assert.equal(primo.progress?.copyId, "style_copia", "l id della copia va congelato nel progresso");

    // ⚠️ Il gancio genera un id NUOVO a ogni chiamata: il progresso deve vincere.
    const secondo = await tentativo(b, c, "keep-both", primo.progress, "style_copia_DIVERSA");
    assert.equal(secondo.settled, true);
    assert.deepEqual(b.server.copie, ["style_copia"], "nessuna seconda copia sul server");
    assert.equal(conta(b.ordine, "createCloud"), 1, "createCloud non si ripete");
    assert.equal(secondo.copy?.id, "style_copia", "la copia mantiene l id del primo tentativo");
  });

  it("C · keep-cloud con vista locale stantia: la revisione scelta viene ADOTTATA", async () => {
    const esito = await tentativo(banco(), conflitto(), "keep-cloud");
    assert.ok(esito.cloud, "la revisione scelta deve uscire dall esito");

    // Vista locale ferma alla revisione vecchia, com e dopo un 409.
    const stantia: PlannerCloudStyle[] = [
      {
        id: "style_uno", userId: "u", name: "Vecchia", revision: 2,
        style: tema("style_uno", "Vecchia", 2, 1_000), createdAt: 0, updatedAt: 1_000,
      },
    ];
    const aggiornata = adoptPlannerCloudRevision(stantia, esito.cloud!);
    const voce = aggiornata.find((item) => item.id === "style_uno");
    assert.equal(voce?.revision, 5, "la revisione scelta deve entrare nella vista");
    assert.equal(voce?.style.name, "Versione cloud", "e con il contenuto scelto");
    assert.equal(voce?.userId, "u", "l identita della voce esistente non si perde");
    assert.equal(aggiornata.length, 1, "non si duplica la voce");
  });
});

describe("blocco della scelta dopo un passo remoto concluso", () => {
  it("D · una scelta diversa viene rifiutata DAL SERVIZIO, non solo dai pulsanti", async () => {
    const b = banco({ removeLocalFallisce: 1 });
    const c = conflitto();

    const primo = await tentativo(b, c, "keep-both");
    assert.equal(primo.settled, false, "la pulizia locale e fallita");
    assert.equal(primo.progress?.cloudDone, true, "ma il passo remoto e atterrato");

    const altro = await tentativo(b, c, "keep-local", primo.progress);
    assert.equal(altro.settled, false, "una scelta diversa non puo procedere");
    assert.equal(altro.error, "choice-locked", "e deve dirlo con un motivo tipizzato");
    assert.equal(conta(b.ordine, "updateCloud"), 0, "nessuna scrittura remota nuova");
    assert.deepEqual(b.server.copie, ["style_copia"], "nessuna copia in piu");
    assert.equal(altro.progress?.choice, "keep-both", "il progresso resta legato alla scelta registrata");
  });

  it("D-bis · la stessa scelta resta ammessa e finisce solo il passo locale", async () => {
    const b = banco({ removeLocalFallisce: 1 });
    const c = conflitto();
    const primo = await tentativo(b, c, "keep-both");
    const secondo = await tentativo(b, c, "keep-both", primo.progress);

    assert.equal(secondo.settled, true, "il ritentativo della stessa scelta deve concludere");
    assert.equal(conta(b.ordine, "createCloud"), 1, "senza ripetere il passo remoto");
  });
});
