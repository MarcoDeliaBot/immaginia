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
//
// ── VOCE 229 (seconda metà): LA TELA È UNA PAGINA, NON IL PROGETTO ──
// La stanza resta il progetto (permessi, registro, cursore), ma il canvas di
// Fabric mostra UNA pagina, e al cambio pagina non viene sostituito: gli
// cambiano il contenuto dentro. Un sondaggio cieco alla pagina faceva tre
// danni con una causa sola: rimaterializzava gli oggetti della pagina 1
// sulla pagina 2 («vivi ma assenti dalla tela» — la tela sbagliata),
// scambiava per fantasmi gli oggetti delle altre pagine (elimina VERI: una
// sessione aperta sulla pagina 1 se li vedeva sparire), e a ogni cambio
// pagina spediva elimina/crea falsi (diff fra fotografie di pagine diverse).
// Ora: le operazioni portano la pagina nella chiave (`p::<pagina>::<id>`),
// al cambio pagina la fotografia si RIFÀ (mai un diff attraverso il
// confine), le operazioni delle altre pagine si accantonano e si applicano
// entrando nella loro pagina, e sanatura e materializzazioni sono confinate
// alla pagina attiva. La prova: e2e/smoke-sondaggio-pagine.mjs.
// ─────────────────────────────────────────────────────────────────────────────

import { fabric } from "fabric";

