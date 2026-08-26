// ─────────────────────────────────────────────────────────────────────────────
// I FORMATI DEI SOCIAL, IN UN POSTO SOLO (29/7 — richiesta di Marco).
//
// > «Spingendo il pulsante "Post social" sarebbe opportuno che si aprisse un
// > menu a scorrimento dove si può scegliere il tipo di social. […] Questa è
// > una funzione molto importante, perché il prodotto sarà usato soprattutto da
// > ragazzini che vogliono giocare costruendo immagini.»
//
// ── PERCHÉ ESISTE QUESTO FILE E NON DUE ELENCHI ──
// Le misure c'erano già, dentro `new-design-dialog.tsx`. Copiarle qui avrebbe
// creato due sorgenti per lo stesso fatto: il giorno in cui Instagram cambia
// una proporzione se ne aggiorna una e l'altra resta indietro — e una misura
// sbagliata non dà errore, si scopre a pubblicazione fatta. Quindi l'elenco sta
// qui, e il dialogo lo importa.
//
// ── LE MISURE SONO STATE VERIFICATE, E NON ERANO COMPLETE (29/7, Marco) ──
// La prima versione di questo file spostava l elenco che c era senza
// controllarlo — e io avevo scritto, due paragrafi piu su, che le misure «vanno
// verificate, non ricordate». Marco ha mandato una tabella 2026 e mancavano
// TREDICI formati: foto profilo di tutte e quattro le reti che ne hanno una,
// copertine di X e LinkedIn, post quadrati e verticali di Facebook, X e
// LinkedIn, orizzontale Instagram, storia Facebook. E la copertina Facebook era
// SBAGLIATA: 820x312 invece di 851x315, vecchia di anni.
// Fonte: apconsulting.net, «Dimensioni delle immagini per i social» (2026).
//
// ── L'ORDINE DELLE RETI NON È ALFABETICO ──
// È l'ordine in cui pubblica chi userà questa schermata. Instagram e TikTok in
// cima perché sono le due che un ragazzino apre per prime; LinkedIn in fondo
// perché è l'unica che quasi nessuno di loro userà. Un elenco alfabetico
// metterebbe Facebook davanti a Instagram e X davanti a YouTube: corretto per
// un computer, sbagliato per la mano che scorre.
// ─────────────────────────────────────────────────────────────────────────────

import type { TranslationKey } from "@/lib/i18n";
// voce 32: questo modulo porta le chiavi np.*, quindi le registra:
// chi importa i formati riceve anche il loro dizionario inglese
import { enNp } from "@/lib/i18n/en-np";
import { enSocial } from "@/lib/i18n/en-social";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

registraDizionarioExtra(enNp);
// le chiavi social.f.* (post orizzontale, foto profilo...) vivono in en-social:
// chi importa i formati porta anche quel dizionario, o il registro diventa rosso
registraDizionarioExtra(enSocial);

export interface FormatoSocial {
  /** Chiave di traduzione già esistente in tutti e 32 i dizionari. */
  key: TranslationKey;
  w: number;
  h: number;
}

export interface ReteSocial {
  id: string;
  /** Il nome NON si traduce: Instagram si chiama Instagram in tutte le lingue. */
  nome: string;
  /** Il colore della rete: si riconosce senza leggere, che è il punto. */
  tinta: string;
  formati: FormatoSocial[];
}

