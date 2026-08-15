// ─────────────────────────────────────────────────────────────────────────────
// IL CONFLITTO, PROVATO DOVE VIVE (voce 126): gancio + componente in jsdom.
//
// ⚠️ PERCHE' NON BASTAVANO LE PROVE DEL SERVIZIO. Quelle dimostrano che il
// servizio RIPRENDE bene fra due tentativi SEQUENZIALI. Non dicono niente su
// chi garantisce che i tentativi siano sequenziali: i tre pulsanti erano
// sempre abilitati e `resolveConflict` non aveva nessun fermo. Due clic
// rapidi partivano prima che React scrivesse il progresso, e creavano due
// copie oppure una scrittura con la revisione attesa ormai vecchia.
//
// Qui gira React vero dentro jsdom, con un finto server controllabile: si
// misura il NUMERO di chiamate remote, non il testo del sorgente.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { JSDOM } from "jsdom";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";

import { createPlannerCustomStyle, type PlannerCustomStyle } from "../src/features/planner/planner-style";
import { PlannerStyleApiError, type PlannerCloudStyle } from "../src/features/planner/planner-style-api";
import { usePlannerStyles } from "../src/features/planner/use-planner-styles";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://prova.local/" });
const finestra = dom.window as unknown as Window & typeof globalThis;
globalThis.window = finestra;
globalThis.document = finestra.document;
// In Node 22 globalThis.navigator ha solo il getter: si ridefinisce.
Object.defineProperty(globalThis, "navigator", { value: finestra.navigator, configurable: true });
globalThis.HTMLElement = finestra.HTMLElement;
globalThis.Event = finestra.Event;
globalThis.MouseEvent = finestra.MouseEvent;
globalThis.localStorage = finestra.localStorage;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// ⚠️ Il pannello e un .tsx e in questo runner il JSX compila con la fabbrica
// classica React.createElement, ma il file non importa React (Next non lo
// pretende). Quindi React deve stare nel globale PRIMA che quel modulo venga
// valutato: per questo il caricamento e dinamico e non un import in testa.
type ModuloPannello = typeof import("../src/features/planner/planner-theme-transfer-panel");
let Pannello: ModuloPannello["PlannerThemeTransferPanel"] | null = null;
const caricaScheda = async () => {
  (globalThis as { React?: unknown }).React = React;
  if (!Pannello) {
    Pannello = (await import("../src/features/planner/planner-theme-transfer-panel")).PlannerThemeTransferPanel;
  }
  return Pannello;
};

const tema = (id: string, nome: string, revisione: number, quando: number): PlannerCustomStyle => ({
  ...createPlannerCustomStyle("studio", "botanical", nome, id),
  revision: revisione,
  createdAt: 1_700_000_000_000,
  updatedAt: quando,
});

const LOCALE = tema("style_uno", "Versione mia", 3, 2_000);
const CLOUD = tema("style_uno", "Versione cloud", 5, 9_000);

const cloudStyle = (style: PlannerCustomStyle, revision: number): PlannerCloudStyle => ({
  id: style.id, userId: "u", name: style.name, revision, style, createdAt: 0, updatedAt: style.updatedAt,
});

/** Finto server controllabile: le promesse si sbloccano a comando. */
const finto = () => {
  const chiamate: string[] = [];
  const stato = { revision: 5, copie: [] as string[], removeFallisce: 0 };
  return {
    chiamate,
    stato,
    conta: (prefisso: string) => chiamate.filter((c) => c.startsWith(prefisso)).length,
    api: {
      listMine: async () => ({ data: [cloudStyle(CLOUD, 5)] }),
      listCommunity: async () => ({ data: [] }),
      update: async (id: string, style: PlannerCustomStyle, expectedRevision: number) => {
        chiamate.push(`update:${id}:${expectedRevision}`);
        // Un vero confine di attesa: e la finestra in cui cade il secondo clic.
        await Promise.resolve();
        // ⚠️ Il banco deve essere severo quanto il server vero: una revisione
        // attesa stantia va rifiutata, altrimenti la prova e piu debole del reale.
        if (expectedRevision !== stato.revision) {
          throw new PlannerStyleApiError("revision-conflict", 409);
        }
        stato.revision += 1;
        return cloudStyle(style, stato.revision);
      },
      create: async (style: PlannerCustomStyle) => {
        chiamate.push(`create:${style.id}`);
        await Promise.resolve();
        stato.copie.push(style.id);
        return cloudStyle(style, 1);
      },
    },
  };
};

