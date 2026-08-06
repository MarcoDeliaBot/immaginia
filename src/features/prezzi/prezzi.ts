// ─────────────────────────────────────────────────────────────────────────────
// I PREZZI, IN UN POSTO SOLO (30/7 — punto 7, decisione di Marco).
//
// ── PERCHÉ ESISTE QUESTO FILE ──
// Fino a oggi il prezzo di Immaginia **non era scritto da nessuna parte**: viveva
// solo dentro il checkout di Stripe. Chi arrivava sul sito non poteva sapere
// quanto costa senza cominciare a pagare — che è il modo più efficace di non
// vendere niente.
//
// E un prezzo scritto in tre posti diventa tre prezzi diversi al primo cambio.
// Qui c'è una volta sola; pagina, paywall e confronti lo leggono da qui.
//
// ── LA PROMOZIONE HA UNA FINE, E LA FINE È UN NUMERO ──
// «5,90 per i primi 500, poi 7,90». Senza una fine dichiarata, il prezzo di
// lancio *diventa* il prezzo, e alzarlo dopo sembra un rincaro. Con una fine
// scritta, chi entra a 5,90 sa di aver preso qualcosa — e lo **tiene per
// sempre**, che è ciò che rende sensato entrare subito invece che «più avanti».
//
// ── IL CONFRONTO CON CANVA USA I PREZZI ITALIANI ──
// Il listino in dollari (15 $/mese) porta a conclusioni sbagliate: il 30/7
// avevo scritto che 9,90 € era «metà di Canva», mentre in Italia Canva Pro
// costa **110 € l'anno** e 9,90 al mese ci avrebbe messi *sopra*. I numeri qui
// sono quelli che vede un cliente italiano.
// ─────────────────────────────────────────────────────────────────────────────

/** Il prezzo pieno, IVA inclusa. */
export const PREZZO_MESE = 7.9;
export const PREZZO_ANNO = 79;

/**
 * Ultra: il terzo piano (deciso con Marco il 2/8, numeri della sessione del
 * 31/7 — 100 GB e le canzoni con voce, 4,22 € di margine nel caso peggiore).
 *
 * L'annuale segue la stessa regola del Pro: dieci mesi pagati, due in regalo.
 */
export const PREZZO_ULTRA_MESE = 14.99;
export const PREZZO_ULTRA_ANNO = 149;

/**
 * ⚠️ **Né Pro né Ultra sono aperti.** Le chiavi Stripe non sono nelle variabili
 * di Vercel: oggi nessuno può pagare, quindi tutto il prodotto è gratuito.
 *
 * Questa costante NON è una decorazione: è ciò che impedisce alle pagine
 * pubbliche di vendere un abbonamento che non si può comprare. Chi mostra un
 * prezzo deve mostrare anche che è in arrivo — e quando i pagamenti si
 * accendono si cambia **questa riga**, non sei pagine.
 */
export const PIANI_A_PAGAMENTO_ATTIVI = false;

/** Il prezzo di lancio, e quanti posti ha. */
export const PREZZO_PROMO = 5.9;
export const POSTI_PROMO = 500;

/** Canva, listino **italiano** (verificato il 30/7 da Marco). */
export const CANVA_PRO_ANNO = 110;
export const CANVA_BUSINESS_ANNO = 170;

/** `7,90` — mai `7.9`: in italiano il separatore decimale è la virgola. */
export const euro = (v: number): string =>
  Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", ",").replace(/,00$/, "");

/**
 * Quanto si risparmia prendendo l'anno invece di dodici mesi.
 *
 * Si arrotonda **per difetto**: promettere due mesi e darne uno e mezzo è il
 * modo di trasformare uno sconto vero in una piccola bugia.
 */
export const mesiRegalati = (mese = PREZZO_MESE, anno = PREZZO_ANNO): number =>
  Math.floor((mese * 12 - anno) / mese);

/** Di quanto siamo sotto Canva, in percentuale intera. */
export const scontoSuCanva = (nostro = PREZZO_ANNO, loro = CANVA_PRO_ANNO): number =>
  loro > 0 ? Math.round(((loro - nostro) / loro) * 100) : 0;

/**
 * Lo stato della promozione.
 *
 * `presi` arriva da fuori — è un conto vero sul database, non un numero
 * inventato che scende da solo. Un contatore finto è la cosa che, scoperta,
 * costa più di quanto la fretta faccia guadagnare.
 */
export interface StatoPromo {
  attiva: boolean;
  rimasti: number;
  prezzo: number;
}

export const statoPromo = (presi: number, posti = POSTI_PROMO): StatoPromo => {
  const usati = Number.isFinite(presi) ? Math.max(0, Math.floor(presi)) : posti;
  const rimasti = Math.max(0, posti - usati);
  return {
    attiva: rimasti > 0,
    rimasti,
    // Finita la promozione il prezzo è quello pieno: la pagina non può
    // continuare a mostrare 5,90 a chi pagherebbe 7,90.
    prezzo: rimasti > 0 ? PREZZO_PROMO : PREZZO_MESE,
  };
};

