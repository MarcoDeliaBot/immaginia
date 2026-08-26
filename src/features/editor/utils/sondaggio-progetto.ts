// ─────────────────────────────────────────────────────────────────────────────
// VOCE 134 — IL MOTORE DEL SONDAGGIO (tappa A del disegno del 25/8).
//
// Ogni 2,5 secondi: fotografa il foglio, trasforma i gesti in operazioni
// (`diffFoto`), le consegna, chiede «cosa c'è dopo il mio cursore?» e applica
// al canvas i VINCITORI calcolati dal nucleo (`progetto-collaborativo.ts`).
// Il sondaggio non decide niente: la convergenza è tutta del nucleo, e che le
// operazioni arrivino da qui o un domani da un WebSocket non cambia una riga
// della fusione.
//
// Questo modulo si carica con un import dinamico dentro l'editor (come
// `spell-engine`): sta in un chunk suo e non pesa sul bundle iniziale.
//
// La riconnessione è la strada normale, non un caso speciale: se la rete
// cade, la coda locale resta e il cursore non avanza; al ritorno si rimanda
// tutto, e l'id unico dell'operazione (`ON CONFLICT DO NOTHING` sul server)
// garantisce che rimandare non duplichi mai.
// ─────────────────────────────────────────────────────────────────────────────

import { fabric } from "fabric";

import { JSON_KEYS } from "../serialization-keys";
import { isGuide } from "./grid-guides";
import { findCanvasObjectById, getEditorObjectId } from "./object-id";
import {
  CAMPO_CREA,
  CAMPO_ELIMINA,
  CAMPO_ORDINA,
  PROGETTO_VUOTO,
  diffFoto,
  eVivo,
  fantasmiDaSanare,
  fondiProgetto,
  prossimoClock,
  vistaOggetto,
  type FotoCanvas,
  type FotoOggetto,
  type OperazioneProgetto,
  type StatoProgetto,
} from "./progetto-collaborativo";

// Il confine del caricamento (voce 95): la reidratazione passa da qui, MAI
// dalla primitiva grezza — un'immagine filtrata ricevuta da un collaboratore
// ri-congelerebbe il canvas con applyFilters sincrono. Import dinamico come in
// use-clipboard: il confine non entra nel chunk del sondaggio.
const enliveniSenzaCongelare = (
  ...a: Parameters<typeof import("./carica-async")["enliveniSenzaCongelare"]>
) => import("./carica-async").then((m) => m.enliveniSenzaCongelare(...a));

export interface PresenzaCollaboratore {
  userId: string;
  nome: string;
}

export interface OpzioniSondaggio {
  /** Chiamata a ogni giro con chi c'è ADESSO (senza chi guarda). */
  onPresenti?: (presenti: PresenzaCollaboratore[]) => void;
  /** Il passo del sondaggio; il disegno dice 2-3 secondi. */
  intervalloMs?: number;
  /**
   * VOCE 229 — fin dove la storia era GIÀ dentro il json caricato
   * (`collabCursore` della busta). La fotografia salvata è più recente di
   * tutte le operazioni fino a questo cursore: al riscaldamento si applica
   * solo ciò che è arrivato dopo, e un oggetto vivo per la sola storia
   * vecchia ma assente dal json è un fantasma da sanare (un `elimina` perso).
   * Assente o 0 = busta vecchia, senza cursore: si applica tutta la storia,
   * come prima.
   */
  cursoreSalvato?: number;
  /**
   * Chiamata quando TUTTE le operazioni fino a `cursore` sono davvero sul
   * canvas (nessuna materializzazione ancora in volo): è il numero che il
   * salvataggio può scrivere nella busta senza mentire. Un cursore in DIFETTO
   * è innocuo (al peggio si riapplica una eco); uno in ECCESSO farebbe sanare
   * un oggetto vero — per questo si annuncia solo a tela consolidata.
   */
  onCursoreConsolidato?: (cursore: number) => void;
}