type Banco = ReturnType<typeof finto>;
type Gancio = ReturnType<typeof usePlannerStyles>;

let root: Root | null = null;
let contenitore: HTMLElement | null = null;

afterEach(() => {
  if (root) act(() => root!.unmount());
  contenitore?.remove();
  root = null;
  contenitore = null;
  finestra.localStorage.clear();
});

/** Monta il gancio VERO e la scheda VERA, e restituisce l'accesso al gancio. */
const monta = async (banco: Banco) => {
  const Panel = await caricaScheda();
  document.body.dataset.auth = "1";
  const riferimento: { gancio: Gancio | null } = { gancio: null };

  function Prova() {
    const styles = usePlannerStyles(true, 24, { api: banco.api as never });
    riferimento.gancio = styles;
    // Si monta il PANNELLO vero, non solo la scheda: cosi il comando di
    // ripristino e osservabile come lo vede chi usa il Planner.
    return React.createElement(Panel, {
      library: styles.library,
      themes: styles.library.styles,
      onApply: (next) => { styles.applyLibrary(next); },
      conflict: styles.conflict,
      conflictBusy: styles.conflictPending,
      conflictLockedChoice: styles.conflictProgress?.cloudDone ? styles.conflictProgress.choice : undefined,
      onResolveConflict: (scelta) => { void styles.resolveConflict(scelta, "Versione mia (local copy)"); },
      canRestoreConflict: Boolean(styles.conflictBackup),
      onRestoreConflict: () => { styles.restoreConflictBackup(); },
      formatDateTime: (v: number) => String(v),
      copy: COPIA,
    });
  }

  contenitore = document.createElement("div");
  document.body.appendChild(contenitore);
  root = createRoot(contenitore);
  await act(async () => { root!.render(React.createElement(Prova)); });
  // Il seme del cloud deve essere arrivato PRIMA di provocare il conflitto,
  // altrimenti il salvataggio prende la via della creazione e la prova mente.
  for (let giro = 0; giro < 5; giro += 1) {
    await act(async () => { await Promise.resolve(); });
    if (riferimento.gancio?.cloudStyles.length) break;
  }
  assert.equal(riferimento.gancio?.cloudStyles.length, 1, "il seme del cloud deve essere caricato");
  return riferimento;
};

const COPIA = {
  eyebrow: "e", title: "t", description: "d", manualOnly: "m", freeIncluded: "f",
  exportAll: "ea", importFile: "if", previewTitle: "pt", previewEmpty: "pe",
  origin: "o", schema: "s", migrated: "mi", statusNew: "n", statusCollision: "c",
  statusRejected: "r", reason: "rs", compatible: "cp", changes: "ch",
  confirmImport: "ci", cancel: "ca", imported: "im", backupDone: "bd",
  restore: "rst", restored: "rd", conflictTitle: "ct", onThisDevice: "otd",
  inYourAccount: "iya", updatedAt: "ua", keepLocal: "kl", keepCloud: "kc",
  keepBoth: "kb", draftSafe: "ds", readFailed: "rf", revision: "rev",
  pending: "Sto applicando la scelta…",
  remoteLanded: "Il passo nel tuo account e gia salvato.",
  reasons: {
    "unsafe-key": "x", "not-an-object": "x", "invalid-id": "x",
    "invalid-name": "x", "invalid-theme": "x", "duplicate-id": "x", "limit-reached": "x",
  },
  codes: {
    "invalid-json": "x", "invalid-archive": "x", "future-version": "x",
    "unsupported-version": "x", "too-large": "x", "unsafe-key": "x", empty: "x",
  },
} as const;

