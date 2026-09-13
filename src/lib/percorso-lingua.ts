// ─────────────────────────────────────────────────────────────────────────────
// LE DECISIONI DI LINGUA DEL PERCORSO (voce 40 tranche 3 / voce 183 tranche 2).
//
// Puro e senza import da Next: le regole che il middleware applica a ogni
// richiesta vivono qui, così si provano senza aprire una richiesta e senza
// finte. Il middleware le esegue; questa libreria le decide.
//
// Le tre decisioni, nell'ordine in cui contano:
//   1. REDIRECT_PERCORSI — i 26 vecchi percorsi tradotti della roadmap
//      («/percorso», «/fahrplan», …): Google li ha indicizzati, muoiono in un
//      308 che conserva la lingua e la pagina.
//   2. `/{locale}/{pagina}` per le pagine LOCALIZZATE (oggi la roadmap):
//      rewrite sulla pagina vera + la lingua del prefisso, che il middleware
//      semina nel cookie `immaginia.lang`.
//   3. `/{locale}` — la HOME: stessa semina del cookie, nessun rewrite. Chi
//      apre `/ja_jp` con un browser non giapponese deve entrare nell'app e
//      trovare la lingua promessa, non quella del browser (voce 40).
// ─────────────────────────────────────────────────────────────────────────────

import {
  DEFAULT_LANDING_LOCALE,
  isLandingLocale,
  LANDING_LOCALES,
  LANDING_LOCALE_CODES,
} from "@/lib/landing-locales";

/** I vecchi percorsi tradotti della roadmap: 308 verso il locale giusto. */
export const REDIRECT_PERCORSI: Record<string, string> = {
  "/percorso": "/it_it/roadmap",
  "/feuille-de-route": "/fr_fr/roadmap",
  "/hoja-de-ruta": "/es_es/roadmap",
  "/roteiro": "/pt_pt/roadmap",
  "/full-de-ruta": "/ca_es/roadmap",
  "/fahrplan": "/de_de/roadmap",
  "/färdplan": "/sv_se/roadmap",
  "/veikart": "/no_no/roadmap",
  "/tiekartta": "/fi_fi/roadmap",
  "/teekaart": "/et_ee/roadmap",
  "/ceļa-karte": "/lv_lv/roadmap",
  "/mapa-drogowa": "/pl_pl/roadmap",
  "/harta-e-rrugës": "/sq_al/roadmap",
  "/foaia-de-parcurs": "/ro_ro/roadmap",
  "/пътна-карта": "/bg_bg/roadmap",
  "/χάρτης-πορείας": "/el_gr/roadmap",
  "/mappa-tal-triq": "/mt_mt/roadmap",
  "/ütemterv": "/hu_hu/roadmap",
  "/карта-шляху": "/uk_ua/roadmap",
  "/дарожная-карта": "/be_by/roadmap",
  "/дорожная-карта": "/ru_ru/roadmap",
  "/bide-mapa": "/eu_es/roadmap",
  "/خريطة-الطريق": "/ar_sa/roadmap",
  "/ロードマップ": "/ja_jp/roadmap",
  "/로드맵": "/ko_kr/roadmap",
  "/路线图": "/zh_cn/roadmap",
};

/**
 * Le pagine che si raggiungono in 37 lingue col loro percorso. Il middleware
 * riscrive `/{locale}/{slug}` su `/{slug}` e semina il cookie della lingua.
 */
export const PAGINE_LOCALIZZATE = [
  "roadmap",
  "collage",
  "diagrammi",
  "sottotitoli",
  "rimuovi-sfondo",
  "beta",
  "prezzi",
] as const;

/**
 * Gli hreflang di una pagina localizzata: 37 codici col trattino + x-default
 * (stessa forma di `landingLanguageAlternates`, col percorso della pagina).
 */
export const alternativePerPagina = (slug: string): Record<string, string> =>
  Object.fromEntries([
    ...LANDING_LOCALE_CODES.map((code) => [
      LANDING_LOCALES[code].language,
      `/${code}/${slug}`,
    ]),
    ["x-default", `/${DEFAULT_LANDING_LOCALE}/${slug}`],
  ]);

/** Che cosa fare con una richiesta, deciso senza toccare Next. */
export type DecisionePercorso =
  | { tipo: "redirect"; a: string }
  | { tipo: "rewrite"; a: string; lingua: string }
  | { tipo: "cookie"; lingua: string }
  | null;

export const decisionePercorso = (pathname: string): DecisionePercorso => {
  const parti = pathname.split("/").filter(Boolean);

  // 1. I vecchi percorsi tradotti: 308 verso il locale giusto.
  const redirect: string | undefined = REDIRECT_PERCORSI[pathname];
  if (redirect) return { tipo: "redirect", a: redirect };

  // 2. `/{locale}/{pagina}` per le pagine LOCALIZZATE (voce 183 tranche 2):
  //    rewrite + cookie, stessa regola per ogni slug dell'elenco.
  if (
    parti.length === 2 &&
    PAGINE_LOCALIZZATE.includes(parti[1] as (typeof PAGINE_LOCALIZZATE)[number]) &&
    isLandingLocale(parti[0])
  ) {
    return { tipo: "rewrite", a: `/${parti[1]}`, lingua: parti[0].split("_")[0] };
  }

  // 3. `/{locale}` — la HOME semina la lingua promessa (voce 40): stesso
  //    taglio del prefisso che usa la roadmap (`zh_tw` → `zh`).
  if (parti.length === 1 && isLandingLocale(parti[0])) {
    return { tipo: "cookie", lingua: parti[0].split("_")[0] };
  }

  return null;
};
