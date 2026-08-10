// ─────────────────────────────────────────────────────────────────────────────
// LA CAPACITÀ NON È UN TETTO FISSO: CRESCE CON CHI PAGA (10/8)
//
// ── IL DIFETTO CHE QUESTO FILE CHIUDE ──
// Il limite globale era **8 GiB per tutto il prodotto**, e il Pro ne vende 25 a
// testa. Misurato: il primo cliente Pro veniva rifiutato al **32% della sua
// quota**, e nemmeno con il messaggio giusto — il controllo globale viene prima
// di quello personale, quindi il ramo «hai finito il TUO spazio» era
// **irraggiungibile** per Pro e Ultra. Clienti che i tetti reggevano: zero.
//
// ── IL MODELLO, DECISO DA MARCO IL 10/8 ──
// Gli 8 GiB restano, ma cambiano significato: non sono più il tetto del
// prodotto, sono il **bacino operativo del piano gratuito**. Sopra quello, ogni
// abbonamento attivo porta con sé la capacità che gli è stata venduta:
//
//     capacità = bacino gratuito + Σ (spazio del piano di ogni abbonato attivo)
//
// Il fondamento è che R2 non ha un limite di bucket e fattura **lo spazio
// davvero occupato**, non quello disponibile: un tetto fisso non risparmiava
// niente, bloccava e basta.
//
// ── ⚠️ SI DERIVA, NON SI ACCUMULA ──
// La capacità impegnata si **ricalcola** dagli abbonamenti attivi a ogni
// lettura. Non esiste nessun contatore da incrementare quando qualcuno compra e
// da decrementare quando disdice: un contatore così sbaglia al primo evento
// riconsegnato da Stripe, al primo cambio di piano, al primo rimborso — e
// quando sbaglia nessuno sa di quanto. Derivandola, **rinnovi, passaggi di
// piano, cancellazioni e rimborsi la muovono da soli**, perché muovono la riga
// dell'abbonamento; e non c'è nessun modo di contare due volte la stessa
// persona, perché si contano le persone, non gli eventi.
//
// ⚠️ E la capacità che si aggiunge è **la stessa** che la persona vede come sua
// quota (`spazioDelPiano`), non una costante gemella: due numeri che devono
// restare uguali sono due numeri che prima o poi divergono.
//
// ── IL FRENO D'EMERGENZA È UN'ALTRA COSA ──
// Resta separato, e questo file non lo nomina nemmeno. Le quote qui dentro sono
// **contrattuali**: dicono che cosa abbiamo venduto. Il freno dice «fermo
// tutto», ed è un gesto di chi amministra davanti a un guasto o a un abuso.
// Confonderli vorrebbe dire spegnere un obbligo verso un cliente premendo un
// pulsante di sicurezza — o, peggio, non poterlo premere per paura di negare
// una cosa venduta.
// ─────────────────────────────────────────────────────────────────────────────
import { spazioDelPiano } from "@/features/storage/quota";
import { QUOTE } from "@/features/prezzi/listino";

/**
 * Il bacino del piano gratuito: 8 GiB per **tutti** quelli che non pagano.
 *
 * È il vecchio `BYTE_GLOBALE`, con il significato che aveva davvero: la
 * franchigia R2 (10 GB) meno un margine.
 */
export const BACINO_GRATUITO = 8 * 1024 * 1024 * 1024;

/** Quanti abbonamenti attivi ci sono, per piano. */
export interface AbbonatiAttivi {
  pro: number;
  ultra: number;
}

const interoNonNegativo = (n: unknown): number =>
  typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;

/**
 * La capacità complessiva di oggi, in byte.
 *
 * ⚠️ Numeri storti → si ignorano, **non** si sommano: un `NaN` che arriva qui
 * renderebbe la capacità `NaN`, e `qualunque > NaN` è `false` — cioè ogni
 * scrittura passerebbe, per sempre, senza un errore da nessuna parte. Il verso
 * sbagliato del difetto sarebbe una bolletta.
 */
export const capacitaTotale = (attivi: AbbonatiAttivi): number =>
  BACINO_GRATUITO +
  interoNonNegativo(attivi?.pro) * spazioDelPiano("pro") +
  interoNonNegativo(attivi?.ultra) * spazioDelPiano("ultra");

/** La sola parte impegnata dagli abbonamenti, senza il bacino gratuito. */
export const capacitaImpegnata = (attivi: AbbonatiAttivi): number =>
  capacitaTotale(attivi) - BACINO_GRATUITO;

/**
 * Il costo mensile stimato di R2 per lo spazio **davvero occupato**.
 *
 * ⚠️ Sullo spazio occupato, non sulla capacità: è la differenza per cui il
 * modello nuovo non costa niente in più finché nessuno riempie. E la franchigia
 * si sottrae, perché i primi 10 GB sono inclusi.
 *
 * Prezzo dichiarato in `features/storage/quota.ts` e in
 * `docs/SPAZIO-GRATIS-CHI-PAGA.md`: 0,015 $/GB/mese, egress gratis.
 */
export const DOLLARI_PER_GB = 0.015;
export const GB_INCLUSI = 10;

export const costoMensileStimato = (byteOccupati: number): number => {
  const gb = interoNonNegativo(byteOccupati) / 1_000_000_000;
  return Math.max(0, gb - GB_INCLUSI) * DOLLARI_PER_GB;
};

// ═══ LO STESSO MODELLO PER LE OPERAZIONI AI ═══════════════════════════════
//
// Identico, e per la stessa ragione: 20.000 operazioni al mese erano il tetto di
// **tutto il prodotto**, mentre il Pro ne vende 400 a testa e l'Ultra 1.500. Al
// cinquantesimo Pro saturo l'AI si spegneva per tutti, compresi quelli che
// avevano appena pagato.

/** La base gratuita: quello che regaliamo a chi non paga, in tutto. */
export const BACINO_AI_GRATUITO = 20_000;

export const capacitaAiTotale = (attivi: AbbonatiAttivi): number =>
  BACINO_AI_GRATUITO +
  interoNonNegativo(attivi?.pro) * QUOTE.pro.aiMese +
  interoNonNegativo(attivi?.ultra) * QUOTE.ultra.aiMese;

export const capacitaAiImpegnata = (attivi: AbbonatiAttivi): number =>
  capacitaAiTotale(attivi) - BACINO_AI_GRATUITO;

/**
 * Chi sta chiedendo: un abbonato che paga, o il bacino gratuito?
 *
 * ⚠️ **La riga che rende vera la decisione di Marco**: «un cliente pagante che
 * non ha esaurito la propria quota non deve mai essere bloccato dal bacino
 * gratuito». Con la capacità derivata quel caso non dovrebbe capitare — la sua
 * quota è già dentro il totale — ma «non dovrebbe» non basta quando dall'altra
 * parte c'è qualcuno che ha pagato: se la contabilità va in deriva, a pagarne il
 * prezzo dev'essere la nostra bolletta, non lui.
 *
 * Quindi il controllo complessivo **non si applica** a chi paga ed è dentro la
 * sua quota; e quando succede si scrive, perché vuol dire che i conti non
 * tornano.
 */
export const esenteDalBacino = (piano: string, dentroLaSuaQuota: boolean): boolean =>
  dentroLaSuaQuota && (piano === "pro" || piano === "ultra");
