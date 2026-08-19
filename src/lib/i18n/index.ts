"use client";

// ── Immaginia i18n — motore minimale, ZERO dipendenze, LAZY (18/7) ───────
// Inglese nativo (en.ts è la fonte di verità E il fallback sincrono, l'unico
// dizionario nel bundle iniziale). Le altre 21 lingue sono CHUNK SEPARATI,
// caricati con import() dinamico SOLO quando servono → First Load leggero
// anche con decine di lingue (prima erano tutte statiche nel bundle).
// - t(key): globale per il codice NON-React (toast nei hook API, utils);
//   finché il dizionario attivo non è caricato ripiega su en (fugace).
// - useI18n(): re-render al cambio lingua E quando il dizionario finisce di
//   caricarsi (l'hydration parte sempre da "en" come il server, poi React
//   riallinea da solo → nessun mismatch).
// - preferenza persistita in localStorage; al primo accesso si adotta la
//   lingua del browser (navigator.languages).

import { useCallback, useSyncExternalStore } from "react";

import { en } from "./en";
// ⚠️ `import type` E SOLO QUI (4/8, voce 32). Sparisce in compilazione, quindi
// `en-video.ts` NON entra nel pacchetto iniziale — e non deve entrarci: e' il
// modulo che ci abbiamo tolto per recuperare 6.392 byte. Il tipo pero' resta
// UNO, quindi i 31 dizionari tradotti continuano a dover avere tutte le chiavi
// e `tsc` si rompe se una manca: era il vincolo da non perdere.
import type { TranslationKey } from "./chiavi";
import { testoExtra } from "./extra";

export type { TranslationKey };

type Dict = Record<TranslationKey, string>;

// Lingue UI (18-19/7, richiesta Marco: copertura europea). 32 lingue:
// TUTTE le 24 lingue ufficiali dell'UE + EEA (Norvegese, Islandese) +
// vicini europei (Russo, Bielorusso, Ucraino, Albanese, Basco, Catalano).
//
// ⚠️ L'ELENCO NON STA PIÙ QUI (9/8). Sta in `./lingue`, che non importa niente,
// perché dal 9/8 lo leggono anche il checkout e il webhook della conferma
// d'ordine — cioè codice di server, che non può tirarsi dentro questo file (ha
// uno stato React e i caricatori del browser). Qui resta il motore.
export type { Lang } from "./lingue";
import type { Lang } from "./lingue";


const STORAGE_KEY = "immaginia.lang";

// Caricatori pigri: ogni import() dinamico è un chunk a sé (webpack code-split).
// `en` NON è qui: è già nel bundle come fallback sincrono.
const LOADERS: Record<Exclude<Lang, "en">, () => Promise<Dict>> = {
  it: () => import("./it").then((m) => m.it),
  es: () => import("./es").then((m) => m.es),
  fr: () => import("./fr").then((m) => m.fr),
  de: () => import("./de").then((m) => m.de),
  pt: () => import("./pt").then((m) => m.pt),
  nl: () => import("./nl").then((m) => m.nl),
  pl: () => import("./pl").then((m) => m.pl),
  ro: () => import("./ro").then((m) => m.ro),
  el: () => import("./el").then((m) => m.el),
  sv: () => import("./sv").then((m) => m.sv),
  cs: () => import("./cs").then((m) => m.cs),
  sq: () => import("./sq").then((m) => m.sq),
  fi: () => import("./fi").then((m) => m.fi),
  ru: () => import("./ru").then((m) => m.ru),
  be: () => import("./be").then((m) => m.be),
  uk: () => import("./uk").then((m) => m.uk),
  hu: () => import("./hu").then((m) => m.hu),
  bg: () => import("./bg").then((m) => m.bg),
  ca: () => import("./ca").then((m) => m.ca),
  eu: () => import("./eu").then((m) => m.eu),
  da: () => import("./da").then((m) => m.da),
  hr: () => import("./hr").then((m) => m.hr),
  et: () => import("./et").then((m) => m.et),
  ga: () => import("./ga").then((m) => m.ga),
  lv: () => import("./lv").then((m) => m.lv),
  lt: () => import("./lt").then((m) => m.lt),
  mt: () => import("./mt").then((m) => m.mt),
  sk: () => import("./sk").then((m) => m.sk),
  sl: () => import("./sl").then((m) => m.sl),
  no: () => import("./no").then((m) => m.no),
  is: () => import("./is").then((m) => m.is),
  ar: () => import("./ar").then((m) => m.ar),
  zh: () => import("./zh").then((m) => m.zh),
  ja: () => import("./ja").then((m) => m.ja),
  ko: () => import("./ko").then((m) => m.ko),
};