/** Porta il gancio in conflitto per la via vera: salvataggio di una bozza indietro. */
const apriConflitto = async (rif: { gancio: Gancio | null }) => {
  await act(async () => { void rif.gancio!.save({ ...LOCALE, name: "Versione mia" }); });
  assert.ok(rif.gancio!.conflict, "il conflitto deve essersi aperto");
};

const pulsante = (testId: string) =>
  document.querySelector(`[data-testid="${testId}"]`) as HTMLButtonElement | null;

const clic = (testId: string) => {
  const b = pulsante(testId);
  assert.ok(b, `pulsante assente: ${testId}`);
  b!.dispatchEvent(new finestra.MouseEvent("click", { bubbles: true }));
};

describe("conflitto · gancio e scheda dentro jsdom", () => {
  it("P1 · due attivazioni prima della risposta fanno UNA sola chiamata remota", async () => {
    const banco = finto();
    const rif = await monta(banco);
    await apriConflitto(rif);

    // act SINCRONA: fa il render ma NON scioglie la promessa. E la finestra vera.
    act(() => { clic("planner-theme-keep-both"); });
    const secondo = await rif.gancio!.resolveConflict("keep-both", "Versione mia (local copy)");
    await act(async () => { await Promise.resolve(); });

    assert.equal(banco.conta("create"), 1, "la seconda attivazione non deve chiamare il server");
    assert.equal(secondo.ok, false, "la seconda attivazione va respinta");
    assert.equal(secondo.error, "busy", "e va respinta come occupata");
  });

  it("P2 · mentre e in corso, i tre pulsanti sono disabilitati e la scheda e aria-busy", async () => {
    const banco = finto();
    const rif = await monta(banco);
    await apriConflitto(rif);

    act(() => { clic("planner-theme-keep-local"); });

    for (const id of ["planner-theme-keep-local", "planner-theme-keep-cloud", "planner-theme-keep-both"]) {
      assert.equal(pulsante(id)?.disabled, true, `${id} deve essere disabilitato mentre e in corso`);
    }
    const scheda = document.querySelector('[data-testid="planner-theme-conflict"]');
    assert.equal(scheda?.getAttribute("aria-busy"), "true", "la scheda deve dichiararsi occupata");
    assert.ok(
      (scheda?.textContent ?? "").includes("Sto applicando la scelta"),
      "lo stato in corso deve essere anche testo leggibile, non solo un attributo",
    );
    await act(async () => { await Promise.resolve(); });
  });
});

