// ─────────────────────────────────────────────────────────────────────────────
// I NUMERI VERI DELLA HOME (voce 25, lettera 436).
//
// La prova sociale di Immaginia non è «centinaia di clienti»: sono i numeri
// che si CONTANO dalle fonti del prodotto, nello stesso identico modo in cui
// li conta `docs/MISURA-415-prova-sociale.md`. Nessuna cifra sta scritta qui
// dentro: ogni numero esce dalla sua fonte al momento del render, e se una
// fonte cresce il numero cresce da solo.
//
// Il blocco è una SEZIONE HTML, non un componente React: la home è il
// pipeline di stringhe di `localized-landing.tsx` (stesso idioma di
// `renderTemplateSection`), e la classe usa il foglio della landing, che è
// chiaro — la regola del 3/9 resta intatta.
//
// Le etichette arrivano dal dizionario (it + en; le altre 34 lingue leggono
// l'inglese: appoggio dichiarato dalla voce 186, traduzione = altro lavoro).
// ─────────────────────────────────────────────────────────────────────────────
import { BUILTIN_TEMPLATES } from "@/features/editor/data/builtin-templates";
import { CODICI_LINGUA } from "@/lib/i18n/lingue";
import { OPERAZIONI_CARE } from "@/features/ai/quota";
import { FONT_PAIRINGS } from "@/features/editor/utils/font-pairings";
import { en } from "@/lib/i18n/en";
import { it } from "@/lib/i18n/it";

/** I quattro numeri del blocco, ciascuno con la sua fonte. */
export interface NumeriImmaginia {
  template: number;
  lingue: number;
  coppie: number;
  operazioni: number;
}

/**
 * I numeri contati dalle fonti. Le sorgenti sono sovrascrivibili UNA PER UNA:
 * è la cucitura che serve al controllo positivo («cambia la fonte in prova →
 * cambia il numero mostrato») senza toccare il normale percorso, che legge le
 * fonti vere.
 */
export const numeriImmaginia = (
  sorgenti?: Partial<NumeriImmaginia>,
): NumeriImmaginia => ({
  template: sorgenti?.template ?? BUILTIN_TEMPLATES.length,
  lingue: sorgenti?.lingue ?? CODICI_LINGUA.length,
  coppie: sorgenti?.coppie ?? FONT_PAIRINGS.length,
  operazioni: sorgenti?.operazioni ?? OPERAZIONI_CARE.length,
});

type Dizionario = Record<string, string>;

const dizionarioDi = (lang: string): Dizionario =>
  lang.toLowerCase().startsWith("it") ? (it as unknown as Dizionario) : (en as unknown as Dizionario);

/** Il testo del dizionario con `{n}` sostituito dal numero contato. */
const etichetta = (lang: string, chiave: string, n: number): string =>
  (dizionarioDi(lang)[chiave] ?? en[chiave as keyof typeof en] ?? chiave).replace("{n}", String(n));

/** La sezione in HTML, nello stile della landing (chiara, fuori dal palcoscenico). */
export const sezioneNumeriVeri = (
  locale: string,
  numeri: NumeriImmaginia = numeriImmaginia(),
): string => {
  const lang = locale.toLowerCase().slice(0, 2);
  const celle: Array<{ chiave: string; valore: number }> = [
    { chiave: "home.numeri.template", valore: numeri.template },
    { chiave: "home.numeri.lingue", valore: numeri.lingue },
    { chiave: "home.numeri.coppie", valore: numeri.coppie },
    { chiave: "home.numeri.operazioni", valore: numeri.operazioni },
  ];
  // Le classi sono quelle della landing (sec, sec-head, eyebrow, grid-3,
  // card): nessun colore scritto qui dentro — il blocco veste il tema chiaro
  // della pagina, com'è già.
  const card = (valore: number, etichettaTesto: string) =>
    `<div class="card" style="text-align:center;padding:24px 16px;">
      <div style="font-size:40px;line-height:1.1;font-weight:800;">${valore}</div>
      <div style="margin-top:6px;font-size:14px;font-weight:600;color:var(--muted-foreground);">${etichettaTesto}</div>
    </div>`;
  return `<section class="sec container" id="numeri-veri" data-od-id="numeri-veri">
    <div class="sec-head">
      <span class="eyebrow">${etichetta(lang, "home.numeri.titolo", 0)}</span>
    </div>
    <div class="grid-3" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));">
      ${celle.map((c) => card(c.valore, etichetta(lang, c.chiave, c.valore))).join("\n      ")}
    </div>
  </section>`;
};