const SUPPORTED: Lang[] = ["en", ...(Object.keys(LOADERS) as Exclude<Lang, "en">[])];

// Elenco per lo switch (endonimo + bandiera).
// flagSrc: bandierine SVG self-host in /public/flags (da flag-icons, MIT) —
// le emoji bandiera su WINDOWS non si vedono (appaiono le sigle "IT" "FR"),
// segnalato da Marco 19/7. L'emoji resta come fallback testuale.
// ca/eu usano le bandiere regionali vere (senyera e ikurriña: es-ct, es-pv).
export const LANGUAGES: { code: Lang; label: string; flag: string; flagSrc: string }[] = [
  { code: "en", label: "English", flag: "🇬🇧", flagSrc: "/flags/gb.svg" },
  { code: "it", label: "Italiano", flag: "🇮🇹", flagSrc: "/flags/it.svg" },
  { code: "es", label: "Español", flag: "🇪🇸", flagSrc: "/flags/es.svg" },
  { code: "fr", label: "Français", flag: "🇫🇷", flagSrc: "/flags/fr.svg" },
  { code: "de", label: "Deutsch", flag: "🇩🇪", flagSrc: "/flags/de.svg" },
  { code: "pt", label: "Português", flag: "🇵🇹", flagSrc: "/flags/pt.svg" },
  { code: "nl", label: "Nederlands", flag: "🇳🇱", flagSrc: "/flags/nl.svg" },
  { code: "pl", label: "Polski", flag: "🇵🇱", flagSrc: "/flags/pl.svg" },
  { code: "ro", label: "Română", flag: "🇷🇴", flagSrc: "/flags/ro.svg" },
  { code: "el", label: "Ελληνικά", flag: "🇬🇷", flagSrc: "/flags/gr.svg" },
  { code: "sv", label: "Svenska", flag: "🇸🇪", flagSrc: "/flags/se.svg" },
  { code: "cs", label: "Čeština", flag: "🇨🇿", flagSrc: "/flags/cz.svg" },
  { code: "sq", label: "Shqip", flag: "🇦🇱", flagSrc: "/flags/al.svg" },
  { code: "fi", label: "Suomi", flag: "🇫🇮", flagSrc: "/flags/fi.svg" },
  { code: "ru", label: "Русский", flag: "🇷🇺", flagSrc: "/flags/ru.svg" },
  { code: "be", label: "Беларуская", flag: "🇧🇾", flagSrc: "/flags/by.svg" },
  { code: "uk", label: "Українська", flag: "🇺🇦", flagSrc: "/flags/ua.svg" },
  { code: "hu", label: "Magyar", flag: "🇭🇺", flagSrc: "/flags/hu.svg" },
  { code: "bg", label: "Български", flag: "🇧🇬", flagSrc: "/flags/bg.svg" },
  { code: "ca", label: "Català", flag: "🌐", flagSrc: "/flags/es-ct.svg" },
  { code: "eu", label: "Euskara", flag: "🌐", flagSrc: "/flags/es-pv.svg" },
  { code: "da", label: "Dansk", flag: "🇩🇰", flagSrc: "/flags/dk.svg" },
  { code: "hr", label: "Hrvatski", flag: "🇭🇷", flagSrc: "/flags/hr.svg" },
  { code: "et", label: "Eesti", flag: "🇪🇪", flagSrc: "/flags/ee.svg" },
  { code: "ga", label: "Gaeilge", flag: "🇮🇪", flagSrc: "/flags/ie.svg" },
  { code: "lv", label: "Latviešu", flag: "🇱🇻", flagSrc: "/flags/lv.svg" },
  { code: "lt", label: "Lietuvių", flag: "🇱🇹", flagSrc: "/flags/lt.svg" },
  { code: "mt", label: "Malti", flag: "🇲🇹", flagSrc: "/flags/mt.svg" },
  { code: "sk", label: "Slovenčina", flag: "🇸🇰", flagSrc: "/flags/sk.svg" },
  { code: "sl", label: "Slovenščina", flag: "🇸🇮", flagSrc: "/flags/si.svg" },
  { code: "no", label: "Norsk", flag: "🇳🇴", flagSrc: "/flags/no.svg" },
  { code: "is", label: "Íslenska", flag: "🇮🇸", flagSrc: "/flags/is.svg" },
  // ⚠️ 12/8 — `flagSrc: ""` NON e' una dimenticanza.
  // Le altre bandiere vengono da flag-icons (MIT): disegnarne quattro a mano
  // avrebbe dato file di un'altra provenienza e un'altra qualita'. E una lingua
  // non e' un paese: l'arabo non e' l'Arabia Saudita. Soprattutto, legare una
  // lingua a un file grafico e' cio' che rende caro aggiungerne una: con la
  // stringa vuota si cade sull'emoji, che il sistema disegna da se'.
  { code: "ar", label: "العربية", flag: "🇸🇦", flagSrc: "" },
  { code: "zh", label: "简体中文", flag: "🇨🇳", flagSrc: "" },
  { code: "ja", label: "日本語", flag: "🇯🇵", flagSrc: "" },
  { code: "ko", label: "한국어", flag: "🇰🇷", flagSrc: "" },
];