import { JSON_KEYS } from "../serialization-keys";
import { campiInterazioneRemoti, recuperaInterazioneTesto } from "./text-interaction";
import { isGuide } from "./grid-guides";
import { findCanvasObjectById, getEditorObjectId } from "./object-id";
import {
  CAMPO_CREA,
  CAMPO_ELIMINA,
  CAMPO_ORDINA,
  PROGETTO_VUOTO,
  chiaveDiPagina,
  diffFoto,
  eVivo,
  fantasmiDaSanare,
  fondiProgetto,
  prossimoClock,
  spaccaChiave,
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

/** Di quale pagina parla la tela ADESSO (voce 229, seconda metà). */
export interface PaginaSondaggio {
  /** La pagina attiva: la sola di cui la fotografia può dire qualcosa. */
  attiva: string;
  /** La prima pagina: le operazioni vecchie, senza prefisso, sono sue. */
  prima: string;
  /**
   * Quante pagine ha il progetto ADESSO. Serve alla guardia sul veleno del
   * mondo vecchio (vedi `senzaVelenoDelMondoVecchio`): solo un progetto
   * MULTIPAGINA può avere in storia operazioni nude FALSE, scritte dal
   * sondaggio cieco alla pagina. Assente = 1, nessuna guardia.
   */
  pagine?: number;
}

export interface OpzioniSondaggio {
  /**
   * VOCE 248 — l'indirizzo delle due rotte (POST e GET). Assente = le rotte
   * dei membri (`/projects/:id/ops`); l'ospite passa la sua
   * (`/review/:token/ops`), dove l'identita' la scrive il server.
   */
  via?: string;
  /** VOCE 248 — il nome scelto dall'ospite, per la presenza effimera (mai nel registro). */
  nome?: string;
  /**
   * VOCE 248 — il server ha detto di no (403) o il gettone non vale piu'
   * (404): da qui in poi solo lettura, la coda locale NON si spedisce e non
   * si finge salvata. Chiamata UNA volta, al primo rifiuto: e' la cortesia
   * del banner — la sicurezza sta nel server, che rifiuta comunque.
   */
  onSolaLettura?: (motivo: "expired" | "forbidden") => void;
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
  /**
   * VOCE 229 (seconda metà) — di quale pagina parla la tela adesso. `null` =
   * la tela è in transizione fra due pagine (svuotata, o caricata a metà): il
   * giro salta, perché fotografarla produrrebbe elimina falsi per tutto.
   * Assente = canvas a pagina singola: chiavi nude, comportamento di prima.
   */
  pagina?: () => PaginaSondaggio | null;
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
 * già scritti sul server (padrone o membro). DENTRO la stanza però gli
 * oggetti vivono su una pagina (voce 229, seconda metà): la pagina viaggia
 * nella chiave delle operazioni, e la tela parla solo della pagina attiva.
 */
export const attaccaSondaggio = (
  canvas: fabric.Canvas,
  projectId: string,
  opzioni: OpzioniSondaggio = {},
): (() => void) => {
  const passo = opzioni.intervalloMs ?? 2500;
  const via = opzioni.via ?? `/api/collaboration/projects/${encodeURIComponent(projectId)}/ops`;
  const codaLettura = opzioni.nome ? `&nome=${encodeURIComponent(opzioni.nome)}` : "";
  /** Il primo rifiuto del server spegne la scrittura e avvisa; i seguenti tacciono. */
  const passaASolaLettura = (stato: number) => {
    if (solaLettura) return;
    solaLettura = true;
    coda = [];
    opzioni.onSolaLettura?.(stato === 404 ? "expired" : "forbidden");
  };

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
  let nuoveDopoIlSalvataggio: Array<{ op: OperazioneProgetto; seq: number }> = [];
  /** Le applicazioni asincrone (enliven) non ancora atterrate sulla tela. */
  let materializzazioniInVolo = 0;
  // ── VOCE 229 (seconda metà): la pagina ────────────────────────────────────
  const conPagine = Boolean(opzioni.pagina);
  /** La pagina di cui parlano tela e fotografia in questo momento. */
  let pagina = "";
  /** La prima pagina del progetto: la storia vecchia senza prefisso è sua. */
  let prima = "";
  /** Il progetto ha più di una pagina: solo lì il mondo vecchio può mentire. */
  let piuPagine = false;
  /**
   * Le operazioni delle ALTRE pagine, arrivate mentre la tela mostrava
   * questa: si accantonano col loro `seq` e si applicano entrando nella loro
   * pagina. Finché una pendente non è atterrata, il cursore consolidato non
   * la supera: il salvataggio scriverebbe «rifletto la storia fino a N» su
   * pagine che quelle operazioni non le hanno mai viste, e alla riapertura
   * il cancello le butterebbe via.
   */
  const pendenti = new Map<string, Array<{ op: OperazioneProgetto; seq: number }>>();
  /** La chiave con cui un gesto locale viaggia: porta la pagina attiva. */
  const chiave = (id: string) => (conPagine ? chiaveDiPagina(pagina, id) : id);
  /** La pagina di una chiave; quelle vecchie, senza prefisso, sono della prima. */
  const paginaDi = (k: string) => spaccaChiave(k).pagina ?? prima;
  // La pagina può cambiare DURANTE fetch/enliven, prima del prossimo giro.
  const paginaPronta = () => !conPagine || opzioni.pagina?.()?.attiva === pagina;

  /** Registra anche i gesti compiuti mentre una risposta era in volo. */
  const raccogliGesti = () => {
    if (fermo || !me || solaLettura || !foto || !paginaPronta()) return;
    const adesso = fotografa(canvas, foto);
    const cambi = diffFoto(foto, adesso);
    if (!cambi.length) return;
    // Un oggetto del documento base può non avere ancora una nascita nella
    // storia. La stessa regola vale prima dell'invio e al ritorno della rete.
    const nascite = new Set<string>();
    const completi: Array<{ oggetto: string; campo: string; valore: unknown }> = [];
    for (const c of cambi) {
      const k = chiave(c.oggetto);
      if (c.campo === CAMPO_CREA) nascite.add(k);
      else if (
        c.campo !== CAMPO_ELIMINA &&
        !nascite.has(k) &&
        !stato.oggetti[k]?.campi[CAMPO_CREA] &&
        adesso[c.oggetto]
      ) {
        completi.push({ oggetto: k, campo: CAMPO_CREA, valore: adesso[c.oggetto].campi });
        nascite.add(k);
      }
      completi.push({ oggetto: k, campo: c.campo, valore: c.valore });
    }
    const clock = prossimoClock(stato);
    const nuove = completi.map((c) => ({ id: nuovoIdOp(), autore: me as string, clock, ...c }));
    stato = fondiProgetto(stato, { operazioni: nuove, oggetti: {} });
    coda.push(...nuove);
    foto = adesso;
  };

  const consolida = () => {
    if (fermo || !foto || !paginaPronta() || materializzazioniInVolo > 0) return;
    // Un cursore in difetto è innocuo; uno oltre le pendenti mentirebbe.
    let tetto = cursore;
    for (const lista of pendenti.values()) {
      for (const { seq } of lista) if (seq - 1 < tetto) tetto = seq - 1;
    }
    opzioni.onCursoreConsolidato?.(tetto);
  };

  /**
   * Divide le operazioni fra la pagina attiva (da applicare ORA, come
   * sempre) e le altre (accantonate in `pendenti` fino all'ingresso nella
   * loro pagina). Senza pagine tutto è «mio», il comportamento di prima.
   */
  const smista = (
    coppie: ReadonlyArray<{ op: OperazioneProgetto; seq: number }>,
  ): OperazioneProgetto[] => {
    if (!conPagine) return coppie.map((c) => c.op);
    const mie: OperazioneProgetto[] = [];
    for (const coppia of coppie) {
      const dove = paginaDi(coppia.op.oggetto);
      if (dove === pagina && paginaPronta()) {
        mie.push(coppia.op);
      } else {
        const lista = pendenti.get(dove) ?? [];
        lista.push(coppia);
        pendenti.set(dove, lista);
      }
    }
    return mie;
  };

  /**
   * Un'applicazione asincrona atterrata quando la tela era già un'altra
   * pagina non si butta: i suoi campi ripartono dalle pendenti della SUA
   * pagina, come operazioni sintetiche che copiano il registro dello stato
   * (id nuovo, mai fuse nello stato: servono solo a riprovare l'atterraggio
   * al prossimo ingresso in quella pagina).
   */
  const rimandaAllaPagina = (dove: string, k: string, campi: Iterable<string>) => {
    const lista = pendenti.get(dove) ?? [];
    for (const campo of campi) {
      const registro = stato.oggetti[k]?.campi[campo];
      lista.push({
        op: {
          id: nuovoIdOp(),
          autore: registro?.autore ?? "",
          clock: registro?.clock ?? 0,
          oggetto: k,
          campo,
          valore: registro?.valore ?? null,
        },
        seq: cursore,
      });
    }
    pendenti.set(dove, lista);
  };

  /** Gli id sulla tela, nudi e con la chiave della pagina attiva. */
  const idSuTela = (): Set<string> => {
    const suTela = new Set<string>();
    for (const o of canvas.getObjects()) {
      if (eDiServizio(o)) continue;
      const id = getEditorObjectId(o);
      if (!id) continue;
      suTela.add(id);
      if (conPagine) suTela.add(chiaveDiPagina(pagina, id));
    }
    return suTela;
  };

  /**
   * La sanatura: l'`elimina` perso si riemette adesso, con un clock che
   * batte tutto il visto — così convergono anche le sessioni già aperte
   * altrove, non solo questa. Rimandare non duplica (id unico, ON CONFLICT
   * DO NOTHING). Prima nello stato, POI i vincitori: così un campo cambiato
   * dopo il salvataggio su un fantasma non lo rimaterializza — `eVivo` lo
   * vede già morto.
   */
  const sana = (fantasmi: readonly string[]) => {
    if (!fantasmi.length || solaLettura || !me) return;
    const clock = prossimoClock(stato);
    const sanatura: OperazioneProgetto[] = fantasmi.map((oggetto) => ({
      id: nuovoIdOp(),
      autore: me as string,
      clock,
      oggetto,
      campo: CAMPO_ELIMINA,
      valore: true,
    }));
    stato = fondiProgetto(stato, { operazioni: sanatura, oggetti: {} });
    coda.push(...sanatura);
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
      // La chiave può portare la pagina; sulla tela vive l'id nudo.
      const idTela = conPagine ? spaccaChiave(id).oggetto : id;
      const gia = findCanvasObjectById(canvas, idTela);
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
          objectId: idTela,
        };
        // Il confine è asincrono: la tela di quando l'oggetto ATTERRA può
        // essere un'altra pagina — in quel caso non si aggiunge qui.
        const paginaDelVincitore = pagina;
        materializzazioniInVolo += 1;
        void enliveniSenzaCongelare([seriale])
          .then((nati) => {
            const nato = nati[0] as fabric.Object | undefined;
            if (!nato || fermo) return;
            if (!paginaPronta() || pagina !== paginaDelVincitore) {
              rimandaAllaPagina(paginaDelVincitore, id, campi);
              return;
            }
            raccogliGesti();
            // La vita e i campi possono essere cambiati mentre Fabric
            // caricava l'oggetto: un risultato vecchio non deve resuscitarlo
            // né duplicare un oggetto già materializzato da un'altra risposta.
            const attuale = vistaOggetto(stato, id);
            if (!attuale || findCanvasObjectById(canvas, idTela)) return;
            const serialeAttuale = {
              ...(typeof attuale.base === "object" && attuale.base ? attuale.base : {}),
              ...attuale.campi,
              objectId: idTela,
            };
            if (JSON.stringify(serialeAttuale) !== JSON.stringify(seriale)) {
              applicaVincitori(ricevute.filter((op) => op.oggetto === id));
              return;
            }
            (nato as unknown as { objectId: string }).objectId = idTela;
            canvas.add(nato);
            if (attuale.ordine !== null) muoviAlPiano(canvas, nato, attuale.ordine);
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
                  [idTela]: { campi: nato.toObject(JSON_KEYS) as Record<string, unknown>, indice },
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
      // Una vecchia sessione può rispedire lo stato temporaneo di digitazione.
      // La stessa sanatura del caricamento vale anche per i campi in arrivo.
      const fotografiaRemota = { ...correnti, ...vista.campi };
      const interazione = recuperaInterazioneTesto(fotografiaRemota);
      const daImpostare: Record<string, unknown> = {};
      for (const campo of campi) {
        if (campo === CAMPO_CREA || campo === CAMPO_ELIMINA || campo === CAMPO_ORDINA) continue;
        if (!(campo in vista.campi)) continue;
        if (JSON.stringify(interazione[campo] ?? null) === JSON.stringify(correnti[campo] ?? null)) continue;
        daImpostare[campo] = interazione[campo];
      }
      // Le due proprietà possono arrivare in lotti distinti: quando la firma
      // è completa ripristina anche l'altra metà, già presente sulla tela.
      for (const campo of ["selectable", "hasControls"]) {
        if (interazione[campo] !== fotografiaRemota[campo]) {
          daImpostare[campo] = interazione[campo];
        }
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
          gia.set(campiInterazioneRemoti(gia, daImpostare) as Partial<fabric.Object>);
          gia.setCoords();
        };
        if (daRivivere.length) {
          const paginaDelCampo = pagina;
          let sincrono = true;
          materializzazioniInVolo += 1;
          (fabric.util as unknown as {
            enlivenPatterns: (p: unknown[], cb: (vivi: unknown[]) => void) => void;
          }).enlivenPatterns(
            daRivivere.map((campo) => daImpostare[campo]),
            (vivi) => {
              materializzazioniInVolo -= 1;
              if (fermo) return;
              // Il pattern e' atterrato su un'altra pagina: `gia` non e' piu'
              // sulla tela — i campi ripartono dalle pendenti della sua.
              if (!paginaPronta() || pagina !== paginaDelCampo) {
                rimandaAllaPagina(paginaDelCampo, id, campi);
                consolida();
                return;
              }
              // Una callback sincrona è ancora dentro l'applicazione del
              // lotto remoto. Solo dopo un'attesa possono esserci nuovi gesti.
              if (!sincrono) raccogliGesti();
              const attuale = vistaOggetto(stato, id);
              if (!attuale || findCanvasObjectById(canvas, idTela) !== gia) {
                consolida();
                return;
              }
              daRivivere.forEach((campo, i) => { daImpostare[campo] = vivi[i]; });
              for (const campo of Object.keys(daImpostare)) {
                if (JSON.stringify(attuale.campi[campo]) !== JSON.stringify(vista.campi[campo])) {
                  delete daImpostare[campo];
                }
              }
              applica();
              // Il pattern e' atterrato DOPO la fotografia del giro (stessa
              // lezione di 0f8dd158): la foto si aggiorna per QUESTO id solo,
              // altrimenti il diff successivo rispedirebbe il valore appena
              // ricevuto come gesto locale.
              if (foto && foto[idTela]) {
                foto = {
                  ...foto,
                  [idTela]: { campi: gia.toObject(JSON_KEYS) as Record<string, unknown>, indice: foto[idTela].indice },
                };
              }
              canvas.requestRenderAll();
              consolida();
            },
          );
          sincrono = false;
        } else {
          applica();
        }
      }
      if (campi.has(CAMPO_ORDINA) && vista.ordine !== null) muoviAlPiano(canvas, gia, vista.ordine);
    }
    canvas.requestRenderAll();
  };

  /**
   * VOCE 229 (revisione 26/8) — IL VELENO DEL MONDO VECCHIO NON BATTE IL JSON.
   * Le storie scritte prima delle chiavi di pagina possono contenere
   * operazioni FALSE: il sondaggio cieco alla pagina spediva `elimina` per
   * tutta la pagina 1 e `crea` nudi per la 2 a ogni cambio pagina (il difetto
   * curato da questa voce — ma quelle operazioni RESTANO nel registro, e con
   * un segnalibro assente o più vecchio di loro sembrano collaborazione
   * fresca: si applicavano, e cancellavano il contenuto per davvero). In un
   * progetto MULTIPAGINA una chiave nuda è ambigua per costruzione: alla
   * riconciliazione (riscaldamento e ingresso pagina) non le si lascia
   * contraddire il foglio appena caricato — un `elimina` nudo non porta via
   * un oggetto che il json dichiara vivo, un'operazione nuda non materializza
   * un oggetto che il json non ha. A pagina singola il veleno non può
   * esistere (nessun'altra pagina con cui confondersi): tutto passa, come
   * prima. Le chiavi col prefisso (mondo nuovo) passano SEMPRE: il canale
   * legittimo resta aperto. La prova: tests/storia-avvelenata.test.ts.
   * Fuori dalla riconciliazione la guardia NON si applica: a metà sessione
   * un `elimina` nudo può essere la sanatura di un'altra sessione, e deve
   * arrivare (è il modo in cui i fantasmi spariscono anche altrove).
   */
  const senzaVelenoDelMondoVecchio = (
    ops: readonly OperazioneProgetto[],
  ): OperazioneProgetto[] => {
    if (!conPagine || !piuPagine) return [...ops];
    const suTela = idSuTela();
    return ops.filter((op) => {
      if (spaccaChiave(op.oggetto).pagina !== null) return true;
      // ⚠️ Anche un campo qualunque (o il `crea` stesso) farebbe passare
      // l'oggetto da `applicaVincitori`, che consulta lo stato COMPLESSIVO:
      // se lì un elimina avvelenato lo dice morto, verrebbe rimosso lo
      // stesso. Un oggetto nudo che lo stato dice morto non si tocca affatto.
      return (
        suTela.has(op.oggetto) &&
        op.campo !== CAMPO_ELIMINA &&
        eVivo(stato, op.oggetto)
      );
    });
  };

  /**
   * L'ingresso in una pagina, al cambio — MAI un diff attraverso il confine:
   * la fotografia della pagina di prima non parla di questa tela. Qui si
   * rifanno, ristrette alla pagina in cui si entra, le due cose che il
   * riscaldamento fa all'apertura: la sanatura dei suoi fantasmi (il foglio
   * appena caricato è più recente di tutta la storia che ha già visto — un
   * oggetto vivo solo per quella storia è un `elimina` perso) e
   * l'applicazione delle operazioni accantonate mentre la tela era altrove.
   */
  const entraNellaPagina = () => {
    const arrivo = pendenti.get(pagina) ?? [];
    pendenti.delete(pagina);
    const arretrate = senzaVelenoDelMondoVecchio(arrivo.map((c) => c.op));
    sana(fantasmiDaSanare(stato, arretrate, idSuTela(), (k) => paginaDi(k) === pagina));
    if (arretrate.length) applicaVincitori(arretrate);
    foto = fotografa(canvas, {});
  };

  const giro = async () => {
    if (fermo || inGiro) return;
    // Una scheda nascosta non è una presenza: il sondaggio tace.
    if (typeof document !== "undefined" && document.hidden) return;
    // La tela sta cambiando pagina: in questo istante non parla di NESSUNA
    // pagina (svuotata, o caricata a metà) — fotografarla produrrebbe
    // elimina falsi per tutto. Il giro salta e si riprova al prossimo.
    const posizione = conPagine ? opzioni.pagina!() : null;
    if (conPagine && !posizione) return;
    inGiro = true;
    try {
      giri += 1;
      if (posizione) {
        prima = posizione.prima;
        piuPagine = (posizione.pagine ?? 1) > 1;
        if (!foto) {
          // Riscaldamento: la pagina si insegue e basta — la riconciliazione
          // farà i conti con quella attiva alla prima fotografia.
          pagina = posizione.attiva;
        } else if (pagina !== posizione.attiva) {
          pagina = posizione.attiva;
          entraNellaPagina();
        }
      }
      // 1) i gesti locali diventano operazioni (solo a riscaldamento finito)
      raccogliGesti();
      // 2) la consegna: se fallisce la coda resta, e rimandare non duplica
      if (me && !solaLettura && coda.length) {
        const inviate = new Set(coda.map((op) => op.id));
        const r = await fetch(via, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ops: coda.map((op) => ({
              id: op.id, clock: op.clock, oggetto: op.oggetto, campo: op.campo, valore: op.valore,
            })),
          }),
        });
        if (fermo) return;
        // Una callback asincrona può avere raccolto altri gesti durante POST.
        // Si tolgono solo le operazioni appartenenti a questa richiesta.
        if (r.ok) coda = coda.filter((op) => !inviate.has(op.id));
        // Il server ha respinto ALLA FONTE: chi non può scrivere smette di
        // provarci — le sue operazioni non entreranno mai nella storia.
        else if (r.status === 403 || r.status === 404) passaASolaLettura(r.status);
      }
      // 3) la lettura: solo ciò che viene dopo il cursore, mai il disegno intero
      const r = await fetch(`${via}?after=${cursore}${codaLettura}`);
      // VOCE 248: anche la LETTURA puo' dire che il gettone non vale piu'
      // (revoca a caldo, declassamento): l'ospite lo sa entro un giro.
      if (r.status === 403 || r.status === 404) passaASolaLettura(r.status);
      if (r.ok) {
        const { data } = (await r.json()) as {
          data: {
            ops: Array<OperazioneProgetto & { seq: number }>;
            cursore: number;
            presenti: PresenzaCollaboratore[];
            me: string;
          };
        };
        if (fermo) return;
        // Prima di applicare l'eco, registra i gesti più recenti. Una foto
        // scattata solo DOPO l'applicazione perderebbe sia il gesto sia la
        // possibilità di rilevarlo al giro seguente. Non si filtrano gli
        // autori: un'altra sessione dello stesso account deve restare visibile.
        raccogliGesti();
        me ??= String(data.me ?? "");
        opzioni.onPresenti?.((data.presenti ?? []).filter((p) => p.userId !== data.me));
        const grezze = data.ops ?? [];
        const ricevute: OperazioneProgetto[] = grezze.map((op) => ({
          id: op.id, autore: op.autore, clock: op.clock,
          oggetto: op.oggetto, campo: op.campo, valore: op.valore,
        }));
        if (ricevute.length) {
          stato = fondiProgetto(stato, { operazioni: ricevute, oggetti: {} });
          // Un'operazione SENZA `seq` non si può ordinare rispetto al
          // salvataggio: vale come «dopo», cioè si applica — al peggio è
          // il comportamento di prima, mai una sanatura sbagliata.
          const coppie = ricevute.map((op, i) => ({
            op,
            seq: typeof grezze[i]?.seq === "number" ? grezze[i].seq : Number.POSITIVE_INFINITY,
          }));
          if (foto) {
            // Le operazioni delle altre pagine si accantonano (`smista`);
            // quelle della pagina attiva si applicano subito, come sempre.
            const mie = smista(coppie);
            if (mie.length) {
              applicaVincitori(mie);
              foto = fotografa(canvas, foto);
            }
          } else {
            // Riscaldamento (voce 229): si tiene da parte SOLO ciò che è
            // arrivato dopo il salvataggio del json caricato — è l'unica
            // parte della storia che la fotografia non può già contenere.
            for (const coppia of coppie) {
              if (coppia.seq > cursoreSalvato) nuoveDopoIlSalvataggio.push(coppia);
            }
          }
        }
        cursore = data.cursore ?? cursore;
      }
      // Il riscaldamento finisce quando il foglio ha caricato (o comunque al
      // quarto giro, per i progetti vuoti): da lì il diff misura solo i gesti.
      if (!foto && me && paginaPronta()) {
        const caricato = canvas.getObjects().some((o) => !eDiServizio(o));
        if ((giri >= 2 && caricato) || giri >= 4) {
          if (stato.operazioni.length) {
            // ── VOCE 229: le due memorie si riconciliano QUI ──────────────
            // Il json appena caricato riflette già tutta la storia fino a
            // `cursoreSalvato` (l'ha scritto un salvataggio consolidato):
            // riapplicarla sarebbe far vincere la memoria VECCHIA — è così
            // che un `elimina` perso rimaterializzava la foto cancellata, e
            // un cambio di campo perso tornava indietro. Si applica solo ciò
            // che è arrivato dopo il salvataggio — e SOLO della pagina che
            // la tela mostra: il resto aspetta nelle pendenti (seconda metà).
            const mie = senzaVelenoDelMondoVecchio(smista(nuoveDopoIlSalvataggio));
            sana(
              fantasmiDaSanare(
                stato,
                mie,
                idSuTela(),
                conPagine ? (k) => paginaDi(k) === pagina : undefined,
              ),
            );
            if (mie.length) applicaVincitori(mie);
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