/**
 * Cosa c'è nel Pro. Una riga per cosa, e nessuna che non sia vera.
 *
 * ── RISCRITTA IL 5/8, E IL MOTIVO VALE PIÙ DELL'ELENCO ──
 * Marco ha chiesto «cosa promettiamo?». Cercando nel codice DOVE qualcosa è
 * davvero riservato agli abbonati si trova **un punto solo** — i modelli
 * `isPro`, controllati in `projects.ts` con un 402 e in `templates-section.tsx`
 * — e quel punto **non era in questa lista**. Le sei righe che c'erano
 * vendevano cose che avevano già tutti, e due erano proprio false:
 *
 *  · «senza limite giornaliero» → un tetto giornaliero non è mai esistito.
 *    L'unico limite è 8 al minuto, e vale per chiunque: si prometteva di
 *    togliere un vincolo mai costruito.
 *  · «esportazione senza filigrana» → nessun paywall sul menu Scarica, e
 *    l'unica filigrana nel codice è `watermark-panel.tsx`, cioè lo STRUMENTO
 *    con cui l'utente ne mette una sua. Si vendeva la rimozione di una
 *    punizione che non abbiamo mai inflitto — e si smaschera in un clic.
 *  · «rimozione dello sfondo e Livelli Magici» → gratis, e `COSA_RESTA_GRATIS`
 *    lo dichiara trenta righe più sotto. Il listino si smentiva da solo.
 *
 * ⚠️ **«— in arrivo» NON È UN ORPELLO**: distingue ciò che il Pro dà OGGI da
 * ciò che è in lavorazione. Senza quel suffisso una promessa futura si legge
 * come una funzione presente, che è esattamente il difetto appena tolto.
 * Quando una di queste arriva, si toglie il suffisso — non si aggiunge una riga.
 *
 * ⚠️ **I NUMERI DEI BRAND KIT SONO SCRITTI A MANO, E NON È UNA SVISTA.** La
 * prima stesura importava `KIT_PER_PIANO` da `features/brand/brand-kit`, che è
 * la fonte vera. Misurato: **+1.245 byte** sul pacchetto iniziale dell'editor
 * (424.745 su 423.500, build rossa), perché quell'import trascina il listino
 * dentro un chunk condiviso che l'editor scarica pur non mostrando mai i
 * prezzi. È lo stesso fenomeno già pagato con l'icona del menu.
 *
 * I due posti restano quindi separati, e a legarli è
 * `tests/prezzi-verita.test.ts`: importa **entrambi** — cosa che un test può
 * fare, perché non finisce nel pacchetto — e diventa rosso se divergono. È la
 * stessa forma del controllo di parità fra i due cataloghi di icone.
 */
export const COSA_C_E_NEL_PRO = [
  "I modelli riservati agli abbonati: i più elaborati, quelli che non trovi nel catalogo libero",
  "Fino a 5 Brand Kit: un'identità per ogni marchio su cui lavori (con l'account gratuito ne hai uno)",
  "Le immagini che generi restano tue, invece di perdersi chiudendo la pagina — in arrivo",
  "Bacheche condivise con il tuo team, con ruoli e avvisi — in arrivo",
  "Studio Video completo: sottotitoli automatici, velocità, musica — in arrivo",
] as const;

/** Cosa aggiunge l'Ultra sopra il Pro. Solo ciò che il Pro non ha. */
export const COSA_C_E_NELL_ULTRA = [
  "Tutto quello che c'è nel Pro, senza eccezioni",
  "Fino a 15 Brand Kit: il massimo che il sistema consente, a chiunque",
  "Canzoni con voce: 30 al mese, più 10 di bonus se finisci le prime",
  "100 GB di spazio: circa centomila foto compresse",
  "Le novità in prova per primo, prima che escano per tutti",
] as const;

/**
 * Cosa resta gratis. Dirlo è la cosa che ci distingue davvero.
 *
 * ⚠️ Allungata il 2/8, e non per marketing: elencava quattro voci generiche
 * («l'editor», «i font») mentre **taceva le tre funzioni per cui la gente
 * compra Canva Pro** — togliere lo sfondo, ridimensionare, il Brand Kit — che
 * da noi sono gratis. La pagina di confronto le rivendicava riga per riga e
 * questa lista, due sezioni più sotto, sembrava smentirla.
 *
 * Ogni voce qui dentro corrisponde a una riga della tabella in
 * `/immaginia-vs-canva`: se una delle due cambia, l'altra va guardata.
 */
export const COSA_RESTA_GRATIS = [
  "L'editor completo, senza limiti di progetti",
  "Rimuovere lo sfondo dalle foto, quante volte vuoi",
  "Ridimensionare un disegno in tutti i formati",
  "Un Brand Kit: colori, font e logo sempre pronti",
  "Generare immagini con l'AI, fino a 8 al minuto",
  "Sottotitoli automatici ai video, con l'audio che non lascia il tuo computer",
  "Il Controllo qualità, che ti avvisa prima che tu stampi male",
  "Tutti i modelli e tutti i font, senza filigrana sull'esportazione",
  "Il profilo pubblico e la galleria della community",
] as const;