const detectInitial = (): Lang => {
  if (typeof window === "undefined") return "en"; // SSR: neutro
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && (SUPPORTED as string[]).includes(saved)) return saved as Lang;
  } catch {
    /* storage inaccessibile */
  }
  // IL PERCORSO PARLA (voce 183, 19/8): il middleware semina questo cookie
  // quando si arriva da un percorso localizzato (/percorso, /feuille-de-route…).
  // La scelta esplicita di chi legge (localStorage) vince sempre; ma il
  // percorso batte il sistema operativo: chi apre /percorso ha dichiarato la
  // sua lingua con l'indirizzo, e ignorarla mostrerebbe la pagina sbagliata
  // proprio a chi l'ha chiesta nella forma giusta.
  try {
    const seminata = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${STORAGE_KEY}=`))
      ?.slice(STORAGE_KEY.length + 1);
    if (seminata && (SUPPORTED as string[]).includes(seminata)) {
      return seminata as Lang;
    }
  } catch {
    /* cookie bloccati: si prosegue col browser */
  }
  // autodetect: prima corrispondenza tra le lingue del browser e le nostre
  const prefs =
    typeof navigator !== "undefined"
      ? [navigator.language, ...(navigator.languages ?? [])]
      : [];
  for (const p of prefs) {
    let code = p?.toLowerCase().slice(0, 2);
    // alias: i browser danno spesso nb/nn per il norvegese → nostro codice "no"
    if (code === "nb" || code === "nn") code = "no";
    if (code && (SUPPORTED as string[]).includes(code)) return code as Lang;
  }
  return "en";
};

// Cache dei dizionari CARICATI: parte con il solo `en` (sempre disponibile).
// ⚠️ `en` NON e' piu' un `Dict` completo (voce 32): le chiavi delle superfici
// estratte non ci sono. Il cast e' voluto e sicuro perche' `translate` cerca in
// TRE posti — dizionario attivo, `en`, pezzi registrati — e solo l'ultimo
// conosce quelle chiavi.
const loaded: Partial<Record<Lang, Dict>> = { en: en as unknown as Dict };
const loadingNow = new Set<Lang>();
let currentLang: Lang = "en"; // vero valore assegnato al primo giro client
const listeners = new Set<() => void>();
const persistLang = (lang: Lang) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
    document.cookie = `${STORAGE_KEY}=${lang}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch {
    /* storage pieno/bloccato: vale comunque per la sessione */
  }
};

