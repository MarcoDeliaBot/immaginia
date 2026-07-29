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
// ── LE MISURE NON SONO STATE REINVENTATE ──
// Sono le stesse consegnate il 29/7 con la voce 2k e già in produzione: questo
// blocco le SPOSTA, non le cambia. Toccarle avrebbe voluto dire introdurre un
// rischio nuovo dentro un lavoro che è di collegamento.
//
// ── L'ORDINE DELLE RETI NON È ALFABETICO ──
// È l'ordine in cui pubblica chi userà questa schermata. Instagram e TikTok in
// cima perché sono le due che un ragazzino apre per prime; LinkedIn in fondo
// perché è l'unica che quasi nessuno di loro userà. Un elenco alfabetico
// metterebbe Facebook davanti a Instagram e X davanti a YouTube: corretto per
// un computer, sbagliato per la mano che scorre.
// ─────────────────────────────────────────────────────────────────────────────

import type { TranslationKey } from "@/lib/i18n";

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
      { key: "np.f.igstory", w: 1080, h: 1920 },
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
      { key: "np.f.fbpost", w: 1200, h: 630 },
      { key: "np.f.fbcover", w: 820, h: 312 },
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
    formati: [{ key: "np.f.xpost", w: 1600, h: 900 }],
  },
  {
    id: "li",
    nome: "LinkedIn",
    tinta: "bg-[#e6f2fa] text-[#0a66c2]",
    formati: [{ key: "np.f.lipost", w: 1200, h: 627 }],
  },
];

/** Tutti i formati social in fila, per chi li vuole senza raggruppamento. */
export const FORMATI_SOCIAL: FormatoSocial[] = RETI_SOCIAL.flatMap((r) => r.formati);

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
