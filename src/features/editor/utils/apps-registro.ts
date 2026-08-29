import type { TranslationKey } from "@/lib/i18n";

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DELLE APP (richiesta Marco, 29/8): «un punto d'ingresso unico
// per tutte le funzioni aggiuntive. La barra non si allarga: le funzioni nuove
// entrano nelle App».
//
// ── COSA E' UN'APP, E COSA NON LO E' ──
// Le funzioni che hanno GIA' un posto per corpo (Forme, Anima, Modelli) non
// si spostano: la rail conserva le sue voci e le loro prove. Un'app e` una
// funzione che oggi vive SPARSA — nascosta in un pannello che non la nomina,
// o su una rotta fuori dall'editor — e che da qui diventa trovabile in un
// posto solo. Le funzioni NUOVE del censimento entreranno qui, non allungheranno
// la barra: questo registro e` la loro casa prima ancora che esistano.
//
// ── DATI PURI, NIENTE REACT ──
// Il registro si importa nelle prove unitarie senza tela ne` componenti:
// le asserzioni (una voce per funzione, azioni che puntano a strumenti
// davvero registrati nel manifesto, rotte che iniziano per «/») girano in
// node. L'icona si mappa nel componente, non qui: lucide-react non entra
// nelle prove.
// ─────────────────────────────────────────────────────────────────────────────

/** Dove porta l'app: uno strumento dell'editor, o una rotta fuori. */
export type AzioneApp =
  | { tipo: "strumento"; strumento: string }
  | { tipo: "rotta"; rotta: string };

export type VoceApp = {
  /** Identificatore stabile: e` il data-testid della card. */
  id: "icone" | "musica" | "video" | "upscale" | "gif" | "analisi";
  titoloKey: TranslationKey;
  descrizioneKey: TranslationKey;
  azione: AzioneApp;
};

export const REGISTRO_APPS: readonly VoceApp[] = [
  {
    id: "icone",
    titoloKey: "apps.icone.t",
    descrizioneKey: "apps.icone.d",
    azione: { tipo: "strumento", strumento: "shapes" },
  },
  {
    id: "musica",
    titoloKey: "apps.musica.t",
    descrizioneKey: "apps.musica.d",
    azione: { tipo: "rotta", rotta: "/video" },
  },
  {
    id: "video",
    titoloKey: "apps.video.t",
    descrizioneKey: "apps.video.d",
    azione: { tipo: "rotta", rotta: "/video" },
  },
  {
    id: "upscale",
    titoloKey: "apps.upscale.t",
    descrizioneKey: "apps.upscale.d",
    azione: { tipo: "strumento", strumento: "images" },
  },
  {
    id: "gif",
    titoloKey: "apps.gif.t",
    descrizioneKey: "apps.gif.d",
    azione: { tipo: "strumento", strumento: "animate" },
  },
  {
    id: "analisi",
    titoloKey: "apps.analisi.t",
    descrizioneKey: "apps.analisi.d",
    azione: { tipo: "rotta", rotta: "/analisi-condivisioni" },
  },
];