describe("conflitto · progresso, ripresa e adozione", () => {
  it("P3+P4 · il passo remoto concluso sopravvive alla pulizia fallita e NON si ripete", async () => {
    const banco = finto();
    // ⚠️ La copia locale deve ESISTERE: altrimenti hasLocal e falso, la pulizia
    // non parte e la prova sarebbe verde per il motivo sbagliato.
    finestra.localStorage.setItem(
      "immaginia.planner.styles.v1",
      JSON.stringify({ schema: "immaginia.planner-style-library", schemaVersion: 1, revision: 0, styles: [LOCALE] }),
    );
    const rif = await monta(banco);
    assert.equal(rif.gancio!.library.styles.length, 1, "la libreria locale deve contenere il tema");
    await apriConflitto(rif);

    // Un altra scheda ha scritto: la revisione salvata non combacia piu e la
    // pulizia locale fallisce. E un fallimento realistico, non simulato.
    finestra.localStorage.setItem(
      "immaginia.planner.styles.v1",
      JSON.stringify({ schema: "immaginia.planner-style-library", schemaVersion: 1, revision: 99, styles: [LOCALE] }),
    );

    await act(async () => { clic("planner-theme-keep-local"); });

    assert.equal(banco.conta("update"), 1, "una sola scrittura remota");
    assert.ok(rif.gancio!.conflict, "il conflitto resta aperto dopo un fallimento locale");
    assert.equal(rif.gancio!.conflictPending, false, "il fermo si rilascia comunque");

    // Ritentativo: LO STESSO tentativo, il passo remoto non si rifa.
    await act(async () => { clic("planner-theme-keep-local"); });
    assert.equal(banco.conta("update"), 1, "il passo remoto gia concluso NON si ripete");
  });

  it("P5 · keep-cloud adotta outcome.cloud anche partendo da una vista stantia", async () => {
    const banco = finto();
    const rif = await monta(banco);
    await apriConflitto(rif);

    await act(async () => { clic("planner-theme-keep-cloud"); });

    const voce = rif.gancio!.cloudStyles.find((c) => c.id === "style_uno");
    assert.equal(voce?.revision, 5, "la revisione scelta deve entrare nella vista locale");
    assert.equal(voce?.style.name, "Versione cloud");
    assert.equal(voce?.userId, "u", "l identita della voce esistente non si perde");
    assert.equal(banco.conta("update") + banco.conta("create"), 0, "keep-cloud non scrive sul server");
  });

  it("P6 · il progresso si azzera a scelta conclusa, su rinuncia e su conflitto nuovo", async () => {
    const banco = finto();
    const rif = await monta(banco);
    await apriConflitto(rif);

    await act(async () => { clic("planner-theme-keep-cloud"); });
    assert.equal(rif.gancio!.conflict, null, "a scelta conclusa il conflitto si chiude");
    assert.equal(rif.gancio!.conflictProgress, null, "e il progresso si azzera");

    await apriConflitto(rif);
    assert.equal(rif.gancio!.conflictProgress, null, "un conflitto nuovo non eredita il progresso");
  });
});

// ─── EFFETTO REMOTO GIA ATTERRATO ────────────────────────────────────────────
// ⚠️ Dopo che il passo remoto e riuscito e solo la pulizia locale e fallita, le
// alternative NON sono piu libere: sceglierne un altra aggiungerebbe un secondo
// effetto remoto sopra il primo, e nessuno dei due si annulla.

const CHIAVE = "immaginia.planner.styles.v1";
const libreriaLocale = (revisione: number) =>
  JSON.stringify({ schema: "immaginia.planner-style-library", schemaVersion: 1, revision: revisione, styles: [LOCALE] });

/** Porta il gancio a: copia remota creata, pulizia locale fallita. */
const parzialeKeepBoth = async () => {
  const banco = finto();
  finestra.localStorage.setItem(CHIAVE, libreriaLocale(0));
  const rif = await monta(banco);
  assert.equal(rif.gancio!.library.styles.length, 1, "la copia locale deve esistere");
  await apriConflitto(rif);
  // Un altra scheda scrive: la pulizia locale fallira per revisione divergente.
  finestra.localStorage.setItem(CHIAVE, libreriaLocale(99));
  await act(async () => { clic("planner-theme-keep-both"); });
  assert.equal(banco.stato.copie.length, 1, "il passo remoto deve essere atterrato");
  assert.ok(rif.gancio!.conflict, "il conflitto resta aperto");
  assert.equal(rif.gancio!.conflictProgress?.cloudDone, true, "il progresso deve registrare il passo remoto");
  return { banco, rif };
};

