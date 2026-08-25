// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA PUBBLICA DEI LAVORI: DERIVATA, MAI SCRITTA (25/8)
//
// Il 29/7 la release 49 è costata un riallineamento intero perché la roadmap
// pubblica prometteva come future sei cose già consegnate: una pagina scritta
// a mano mente entro una settimana. Qui il contenuto si RICAVA da ROADMAP.md,
// passando dalla stessa macchina che genera docs/DOVE-SIAMO.md
// (`costruisciLista` in scripts/genera-lista.mjs): è lei che conosce la
// grammatica degli stati, e riscriverla sarebbe una seconda verità.
//
// ⚠️ IL FILTRO È CODICE, NON BUON SENSO. `filtraVociPubblicabili` è una
// funzione pura con le sue prove (scripts/test-lavori-pubblici.mjs): dato
// l'elenco delle voci restituisce ciò che si può pubblicare e, per ogni voce
// esclusa, il motivo. La regola l'ha approvata Marco e non è negoziabile:
//   · CI VA: consegnato con la data; in lavorazione come capacità (mai come
//     promessa datata); i difetti riparati; ciò che verrà, senza date.
//   · NON CI VA: difetti di sicurezza APERTI (una falla su una pagina
//     pubblica è un invito); nomi di persone e agenti, rami, hash; dati
//     economici; infrastruttura; fallimenti interni; voci bloccate da una
//     decisione (dicono al mondo che cosa non è stato deciso).
// ─────────────────────────────────────────────────────────────────────────────

import { costruisciLista } from "./genera-lista.mjs";

// La data passata a costruisciLista finisce solo nell'intestazione del testo
// intermedio, che qui non viene pubblicata: una costante la rende riproducibile.
const DATA_NEUTRA = "0000-00-00";

