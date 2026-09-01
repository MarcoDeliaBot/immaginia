// ─────────────────────────────────────────────────────────────────────────────
// /font — LE ATTRIBUZIONI DEI FONT (voce 37, TRANCHE 0).
//
// La licenza OFL pretende copyright e testo di licenza accanto alla
// distribuzione: questa pagina pubblica elenca TUTTE le famiglie del catalogo
// con licenza e autori letti DAI PACCHETTI @fontsource installati (lettura a
// build time: i pacchetti sono dipendenze, i metadati finiscono nell'HTML
// statico). Le famiglie di sistema non distribuiscono file: la loro riga lo
// dice, e la licenza resta non vuota come per tutte.
//
// Pagine pubbliche senza sorprese: statica, niente database, niente client JS.
// ─────────────────────────────────────────────────────────────────────────────
import type { Metadata } from "next";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { fonts } from "@/features/editor/catalogs/fonts";
import {
  attribuzioniFont,
  slugDi,
  type AttribuzioneFont,
  type MetadatiPacchetto,
} from "./attribuzioni";

export const metadata: Metadata = {
  title: "Licenze e attribuzioni dei font · Immaginia",
  description:
    "Tutte le famiglie tipografiche del catalogo Immaginia con licenza, autori e provenienza: pacchetti @fontsource open-source (OFL e affini) e font di sistema.",
};

export const dynamic = "force-static";

// La lettura VERA: i metadati vengono dai pacchetti installati.
const leggiMetadati = (slug: string): MetadatiPacchetto | null => {
  const base = path.join("node_modules", "@fontsource", slug);
  if (!existsSync(path.join(base, "package.json"))) return null;
  try {
    const pkg = JSON.parse(
      readFileSync(path.join(base, "package.json"), "utf8"),
    ) as {
      license?: string;
      version?: string;
      authors?: unknown;
      author?: unknown;
    };
    const autori = Array.isArray(pkg.authors)
      ? pkg.authors
          .map((a) => (typeof a === "string" ? a : a?.name ?? ""))
          .filter(Boolean)
          .join(", ")
      : typeof pkg.authors === "string"
        ? pkg.authors
        : typeof pkg.author === "string"
          ? pkg.author
          : "";
    return {
      licenza: pkg.license ?? "",
      autori: autori || "Autore non dichiarato",
      versione: pkg.version ?? null,
    };
  } catch {
    return null;
  }
};

const ATTRIBUZIONI: AttribuzioneFont[] = attribuzioniFont(
  fonts,
  (slug: string): MetadatiPacchetto | null => leggiMetadati(slugDi(slug)),
);

const LAYOUT_OPTIONS = { variabile: "Layout & UI", display: "Display", script: "Scrittura a mano", serif: "Serif", mono: "Monospazio" } as const;

export default function FontAttribuzioniPage() {
  const conPacchetto = ATTRIBUZIONI.filter((a) => a.fonte !== "sistema");
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 text-[15px] leading-relaxed">
      <h1 className="text-[28px] font-bold text-foreground">
        Licenze e attribuzioni dei font
      </h1>
      <p className="mt-3 text-muted-foreground">
        Il catalogo dell&apos;editor ha <strong>{ATTRIBUZIONI.length} famiglie</strong>:
        {" "}{conPacchetto.length} arrivano da pacchetti open-source{" "}
        <a
          href="https://fontsource.org"
          className="text-marchio-testo underline"
          rel="noreferrer noopener"
        >
          @fontsource
        </a>{" "}
        (Google Fonts e altre collezioni libere), le altre sono font di sistema
        del tuo computer che il sito non distribuisce. Ogni famiglia dichiara
        qui licenza e autori, come pretende la licenza OFL.
      </p>

      <h2 className="mt-8 text-[19px] font-semibold text-foreground">
        Elenco completo ({ATTRIBUZIONI.length})
      </h2>
      <ul className="mt-4 space-y-2.5" data-testid="font-attribuzioni">
        {ATTRIBUZIONI.map((a) => (
          <li
            key={a.famiglia}
            data-testid="font-attribuzione"
            data-fonte={a.fonte}
            className="rounded-xl border border-border px-4 py-3"
          >
            <p className="text-[15px] font-semibold text-foreground">
              {a.famiglia}
              {a.versione && (
                <span className="ml-2 text-[12px] font-normal text-muted-foreground">
                  v{a.versione}
                </span>
              )}
            </p>
            <p className="text-[13px] text-muted-foreground">
              Licenza: <span data-testid="font-licenza">{a.licenza}</span>
            </p>
            <p className="text-[13px] text-muted-foreground">
              Autori: {a.autori} ·{" "}
              <span className="break-all">{a.fonte}</span>
            </p>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-[13px] text-muted-foreground">
        {LAYOUT_OPTIONS.variabile}: questa pagina elenca le famiglie disponibili
        nell&apos;editor. I «Miei font» caricati dall&apos;utente restano nel
        progetto di chi li ha caricati e non sono inclusi in questo elenco.
      </p>
    </main>
  );
}
