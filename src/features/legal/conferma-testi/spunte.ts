// ────────────────────────────────────────────────────────────────────────────
// IL TESTO VERO DELLE DUE CASELLE (9/8)
//
// ⚠️ LA CONFERMA NON LO RISCRIVE: LO LEGGE DAL DIZIONARIO CHE L'HA MOSTRATO.
// La sezione «che cosa hai spuntato» non serve a dire «hai accettato» — serve a
// poter dimostrare **che cosa**. Un generico «hai accettato le condizioni» non
// prova niente, e una parafrasi vale anche meno: sarebbe la nostra parola
// contro la sua su che cosa c'era scritto sullo schermo.
//
// Tenendo una copia tradotta a parte, prima o poi le due divergerebbero senza
// che nessuno se ne accorga. Cosi' invece la stringa e' **la stessa**, per
// costruzione: quella che `/acquista` ha reso al cliente.
//
// ⚠️ L'INGLESE E' UN CASO A PARTE, e non e' una svista: le chiavi `ordine.*` in
// inglese vivono in `en-ordine.ts`, un gruppo estratto, perche' `en.ts` sta nel
// pacchetto iniziale di ogni pagina e ventun stringhe di checkout le
// pagherebbe anche chi apre l'editor.
// ────────────────────────────────────────────────────────────────────────────
import { enOrdine } from "@/lib/i18n/en-ordine";
import type { Lang } from "@/lib/i18n";

type Dizionario = Record<string, string>;

const DIZIONARI: Record<Exclude<Lang, "en">, () => Promise<Dizionario>> = {
  it: () => import("@/lib/i18n/it").then((m) => m.it as unknown as Dizionario),
  es: () => import("@/lib/i18n/es").then((m) => m.es as unknown as Dizionario),
  fr: () => import("@/lib/i18n/fr").then((m) => m.fr as unknown as Dizionario),
  de: () => import("@/lib/i18n/de").then((m) => m.de as unknown as Dizionario),
  pt: () => import("@/lib/i18n/pt").then((m) => m.pt as unknown as Dizionario),
  nl: () => import("@/lib/i18n/nl").then((m) => m.nl as unknown as Dizionario),
  pl: () => import("@/lib/i18n/pl").then((m) => m.pl as unknown as Dizionario),
  ro: () => import("@/lib/i18n/ro").then((m) => m.ro as unknown as Dizionario),
  el: () => import("@/lib/i18n/el").then((m) => m.el as unknown as Dizionario),
  sv: () => import("@/lib/i18n/sv").then((m) => m.sv as unknown as Dizionario),
  cs: () => import("@/lib/i18n/cs").then((m) => m.cs as unknown as Dizionario),
  sq: () => import("@/lib/i18n/sq").then((m) => m.sq as unknown as Dizionario),
  fi: () => import("@/lib/i18n/fi").then((m) => m.fi as unknown as Dizionario),
  ru: () => import("@/lib/i18n/ru").then((m) => m.ru as unknown as Dizionario),
  be: () => import("@/lib/i18n/be").then((m) => m.be as unknown as Dizionario),
  uk: () => import("@/lib/i18n/uk").then((m) => m.uk as unknown as Dizionario),
  hu: () => import("@/lib/i18n/hu").then((m) => m.hu as unknown as Dizionario),
  bg: () => import("@/lib/i18n/bg").then((m) => m.bg as unknown as Dizionario),
  ca: () => import("@/lib/i18n/ca").then((m) => m.ca as unknown as Dizionario),
  eu: () => import("@/lib/i18n/eu").then((m) => m.eu as unknown as Dizionario),
  da: () => import("@/lib/i18n/da").then((m) => m.da as unknown as Dizionario),
  hr: () => import("@/lib/i18n/hr").then((m) => m.hr as unknown as Dizionario),
  et: () => import("@/lib/i18n/et").then((m) => m.et as unknown as Dizionario),
  ga: () => import("@/lib/i18n/ga").then((m) => m.ga as unknown as Dizionario),
  lv: () => import("@/lib/i18n/lv").then((m) => m.lv as unknown as Dizionario),
  lt: () => import("@/lib/i18n/lt").then((m) => m.lt as unknown as Dizionario),
  mt: () => import("@/lib/i18n/mt").then((m) => m.mt as unknown as Dizionario),
  sk: () => import("@/lib/i18n/sk").then((m) => m.sk as unknown as Dizionario),
  sl: () => import("@/lib/i18n/sl").then((m) => m.sl as unknown as Dizionario),
  no: () => import("@/lib/i18n/no").then((m) => m.no as unknown as Dizionario),
  is: () => import("@/lib/i18n/is").then((m) => m.is as unknown as Dizionario),
  ar: () => import("@/lib/i18n/ar").then((m) => m.ar as unknown as Dizionario),
  zh: () => import("@/lib/i18n/zh").then((m) => m.zh as unknown as Dizionario),
  ja: () => import("@/lib/i18n/ja").then((m) => m.ja as unknown as Dizionario),
  ko: () => import("@/lib/i18n/ko").then((m) => m.ko as unknown as Dizionario),
};

export interface TestiSpunta {
  /** Art. 51 c.2: il riconoscimento dell'obbligo di pagare. Porta `{importo}`. */
  pagare: string;
  /** Art. 51 c.8: la richiesta di partire subito, con le sue due gambe. */
  attivazione: string;
}

export const spunteDi = async (lingua: Lang): Promise<TestiSpunta> => {
  let dizionario: Dizionario = enOrdine as unknown as Dizionario;
  if (lingua !== "en") {
    try {
      dizionario = await DIZIONARI[lingua]();
    } catch {
      // Un dizionario che non si carica non deve impedire la conferma: meglio
      // le due frasi in inglese che nessuna conferma d'ordine.
    }
  }
  const inglese = enOrdine as unknown as Dizionario;
  return {
    pagare: dizionario["ordine.spunta.pagare"] || inglese["ordine.spunta.pagare"],
    attivazione:
      dizionario["ordine.spunta.attivazione"] || inglese["ordine.spunta.attivazione"],
  };
};
