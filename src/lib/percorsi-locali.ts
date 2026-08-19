// ─────────────────────────────────────────────────────────────────────────────
// I PERCORSI PARLANO LA LINGUA DI CHI LEGGE (19/8, richiesta di Marco).
//
// «Immaginia non è un prodotto italiano: si presenta a un mercato
// internazionale, quindi la path deve essere tradotta in tutte le lingue —
// vale per ogni pagina, funzione ed elemento.»
//
// Questa è la TRANCHE UNO del principio: la pagina roadmap. Il meccanismo è
// una tabella lingua → parola, usata dal middleware (che riscrive il percorso
// localizzato sulla rotta vera e semina il cookie della lingua) e dai link
// (che puntano al percorso nella lingua di chi legge).
//
// ⚠️ LA PAROLA È QUELLA VERA, NELLA SUA GRAFIA: chi legge cirillico vede
// cirillico, chi legge giapponese katakana. Le grafie sono percent-codificate
// dal browser quando serva, come fanno i percorsi nativi di Wikipedia.
//
// ⚠️ DOVE LA PAROLA NON CAMBIA: in alcune lingue la parola usata davvero è
// «roadmap» in prestito (olandese, danese…). Tradurla a forza sarebbe un
// percorso che nessuno cerca: lì il percorso localizzato È /roadmap.
//
// ⚠️ LE PAROLE SONO EMENDABILI: la prima stesura è la nostra migliore; una
// madrelingua può correggerle in un colpo solo, qui.
// ─────────────────────────────────────────────────────────────────────────────

/** La parola «roadmap» nella lingua data, come segmento di percorso. */
export const PAROLA_ROADMAP: Record<string, string> = {
  en: "roadmap",
  it: "percorso",
  fr: "feuille-de-route",
  es: "hoja-de-ruta",
  pt: "roteiro",
  ca: "full-de-ruta",
  de: "fahrplan",
  nl: "roadmap",
  sv: "färdplan",
  no: "veikart",
  da: "roadmap",
  fi: "tiekartta",
  et: "teekaart",
  lv: "ceļa-karte",
  lt: "roadmap",
  pl: "mapa-drogowa",
  cs: "roadmap",
  sk: "roadmap",
  sl: "roadmap",
  hr: "roadmap",
  sq: "harta-e-rrugës",
  ro: "foaia-de-parcurs",
  bg: "пътна-карта",
  el: "χάρτης-πορείας",
  mt: "mappa-tal-triq",
  hu: "ütemterv",
  uk: "карта-шляху",
  be: "дарожная-карта",
  ru: "дорожная-карта",
  ga: "roadmap",
  is: "roadmap",
  eu: "bide-mapa",
  ar: "خريطة-الطريق",
  ja: "ロードマップ",
  ko: "로드맵",
  zh: "路线图",
};

/** Il percorso della pagina roadmap nella lingua data. */
export const percorsoRoadmap = (lang: string): string =>
  `/${PAROLA_ROADMAP[lang] ?? PAROLA_ROADMAP.en}`;

/** Percorso localizzato → lingua, per il middleware. Solo ciò che cambia rotta. */
export const ROADMAP_LOCALIZZATI: Record<string, string> = Object.fromEntries(
  Object.entries(PAROLA_ROADMAP)
    .filter(([lang, parola]) => parola !== PAROLA_ROADMAP.en || lang === "en")
    .map(([lang, parola]) => [`/${parola}`, lang]),
);