// Versione dello store: incrementa a OGNI cambiamento (lingua o dizionario
// caricato). Indispensabile perché useSyncExternalStore ri-renderizzi anche
// quando la LINGUA non cambia ma il suo dizionario è appena arrivato — con
// il solo `currentLang` nello snapshot React salterebbe il re-render.
let version = 0;
const bump = () => {
  version++;
  listeners.forEach((fn) => fn());
};

/** Carica (una volta) il dizionario di `lang`; a fine caricamento notifica i
 *  componenti così ri-renderizzano nella lingua giusta. `en` è già pronto. */
const ensureLoaded = (lang: Lang): void => {
  if (lang === "en" || loaded[lang] || loadingNow.has(lang)) return;
  loadingNow.add(lang);
  LOADERS[lang as Exclude<Lang, "en">]()
    .then((dict) => {
      loaded[lang] = dict;
    })
    .catch(() => {
      /* rete/chunk non disponibile: resta il fallback en */
    })
    .finally(() => {
      loadingNow.delete(lang);
      bump();
    });
};

// Init lato client: adotta la lingua salvata/del browser e precarica il suo
// dizionario. Sul server resta "en" (detectInitial → "en" senza window).
if (typeof window !== "undefined") {
  currentLang = detectInitial();
  persistLang(currentLang);
  // Il caso principale della voce 2a: al PRIMO caricamento nessuno chiama
  // `setLang`, quindi senza questa riga il documento resterebbe con il `lang`
  // scritto dal server — `en` ovunque fuori dalle pagine di mercato — mentre
  // il testo e' nella lingua scelta. E' esattamente quella contraddizione che
  // fa comparire la barra «Traduci questa pagina» a ogni apertura.
  allineaLangDelDocumento(currentLang);
  ensureLoaded(currentLang);
}