const nuovoIdOp = () =>
  `op_${typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;

/** Il foglio di lavoro e le guide sono servizio: non viaggiano mai. */
const eDiServizio = (o: fabric.Object) => o.name === "clip" || isGuide(o);

/**
 * La fotografia del canvas. ⚠️ Un oggetto dentro una selezione multipla ha le
 * coordinate RELATIVE al gruppo: fotografarlo adesso produrrebbe spostamenti
 * falsi. Si tiene la foto precedente e lo si misura quando la selezione si
 * scioglie e Fabric gli restituisce le coordinate assolute.
 */
const fotografa = (canvas: fabric.Canvas, prima: FotoCanvas): FotoCanvas => {
  const foto: Record<string, FotoOggetto> = {};
  let indice = 0;
  for (const o of canvas.getObjects()) {
    if (eDiServizio(o)) continue;
    const id = getEditorObjectId(o);
    if (!id) { indice += 1; continue; }
    if ((o as { group?: unknown }).group) {
      if (prima[id]) foto[id] = { campi: prima[id].campi, indice };
    } else {
      foto[id] = { campi: (o.toObject(JSON_KEYS) as Record<string, unknown>), indice };
    }
    indice += 1;
  }
  return foto;
};

/** L'utente lo sta trascinando ADESSO: non strappargli l'oggetto di mano. */
const inTrasformazione = (canvas: fabric.Canvas, o: fabric.Object): boolean => {
  const t = (canvas as unknown as { _currentTransform?: { target?: fabric.Object } })._currentTransform;
  return Boolean(t && t.target === o) || Boolean((o as { group?: unknown }).group);
};

/** Porta `o` al piano `ordine`, contando solo gli oggetti non di servizio. */
const muoviAlPiano = (canvas: fabric.Canvas, o: fabric.Object, ordine: number) => {
  const utente = canvas.getObjects().filter((x) => !eDiServizio(x));
  const bersaglio = utente[Math.min(ordine, utente.length - 1)];
  const assoluto = bersaglio ? canvas.getObjects().indexOf(bersaglio) : canvas.getObjects().length - 1;
  if (assoluto >= 0) canvas.moveTo(o, assoluto);
};

/**
 * Attacca il sondaggio a un canvas. Restituisce la funzione che lo stacca.
 * `projectId` è la stanza: stanza = progetto, entra chi passa i controlli
 * già scritti sul server (padrone o membro).
 */
export const attaccaSondaggio = (
  canvas: fabric.Canvas,
  projectId: string,
  opzioni: OpzioniSondaggio = {},
): (() => void) => {
  const passo = opzioni.intervalloMs ?? 2500;
  const via = `/api/collaboration/projects/${encodeURIComponent(projectId)}/ops`;

  let stato: StatoProgetto = PROGETTO_VUOTO;
  let cursore = 0;
  let me: string | null = null;
  let coda: OperazioneProgetto[] = [];
  /** null = riscaldamento: il caricamento del progetto non è un gesto. */
  let foto: FotoCanvas | null = null;
  let giri = 0;
  let fermo = false;
  let inGiro = false;
  let solaLettura = false;
  // ── VOCE 229: la riconciliazione delle due memorie all'apertura ───────────
  const cursoreSalvato = Math.max(0, Math.floor(opzioni.cursoreSalvato ?? 0));
  /** Le operazioni lette nel riscaldamento arrivate DOPO il salvataggio. */
  let nuoveDopoIlSalvataggio: OperazioneProgetto[] = [];
  /** Le applicazioni asincrone (enliven) non ancora atterrate sulla tela. */
  let materializzazioniInVolo = 0;
  const consolida = () => {
    if (fermo || !foto || materializzazioniInVolo > 0) return;
    opzioni.onCursoreConsolidato?.(cursore);
  };

  /** Applica al canvas i vincitori dei campi toccati da queste operazioni. */
  const applicaVincitori = (ricevute: readonly OperazioneProgetto[]) => {
    const perOggetto = new Map<string, Set<string>>();
    for (const op of ricevute) {
      const campi = perOggetto.get(op.oggetto) ?? new Set<string>();
      campi.add(op.campo);
      perOggetto.set(op.oggetto, campi);
    }
    for (const [id, campi] of perOggetto) {
      const gia = findCanvasObjectById(canvas, id);
      if (!eVivo(stato, id)) {
        if (gia) canvas.remove(gia);
        continue;
      }
      const vista = vistaOggetto(stato, id);
      if (!vista) continue;
      if (!gia) {
        const seriale = {
          ...(typeof vista.base === "object" && vista.base ? vista.base : {}),
          ...vista.campi,
          objectId: id,
        };
        materializzazioniInVolo += 1;
        void enliveniSenzaCongelare([seriale])
          .then((nati) => {
            const nato = nati[0] as fabric.Object | undefined;
            if (!nato || fermo) return;
            (nato as unknown as { objectId: string }).objectId = id;
            canvas.add(nato);
            if (vista.ordine !== null) muoviAlPiano(canvas, nato, vista.ordine);
            // ⚠️ La foto va aggiornata QUI, per questo id solo. Il confine
            // (voce 95) e' asincrono, mentre la primitiva grezza di prima
            // materializzava una forma in modo SINCRONO: il giro faceva
            // `foto = fotografa(...)` con il neonato gia' sulla tela. Ora il
            // neonato atterra DOPO quella fotografia, e al giro successivo il
            // diff lo vedeva come un oggetto mai visto: un secondo `crea`, con
            // dentro i campi correnti — compreso un eventuale gesto locale
            // appena fatto, che cosi' viaggiava dentro un `crea` che chi
            // l'oggetto ce l'ha gia' non applica. E' il modo in cui il colore
            // di B non arrivava mai ad A (smoke-collab-due-sessioni, passo 2).
            // Si tocca SOLO l'id appena nato: una fotografia intera qui
            // assorbirebbe in silenzio i gesti locali fatti nel frattempo.
            if (foto) {
              const utente = canvas.getObjects().filter((x) => !eDiServizio(x));
              const indice = utente.indexOf(nato);
              if (indice >= 0) {
                foto = {
                  ...foto,
                  [id]: { campi: nato.toObject(JSON_KEYS) as Record<string, unknown>, indice },
                };
              }
            }
            canvas.requestRenderAll();
          })
          .catch((e) => console.error("[sondaggio] reidratazione fallita", e))
          .finally(() => {
            materializzazioniInVolo -= 1;
            consolida();
          });
        continue;
      }
      if (inTrasformazione(canvas, gia)) continue;
      // ⚠️ L'ECO NON SI RIAPPLICA (voce 223). Il giro rilegge dal server anche
      // le PROPRIE operazioni, e qui arrivavano a `set` nella forma
      // SERIALIZZATA. Per i campi la cui forma viva non e' quella serializzata
      // — il `fill` di una cornice del collage e' un `fabric.Pattern` con la
      // foto dentro — quel `set` rimpiazzava il Pattern vivo con l'oggetto
      // morto: la foto compariva e un giro dopo il riquadro era nero. Un
      // valore gia' identico alla forma serializzata corrente non si tocca.
      const correnti = gia.toObject(JSON_KEYS) as Record<string, unknown>;
      const daImpostare: Record<string, unknown> = {};
      for (const campo of campi) {
        if (campo === CAMPO_CREA || campo === CAMPO_ELIMINA || campo === CAMPO_ORDINA) continue;
        if (!(campo in vista.campi)) continue;
        if (JSON.stringify(vista.campi[campo] ?? null) === JSON.stringify(correnti[campo] ?? null)) continue;
        daImpostare[campo] = vista.campi[campo];
      }
      if (Object.keys(daImpostare).length) {
        // Un fill/stroke DAVVERO nuovo (di un collaboratore) che ha la forma
        // di un pattern serializzato non si mette con `set`: arriverebbe morto
        // — nero — esattamente come l'eco. Si rivivifica prima, come fa il
        // caricamento di Fabric (`Object._fromObject` → enlivenPatterns).
        const daRivivere = ["fill", "stroke"].filter((campo) => {
          const v = daImpostare[campo] as { source?: unknown } | null | undefined;
          return Boolean(v && typeof v === "object" && v.source);
        });
        const applica = () => {
          gia.set(daImpostare as Partial<fabric.Object>);
          gia.setCoords();
        };
        if (daRivivere.length) {
          materializzazioniInVolo += 1;
          (fabric.util as unknown as {
            enlivenPatterns: (p: unknown[], cb: (vivi: unknown[]) => void) => void;
          }).enlivenPatterns(
            daRivivere.map((campo) => daImpostare[campo]),
            (vivi) => {
              materializzazioniInVolo -= 1;
              if (fermo) return;
              daRivivere.forEach((campo, i) => { daImpostare[campo] = vivi[i]; });
              applica();
              // Il pattern e' atterrato DOPO la fotografia del giro (stessa
              // lezione di 0f8dd158): la foto si aggiorna per QUESTO id solo,
              // altrimenti il diff successivo rispedirebbe il valore appena
              // ricevuto come gesto locale.
              if (foto && foto[id]) {
                foto = {
                  ...foto,
                  [id]: { campi: gia.toObject(JSON_KEYS) as Record<string, unknown>, indice: foto[id].indice },
                };
              }
              canvas.requestRenderAll();
              consolida();
            },
          );
        } else {
          applica();
        }
      }
      if (campi.has(CAMPO_ORDINA) && vista.ordine !== null) muoviAlPiano(canvas, gia, vista.ordine);
    }
    canvas.requestRenderAll();
  };

  const giro = async () => {
    if (fermo || inGiro) return;
    // Una scheda nascosta non è una presenza: il sondaggio tace.
    if (typeof document !== "undefined" && document.hidden) return;
    inGiro = true;
    try {
      giri += 1;
      // 1) i gesti locali diventano operazioni (solo a riscaldamento finito)
      if (me && !solaLettura && foto) {
        const adesso = fotografa(canvas, foto);
        const cambi = diffFoto(foto, adesso);
        if (cambi.length) {
          // ⚠️ La nascita pigra: un campo che cambia su un oggetto che la
          // storia non conosce (nato nel riscaldamento, o parte del documento
          // base) viaggia preceduto dal suo `crea`, altrimenti chi riceve non
          // ha niente da materializzare. Per chi l'oggetto ce l'ha già il
          // `crea` è innocuo: si applica solo a chi non lo vede.
          const nascite = new Set<string>();
          const completi: typeof cambi = [];
          for (const c of cambi) {
            if (c.campo === CAMPO_CREA) nascite.add(c.oggetto);
            else if (
              c.campo !== CAMPO_ELIMINA &&
              !nascite.has(c.oggetto) &&
              !stato.oggetti[c.oggetto]?.campi[CAMPO_CREA] &&
              adesso[c.oggetto]
            ) {
              completi.push({ oggetto: c.oggetto, campo: CAMPO_CREA, valore: adesso[c.oggetto].campi });
              nascite.add(c.oggetto);
            }
            completi.push(c);
          }
          const clock = prossimoClock(stato);
          const nuove = completi.map((c) => ({ id: nuovoIdOp(), autore: me as string, clock, ...c }));
          stato = fondiProgetto(stato, { operazioni: nuove, oggetti: {} });
          coda.push(...nuove);
          foto = adesso;
        }
      }
      // 2) la consegna: se fallisce la coda resta, e rimandare non duplica
      if (me && !solaLettura && coda.length) {
        const r = await fetch(via, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ops: coda.map((op) => ({
              id: op.id, clock: op.clock, oggetto: op.oggetto, campo: op.campo, valore: op.valore,
            })),
          }),
        });
        if (r.ok) coda = [];
        // Il server ha respinto ALLA FONTE: chi non può scrivere smette di
        // provarci — le sue operazioni non entreranno mai nella storia.
        else if (r.status === 403 || r.status === 404) { solaLettura = true; coda = []; }
      }
      // 3) la lettura: solo ciò che viene dopo il cursore, mai il disegno intero
      const r = await fetch(`${via}?after=${cursore}`);
      if (r.ok) {
        const { data } = (await r.json()) as {
          data: {
            ops: Array<OperazioneProgetto & { seq: number }>;
            cursore: number;
            presenti: PresenzaCollaboratore[];
            me: string;
          };
        };
        me ??= String(data.me ?? "");
        opzioni.onPresenti?.((data.presenti ?? []).filter((p) => p.userId !== data.me));
        const ricevute: OperazioneProgetto[] = (data.ops ?? []).map((op) => ({
          id: op.id, autore: op.autore, clock: op.clock,
          oggetto: op.oggetto, campo: op.campo, valore: op.valore,
        }));
        if (ricevute.length) {
          stato = fondiProgetto(stato, { operazioni: ricevute, oggetti: {} });
          if (foto) {
            applicaVincitori(ricevute);
            foto = fotografa(canvas, foto);
          } else {
            // Riscaldamento (voce 229): si tiene da parte SOLO ciò che è
            // arrivato dopo il salvataggio del json caricato — è l'unica
            // parte della storia che la fotografia non può già contenere.
            // Un'operazione SENZA `seq` non si può ordinare rispetto al
            // salvataggio: vale come «dopo», cioè si applica — al peggio è
            // il comportamento di prima, mai una sanatura sbagliata.
            const grezze = data.ops ?? [];
            for (let i = 0; i < grezze.length; i += 1) {
              if ((grezze[i].seq ?? Number.POSITIVE_INFINITY) > cursoreSalvato) {
                nuoveDopoIlSalvataggio.push(ricevute[i]);
              }
            }
          }
        }
        cursore = data.cursore ?? cursore;
      }
      // Il riscaldamento finisce quando il foglio ha caricato (o comunque al
      // quarto giro, per i progetti vuoti): da lì il diff misura solo i gesti.
      if (!foto && me) {
        const caricato = canvas.getObjects().some((o) => !eDiServizio(o));
        if ((giri >= 2 && caricato) || giri >= 4) {
          if (stato.operazioni.length) {
            // ── VOCE 229: le due memorie si riconciliano QUI ──────────────
            // Il json appena caricato riflette già tutta la storia fino a
            // `cursoreSalvato` (l'ha scritto un salvataggio consolidato):
            // riapplicarla sarebbe far vincere la memoria VECCHIA — è così
            // che un `elimina` perso rimaterializzava la foto cancellata, e
            // un cambio di campo perso tornava indietro. Si applica solo ciò
            // che è arrivato dopo il salvataggio.
            const suTela = new Set<string>();
            for (const o of canvas.getObjects()) {
              if (eDiServizio(o)) continue;
              const id = getEditorObjectId(o);
              if (id) suTela.add(id);
            }
            const fantasmi = fantasmiDaSanare(stato, nuoveDopoIlSalvataggio, suTela);
            if (fantasmi.length && !solaLettura) {
              // La sanatura: l'`elimina` perso si riemette adesso, con un
              // clock che batte tutto il visto — così convergono anche le
              // sessioni già aperte altrove, non solo questa. Rimandare non
              // duplica (id unico, ON CONFLICT DO NOTHING).
              const clock = prossimoClock(stato);
              const sanatura: OperazioneProgetto[] = fantasmi.map((oggetto) => ({
                id: nuovoIdOp(),
                autore: me as string,
                clock,
                oggetto,
                campo: CAMPO_ELIMINA,
                valore: true,
              }));
              // Prima nello stato, POI i vincitori: così un campo cambiato
              // dopo il salvataggio su un fantasma non lo rimaterializza —
              // `eVivo` lo vede già morto.
              stato = fondiProgetto(stato, { operazioni: sanatura, oggetti: {} });
              coda.push(...sanatura);
            }
            if (nuoveDopoIlSalvataggio.length) applicaVincitori(nuoveDopoIlSalvataggio);
          }
          foto = fotografa(canvas, {});
          nuoveDopoIlSalvataggio = [];
        }
      }
      consolida();
    } catch {
      // Rete caduta: coda e cursore restano com'erano, il prossimo giro riprova.
    } finally {
      inGiro = false;
    }
  };

  void giro();
  const orologio = setInterval(() => { void giro(); }, passo);
  return () => {
    fermo = true;
    clearInterval(orologio);
  };
};