describe("conflitto · dopo un passo remoto riuscito", () => {
  it("R1 · cambiare scelta non fa NESSUNA nuova chiamata remota ed e tipizzato", async () => {
    const { banco, rif } = await parzialeKeepBoth();

    const altra = await rif.gancio!.resolveConflict("keep-local", "x");
    assert.equal(altra.ok, false, "una scelta diversa va rifiutata");
    assert.equal(altra.error, "choice-locked", "e va rifiutata con un motivo tipizzato");
    assert.equal(banco.conta("update"), 0, "nessuna scrittura remota nuova");

    const terza = await rif.gancio!.resolveConflict("keep-cloud", "x");
    assert.equal(terza.error, "choice-locked", "vale anche per la terza scelta");
    assert.equal(banco.stato.copie.length, 1, "nessuna seconda copia");
  });

  it("R1b · ritentare la STESSA scelta resta possibile e non ripete il passo remoto", async () => {
    const { banco, rif } = await parzialeKeepBoth();
    // Dopo il fallimento il gancio ha riletto la libreria salvata, quindi ora
    // memoria e archivio combaciano: resta soltanto il passo locale da finire.

    await act(async () => { clic("planner-theme-keep-both"); });
    assert.equal(banco.conta("create"), 1, "il passo remoto non si ripete");
    assert.equal(banco.stato.copie.length, 1, "nessuna copia in piu");
    assert.equal(rif.gancio!.conflict, null, "a pulizia riuscita il conflitto si chiude");
  });
});

describe("conflitto · interfaccia e superficie pubblica dopo un passo remoto", () => {
  it("R2 · solo la scelta registrata resta azionabile, con spiegazione leggibile", async () => {
    const { rif } = await parzialeKeepBoth();

    assert.equal(pulsante("planner-theme-keep-both")?.disabled, false, "la scelta in corso resta azionabile");
    assert.equal(pulsante("planner-theme-keep-local")?.disabled, true, "le altre due vanno disabilitate");
    assert.equal(pulsante("planner-theme-keep-cloud")?.disabled, true, "le altre due vanno disabilitate");

    const nota = document.querySelector('[data-testid="planner-theme-conflict-landed"]');
    assert.ok(nota, "deve esserci una spiegazione di cosa e gia successo");
    assert.equal(nota?.getAttribute("role"), "status", "e va annunciata, non solo colorata");
    assert.ok((nota?.textContent ?? "").trim().length > 0, "la spiegazione deve essere testo vero");

    const box = pulsante("planner-theme-keep-both")?.getBoundingClientRect();
    assert.ok(box, "il pulsante deve esistere per essere misurato");
    assert.equal(rif.gancio!.conflictPending, false, "il fermo si e rilasciato");
  });

  it("R3 · la superficie pubblica del gancio non offre modi di cancellare il progresso", async () => {
    const { rif } = await parzialeKeepBoth();
    const gancio = rif.gancio as unknown as Record<string, unknown>;

    assert.equal("dismissConflict" in gancio, false, "nessuna rinuncia pubblica dopo un effetto remoto");
    const sospette = Object.keys(gancio).filter((k) => /dismiss|clearConflict|resetConflict/i.test(k));
    assert.deepEqual(sospette, [], `superficie sospetta: ${sospette.join(", ")}`);
    assert.equal(rif.gancio!.conflictProgress?.cloudDone, true, "il progresso resta registrato");
  });

  it("R4 · il finto server rifiuta una revisione attesa stantia", async () => {
    const banco = finto();
    await assert.rejects(
      () => banco.api.update("style_uno", LOCALE, 999),
      (errore: unknown) => (errore as { code?: string }).code === "revision-conflict",
      "senza questo controllo il banco sarebbe piu debole del server vero",
    );
  });
});

// ─── VITA DEL BACKUP DOPO UNA SCELTA CONCLUSA ────────────────────────────────
// ⚠️ Il backup deve sopravvivere alla scelta (e l annulla di un gesto
// distruttivo), ma NON deve sopravvivere al lavoro successivo: un ripristino
// tardivo riscriverebbe la libreria buttando via i temi creati dopo.

/** Porta a: conflitto risolto con successo, backup disponibile. */
const conflittoRisolto = async () => {
  const banco = finto();
  finestra.localStorage.setItem(CHIAVE, libreriaLocale(0));
  const rif = await monta(banco);
  await apriConflitto(rif);
  await act(async () => { clic("planner-theme-keep-cloud"); });
  assert.equal(rif.gancio!.conflict, null, "la scelta deve essere conclusa");
  return { banco, rif };
};