export const RETI_SOCIAL: ReteSocial[] = [
  {
    id: "ig",
    nome: "Instagram",
    tinta: "bg-[#ffe8f0] text-[#e1306c]",
    formati: [
      { key: "np.f.igpost", w: 1080, h: 1080 },
      { key: "np.f.igvert", w: 1080, h: 1350 },
      { key: "social.f.orizzontale", w: 1080, h: 566 },
      { key: "np.f.igstory", w: 1080, h: 1920 },
      { key: "social.f.profilo", w: 320, h: 320 },
    ],
  },
  {
    id: "tiktok",
    nome: "TikTok",
    tinta: "bg-[#e8fbfb] text-[#00b8c4]",
    formati: [{ key: "np.f.tiktok", w: 1080, h: 1920 }],
  },
  {
    id: "yt",
    nome: "YouTube",
    tinta: "bg-[#ffe9e9] text-[#ff0000]",
    formati: [
      { key: "np.f.ytthumb", w: 1280, h: 720 },
      { key: "np.f.ytbanner", w: 2560, h: 1440 },
    ],
  },
  {
    id: "fb",
    nome: "Facebook",
    tinta: "bg-[#e8f0ff] text-[#1877f2]",
    formati: [
      { key: "social.f.quadrato", w: 1200, h: 1200 },
      { key: "np.f.fbpost", w: 1200, h: 630 },
      { key: "social.f.verticale", w: 1080, h: 1350 },
      { key: "social.f.storia", w: 1080, h: 1920 },
      // 851x315, non 820x312: la misura che avevamo era vecchia di anni.
      { key: "np.f.fbcover", w: 851, h: 315 },
      { key: "social.f.profilo", w: 170, h: 170 },
    ],
  },
  {
    id: "wa",
    nome: "WhatsApp",
    tinta: "bg-[#e7f8ee] text-[#25d366]",
    formati: [{ key: "np.f.wastatus", w: 1080, h: 1920 }],
  },
  {
    id: "pin",
    nome: "Pinterest",
    tinta: "bg-[#ffe9ec] text-[#e60023]",
    formati: [{ key: "np.f.pin", w: 1000, h: 1500 }],
  },
  {
    id: "x",
    nome: "X",
    tinta: "bg-[#eeeeee] text-[#0f1419]",
    formati: [
      { key: "social.f.quadrato", w: 1080, h: 1080 },
      { key: "np.f.xpost", w: 1600, h: 900 },
      { key: "social.f.verticale", w: 1080, h: 1350 },
      { key: "social.f.copertina", w: 1500, h: 500 },
      { key: "social.f.profilo", w: 400, h: 400 },
    ],
  },
  {
    id: "li",
    nome: "LinkedIn",
    tinta: "bg-[#e6f2fa] text-[#0a66c2]",
    formati: [
      { key: "social.f.quadrato", w: 1200, h: 1200 },
      { key: "np.f.lipost", w: 1200, h: 627 },
      { key: "social.f.verticale", w: 627, h: 1200 },
      // Due copertine diverse, ed e' una differenza vera di LinkedIn: il
      // profilo di una persona e la pagina di un'azienda non hanno la stessa
      // fascia. Metterne una sola vorrebbe dire sbagliarne meta'.
      { key: "social.f.copertina", w: 1584, h: 396 },
      { key: "social.f.copertinaPagina", w: 1128, h: 191 },
      { key: "social.f.profilo", w: 400, h: 400 },
    ],
  },
];

/** Tutti i formati social in fila, per chi li vuole senza raggruppamento. */
export const FORMATI_SOCIAL: FormatoSocial[] = RETI_SOCIAL.flatMap((r) => r.formati);

/**
 * Identificatore unico di un formato DENTRO una rete.
 *
 * Serve perche' dal 29/7 la stessa chiave di traduzione compare su piu' reti —
 * `social.f.profilo` e' «Foto profilo» per Instagram, Facebook, X e LinkedIn,
 * con quattro misure diverse. Il nome del formato lo da' il gruppo in cui sta;
 * la chiave da sola non basta piu' a distinguerli, e due elementi React con la
 * stessa chiave si sovrascrivono in silenzio.
 */
export const idFormato = (rete: ReteSocial, f: FormatoSocial): string =>
  `${rete.id}-${f.key}-${f.w}x${f.h}`;

/**
 * La forma di un formato, dedotta dalle misure.
 *
 * Serve per il disegnino: un rettangolo con la proporzione giusta dice
 * «verticale» a chi non sa cosa voglia dire 1080×1920 — cioè a chi ha undici
 * anni, che è il pubblico dichiarato. Il numero resta scritto sotto, piccolo,
 * per chi lo cerca.
 */
export const formaDi = (f: FormatoSocial): "quadrato" | "verticale" | "orizzontale" => {
  const r = f.w / f.h;
  if (Math.abs(r - 1) < 0.05) return "quadrato";
  return r < 1 ? "verticale" : "orizzontale";
};