const translate = (
  lang: Lang,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string => {
  const dict = loaded[lang] ?? en; // fallback sincrono finché non è caricato
  // Tre gradini: il dizionario attivo, `en`, e i pezzi registrati dalle
  // superfici (voce 32). Senza il terzo, una chiave estratta cadrebbe sul suo
  // nome grezzo — il difetto peggiore possibile per un risparmio di byte.
  let out: string =
    (dict as Record<string, string>)[key] ??
    (en as Record<string, string>)[key] ??
    testoExtra(key) ??
    key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
};

export const getLang = (): Lang => currentLang;

/**
 * `<html lang>` deve dire la LINGUA CHE SI LEGGE (28/7, voce 2a — segnalazione
 * di Marco: «da mobile il browser si ostina a voler tradurre la pagina»).
 *
 * ── PERCHÉ SUCCEDEVA ──
 * L'attributo lo scrive il server, e lo ricava dall'INDIRIZZO: `/it_it` è
 * italiano, `/fr_fr` francese. Ma dentro l'applicazione — `/dashboard`,
 * `/editor` — non c'è nessun mercato nel percorso, quindi ripiegava su `en`.
 * La lingua dell'interfaccia però sta in `localStorage`, e può benissimo essere
 * l'italiano: il documento dichiarava inglese mentre il testo era italiano, e
 * Chrome — che confronta le due cose — offriva di tradurre. Su telefono lo fa
 * con una barra in mezzo allo schermo, ogni volta.
 *
 * Non è un dettaglio di forma: `lang` sbagliato fa leggere il testo con la
 * fonetica sbagliata anche agli screen reader (WCAG 3.1.1). Qui si corregge
 * dal client, che è l'unico a sapere quale lingua è stata scelta davvero.
 */
/**
 * La forma di un indirizzo di mercato: due lettere di lingua, trattino basso,
 * due di paese. `/pt_pt`, `/ru_ru`, `/en_us`.
 *
 * Perché la FORMA e non l'elenco vero (`isLandingLocale`): importarlo qui
 * trascina `landing-locales.ts` dentro il pacchetto dell'editor — misurato,
 * **1,2 KB** — per un controllo che l'editor non fa mai, visto che non vive su
 * una pagina di mercato. La prova unitaria «ogni mercato vero ha la forma
 * attesa» tiene le due cose agganciate: se domani nasce un mercato di forma
 * diversa, diventa rossa lei invece che il sito, in silenzio.
 */
function allineaLangDelDocumento(lang: Lang) {
  if (typeof document === "undefined") return;
  // ── DOVE NON SI TOCCA (29/7) ──────────────────────────────────────────────
  // Questa funzione nasce per `/dashboard` e `/editor`, dove nel percorso non
  // c'è nessun mercato e il server non ha modo di sapere che lingua leggerai.
  // Ma girava OVUNQUE, e sulle landing di mercato calpestava un valore giusto:
  // il server scrive `pt-PT` su `/pt_pt`, il client lo riscriveva con la lingua
  // dell'interfaccia. Misurato: `/pt_pt`, `/ru_ru` e `/en_us` dichiaravano
  // tutte `it` mentre il testo era portoghese, russo e inglese.
  //
  // È lo stesso WCAG 3.1.1 che la correzione voleva difendere, capovolto: una
  // pagina portoghese annunciata come italiana a chi usa un lettore di schermo.
  // Su `/pt_pt` il portoghese è del PERCORSO, non di chi guarda: lì il server
  // sa meglio, e sa anche il codice completo (`pt-PT`, non `pt`).
  //
  // Il TRATTINO è il segnale, e non è un trucco: è un'invariante delle due
  // tabelle, verificata da `tests/i18n-lang-mercato.test.ts`. Le 32 lingue
  // dell'interfaccia sono codici secchi di due lettere (`it`, `pt`); tutti i
  // mercati hanno lingua e paese (`pt-PT`). Quindi «c'è un trattino» significa
  // esattamente «questo l'ha scritto il server sapendo il mercato».
  //
  // L'alternativa era leggere l'elenco vero dei mercati, ma importarlo qui
  // trascina `landing-locales.ts` nel pacchetto dell'editor — misurato, 1,2 KB
  // — per un controllo che l'editor non fa mai. Anche riconoscere la FORMA
  // dell'indirizzo (`/xx_yy`) costava 70 byte. Questo ne costa zero e dice una
  // cosa più vera: non indovina dov'è, guarda cosa il server ha già dichiarato.
  if (document.documentElement.lang.includes("-")) return;
  if (document.documentElement.lang !== lang) {
    document.documentElement.lang = lang;
  }
}

export const setLang = (lang: Lang) => {
  const changed = lang !== currentLang;
  currentLang = lang;
  persistLang(lang);
  allineaLangDelDocumento(lang);
  if (!changed) return;
  // aggiorna subito lo stato (evidenzia la scelta), poi carica il dizionario
  // se non c'è ancora — a fine caricamento un secondo bump porta i testi.
  bump();
  ensureLoaded(lang);
};

/** Per codice non-React (toast, utils): usa la lingua corrente. */
export const t = (
  key: TranslationKey,
  params?: Record<string, string | number>,
): string => translate(currentLang, key, params);

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Hook per i componenti: si aggiorna al cambio lingua E a dizionario pronto.
 *  Lo snapshot codifica "linguaversione": il campo lingua tiene sicura
 *  l'hydration (il server dà sempre "en0", React riallinea da solo),
 *  la versione forza il re-render quando il dizionario finisce di caricarsi. */
export const useI18n = () => {
  // NB: concatenazione con ":" (NIENTE template literal): una versione
  // precedente aveva per sbaglio un BYTE NULL come separatore nei template
  // -> SWC lo emetteva come \0 ottale -> "octal escape in template string"
  // -> build rotto. Con la concatenazione e i due-punti il problema sparisce.
  const snap = useSyncExternalStore(
    subscribe,
    () => currentLang + ":" + version,
    () => "en:0",
  );
  const lang = snap.slice(0, snap.indexOf(":")) as Lang;
  const tBound = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(lang, key, params),
    // snap cambia sia al cambio lingua sia a dizionario caricato
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [snap],
  );
  return { lang, setLang, t: tBound };
};