const comandoRipristino = () => document.querySelector('[data-testid="planner-theme-conflict-restore"]');

describe("conflitto · il backup non deve sopravvivere al lavoro successivo", () => {
  it("B1 · subito dopo la scelta il backup e ancora ripristinabile", async () => {
    const { rif } = await conflittoRisolto();
    assert.ok(rif.gancio!.conflictBackup, "l annulla deve esistere appena dopo il gesto distruttivo");
    assert.ok(comandoRipristino(), "e il comando deve essere raggiungibile");
  });

  it("B2 · dopo una normale modifica riuscita il backup sparisce col suo comando", async () => {
    const { rif } = await conflittoRisolto();
    assert.ok(rif.gancio!.conflictBackup, "premessa: il backup c e");

    await act(async () => {
      rif.gancio!.create(tema("style_nuovo", "Tema nuovo", 1, 3_000));
    });

    assert.ok(
      rif.gancio!.library.styles.some((s) => s.id === "style_nuovo"),
      "la modifica normale deve essere andata a buon fine",
    );
    assert.equal(rif.gancio!.conflictBackup, null, "un backup vecchio non puo restare a disposizione");
    assert.equal(comandoRipristino(), null, "e il comando deve sparire con lui");
  });

  it("B3 · una modifica normale FALLITA non tocca il backup", async () => {
    const { rif } = await conflittoRisolto();
    // Un altra scheda scrive: la mutazione locale fallira.
    finestra.localStorage.setItem(CHIAVE, libreriaLocale(99));

    await act(async () => {
      rif.gancio!.create(tema("style_fallito", "Non entra", 1, 4_000));
    });

    assert.equal(
      rif.gancio!.library.styles.some((s) => s.id === "style_fallito"),
      false,
      "premessa: la modifica non deve essere riuscita",
    );
    assert.ok(rif.gancio!.conflictBackup, "un fallimento non puo portarsi via l annulla");
  });

  it("B4 · un ripristino riuscito consuma il backup", async () => {
    const { rif } = await conflittoRisolto();
    await act(async () => { rif.gancio!.restoreConflictBackup(); });
    assert.equal(rif.gancio!.conflictBackup, null, "dopo il ripristino non c e piu niente da ripristinare");
    assert.equal(comandoRipristino(), null, "e il comando sparisce");
  });
});

// ─── TESTO ACCESSIBILE: STATO E AZIONE NON SI INCOLLANO ──────────────────────
// ⚠️ In JSX lo spazio fra due espressioni va scritto: {" "}. Se manca, la
// spaziatura fra righe viene tolta in compilazione e chi legge con uno
// screen reader sente "Backup creatoRipristina". Si misura textContent, non
// innerText: quest ultimo dipende dal CSS.

const testoDi = (testId: string) =>
  (document.querySelector(`[data-testid="${testId}"]`)?.textContent ?? "").replace(/\s+/g, " ").trim();

const separati = (testo: string, stato: string, azione: string) => {
  const i = testo.indexOf(stato);
  const j = testo.indexOf(azione, i + stato.length);
  if (i < 0 || j < 0) return false;
  return /\s/.test(testo.slice(i + stato.length, j)) || j > i + stato.length;
};

describe("testo accessibile del ripristino", () => {
  it("C1 · nel riquadro del conflitto stato e azione restano separati", async () => {
    const { rif } = await conflittoRisolto();
    assert.ok(rif.gancio!.conflictBackup, "premessa: il backup esiste");

    const testo = testoDi("planner-theme-conflict-backup");
    assert.ok(testo.includes(COPIA.backupDone), `stato assente: ${testo}`);
    assert.ok(testo.includes(COPIA.restore), `azione assente: ${testo}`);
    assert.equal(
      testo.includes(COPIA.backupDone + COPIA.restore),
      false,
      `stato e azione incollati: ${testo}`,
    );
    assert.ok(separati(testo, COPIA.backupDone, COPIA.restore), `manca lo spazio: ${testo}`);
  });
});