/** Toglie dal titolo ciò che è sintassi interna, non contenuto. */
export const pulisciTitolo = (titolo) =>
  String(titolo)
    // le note in corsivo della graduatoria: «— *riaperta il 13/8*», «*(nota)*»
    .replace(/\s*[—-]\s*\*[^*]*\*?\s*$/u, "")
    .replace(/\*\([^)]*\)\*/g, "")
    .replace(/[*_~`]/g, "")
    // le icone di stato o di tipo in testa («🟡 La dashboard…») sono grammatica
    // della coda, non contenuto
    .replace(/^[\p{Extended_Pictographic}️\s]+/u, "")
    .replace(/\s+/g, " ")
    .trim();

/** Gli ID veri della coda: numerici (25b), lettera-numero (L3, L7-L9), esterni
 *  (X13). Una riga «completata» il cui ID non ha questa forma è una voce di
 *  DIARIO — un racconto di giornata, scritto per chi lavora qui — e il diario
 *  non si pubblica. */
export const ID_DI_CODA = /^(?:\d+[a-z]?|L\d+[a-z]?(?:-L\d+)?|X\d+)$/;

/** «Chiusa il 24/8» → «2026-08-24». Se la prova non porta una data, null. */
export const dataDallaProva = (prova) => {
  const m = String(prova).match(/chius[aoe].{0,40}?(\d{1,2})\/(\d{1,2})/iu)
    ?? String(prova).match(/\b(\d{1,2})\/(\d{1,2})\b/u);
  if (!m) return null;
  const [giorno, mese] = [Number(m[1]), Number(m[2])];
  if (mese < 1 || mese > 12 || giorno < 1 || giorno > 31) return null;
  return `2026-${String(mese).padStart(2, "0")}-${String(giorno).padStart(2, "0")}`;
};

/**
 * Estrae le voci dalla STESSA lista che genera docs/DOVE-SIAMO.md.
 * Si legge l'uscita di `costruisciLista`, non ROADMAP.md direttamente:
 * così gli stati (parziale, bloccata, in lavorazione) restano decisi in un
 * posto solo, con le sue guardie già attive.
 */
export const estraiVoci = (roadmap) => {
  const { testo } = costruisciLista(roadmap, DATA_NEUTRA);
  const attive = [...testo.matchAll(
    /^\| \*\*\d+\*\* \| \S+ \*\*([A-ZÀ ]+)\*\* \| ([^|]+) \| \*\*([^|]+)\*\* \| \*\*([^|]+)\*\* \| ([^|]+) \|$/gm,
  )].map((m) => ({
    id: m[3].trim(),
    stato: m[1].trim(),
    chi: m[2].trim(),
    titolo: pulisciTitolo(m[4]),
    contesto: m[5].trim(),
  }));
  const completate = [...testo.matchAll(
    /^\| ✅ \*\*COMPLETATA\*\* \| \*\*([^|]+)\*\* \| \*\*([^|]+)\*\* \| ([^|]+) \|$/gm,
  )].map((m) => ({
    id: m[1].trim(),
    titolo: pulisciTitolo(m[2]),
    prova: m[3].trim(),
    data: dataDallaProva(m[3]),
  }));
  if (!attive.length || !completate.length) {
    throw new Error("estraiVoci: la lista intermedia non ha la forma attesa");
  }
  return { attive, completate };
};

// ── I SEGNALI DEL FILTRO ─────────────────────────────────────────────────────
// Ogni segnale è un motivo di esclusione. La direzione dell'errore è scelta:
// meglio NON pubblicare una voce pubblicabile che pubblicare una riservata.
export const SEGNALI = {
  // Un difetto di sicurezza si riconosce dal lessico della voce: chiavi,
  // ruoli, permessi mancanti. Vale solo per le voci NON consegnate: un
  // difetto riparato si pubblica (un registro che ammette costruisce fiducia).
  sicurezza:
    /(sicurezz|vulnerab|falla|exploit|senza (essere )?amministratore|senza controllo|controllo di ruolo|permess[oi]|privilegi|\btoken\b|chiav[ei]|credenzial|password|iniezion|\bcsrf\b|\bxss\b|\bssrf\b)/iu,
  // Nomi di persone e di agenti. Mai su una pagina pubblica.
  persone: /\b(marco|delia|zcode|qwen|claude|codex|gemini|copilot)\b/iu,
  // Dati economici: costi, fornitori a consumo, clienti paganti.
  economia:
    /(€|\beuro\b|\bcost[oi]\b|prezz|stripe|\bneon\b|margin[ei]|fattur|incass|pagant|pareggio|\bbudget\b|abbonament|\bspes[ae]\b|paywall|\bcredit[oi]\b)/iu,
  // Infrastruttura: file, percorsi, servizi, endpoint, porte.
  infrastruttura:
    /(\/home\/|[A-Za-z0-9_-]+\.(mjs|tsx?|yml|css|json|html|sql)\b|vercel|github|plesk|cloudflare|serverplan|uploadthing|replicate|openrouter|search console|localhost|\/api\/|\bmcp\b|\bn8n\b|\bsmtp\b|database|\bdb\b|drizzle|\bendpoint\b|\bsse\b|\boauth\b|\bdomini[oi]\b|\bstorage\b|\bcron\w*|\bsecret\w*|telemetria|entitlement|lato server|\bnode\b|\bv8\b)/iu,
  // Lavoro interno (prove, cancelli, refactoring): vero, ma non è prodotto.
  interno:
    /(\bprov[ae]\b|\bprovat[oaie]\b|\bsuite\b|playwright|\be2e\b|\bgate\b|\bcancell[oi]\b|refactor|\bsplit\b|typescript|\blint\b|typecheck|idratazion|\bcommit\b|\bpush\b|\bdeploy\b|\bram[oi]\b|\bbranch\b|\bmerge\b|\bmigrazion[ei]\b|graduatoria|roadmap|lavagna|\bworktree\b|censimento|\bcoda\b|\bdiario\b|\bvoci\b|\bdebito\b|\bsond[ae]\b|\blent[ei]\b|\bconsegn\w*\b|(?:in|di) produzione|nel codice|\bautomazione\b|lavoro automatico|gira a vuoto|questo computer)/iu,
  // Hash di commit (almeno una cifra, per non catturare parole vere).
  hash: /\b(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b/u,
  // Una voce che aspetta una decisione o un legale dice al mondo che cosa
  // non è stato ancora deciso: non si pubblica.
  decisione: /(decisione d[ei]|\blegale\b|avvocat|da decidere|non (è|e') (stato )?deciso)/iu,
  // Governo interno dei poteri e della spesa: chi regala quota, chi sospende.
  governo: /(regalare quota|potere di spesa|superuser)/iu,
  // Una voce chiusa senza consegnare niente (doppione, annullata) non è una
  // consegna: pubblicarla direbbe «fatto» su una cosa che non esiste.
  // ⚠️ Misurato sulla voce 104, chiusa il 10/8 COME DOPPIONE.
  nonConsegnata: /(doppione|annullat[ao]|ritirat[ao]|non riproducibil)/iu,
};

/** Il primo segnale che scatta su `testo`, o null se nessuno. */
export const motivoEsclusione = (testo, segnali) => {
  for (const nome of segnali) {
    if (SEGNALI[nome].test(testo)) return nome;
  }
  return null;
};

/**
 * Il filtro approvato da Marco, come funzione pura.
 * Ingresso: l'uscita di `estraiVoci`. Uscita: le tre liste pubblicabili e
 * l'elenco motivato delle escluse. Nessun accesso a disco, nessuna data letta
 * dall'orologio: stesso ingresso, stessa uscita.
 */
export const filtraVociPubblicabili = ({ attive, completate }) => {
  const escluse = [];
  const scarta = (voce, motivo) => escluse.push({ id: voce.id, motivo });

  const consegnate = [];
  for (const voce of completate) {
    if (!ID_DI_CODA.test(voce.id)) { scarta(voce, "diario"); continue; }
    // La prova non si pubblica, ma dice se la chiusura ha consegnato qualcosa:
    // una voce chiusa come doppione non è una consegna (la 104, 10/8).
    if (SEGNALI.nonConsegnata.test(voce.prova ?? "")) { scarta(voce, "nonConsegnata"); continue; }
    // Per una consegnata si pubblica il TITOLO: è quello a dover essere pulito.
    const motivo = motivoEsclusione(voce.titolo, [
      "persone", "economia", "infrastruttura", "interno", "hash",
    ]);
    if (motivo) { scarta(voce, motivo); continue; }
    consegnate.push({ id: voce.id, titolo: voce.titolo, data: voce.data });
  }

  const inLavorazione = [];
  const inArrivo = [];
  for (const voce of attive) {
    // ⛔ Una voce bloccata aspetta una decisione, un dato o un servizio:
    // pubblicarla direbbe al mondo che cosa manca. Fuori per stato.
    if (voce.stato === "BLOCCATA") { scarta(voce, "bloccata"); continue; }
    // Il contesto (il prossimo passo) entra nel giudizio ma NON nel testo
    // pubblicato: un motivo di esclusione può stare anche lì.
    const giudicabile = `${voce.titolo} ${voce.contesto}`;
    const motivo = motivoEsclusione(voce.titolo, ["governo"]) ??
      motivoEsclusione(giudicabile, [
        "sicurezza", "decisione", "persone", "economia", "infrastruttura", "interno", "hash",
      ]);
    if (motivo) { scarta(voce, motivo); continue; }
    const pubblica = { id: voce.id, titolo: voce.titolo };
    if (voce.stato === "NON INIZIATA") inArrivo.push(pubblica);
    else inLavorazione.push(pubblica); // PARZIALE e IN LAVORAZIONE
  }

  return { consegnate, inLavorazione, inArrivo, escluse };
};
