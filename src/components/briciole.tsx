// ─────────────────────────────────────────────────────────────────────────────
// LA BRICIOLA DI PANE, VISIBILE E DICHIARATA (1/8, voce 17).
//
// ⚠️ UN COMPONENTE SOLO PER TUTTE E DUE LE COSE, ed è il motivo per cui esiste:
// la `<nav>` che si vede e il `BreadcrumbList` che legge Google escono dallo
// **stesso array**. Scriverli separatamente vuol dire due posti che col tempo
// divergono — e una struttura che non corrisponde a ciò che c'è in pagina è
// esattamente ciò che Google marca come non valido. Qui non si possono
// disallineare: sono la stessa variabile.
//
// L'ultimo anello non è un collegamento: si è già lì.
// ─────────────────────────────────────────────────────────────────────────────
import Link from "next/link";

import { bricioleJsonLd, briciolePer } from "@/lib/briciole";
import { JsonLd } from "@/components/json-ld";

const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

interface Props {
  /** Il percorso della pagina, senza dominio. */
  percorso: string;
  /** Il nome dell'ultimo anello quando non si può sapere in anticipo. */
  foglia?: string;
  /** Il nome dell'anello di mezzo: la categoria di un modello. */
  intermedio?: string;
  /**
   * Le pagine dei modelli hanno una loro grafica (`mod-crumbs`, in
   * `modelli.css`). Il resto del sito usa Tailwind: una classe sola permette a
   * tutti di avere la stessa briciola con il proprio vestito.
   */
  className?: string;
}

export const Briciole = ({ percorso, foglia, intermedio, className }: Props) => {
  const scala = briciolePer(percorso, { foglia, intermedio });
  // Meno di due anelli non è una scala: è la home, o una pagina che l'elenco
  // dei nomi non copre — e in quel caso il controllo automatico è già rosso.
  if (scala.length < 2) return null;
  const jsonLd = bricioleJsonLd(scala, SITE);

  return (
    <>
      {jsonLd && <JsonLd data={{ "@context": "https://schema.org", ...jsonLd }} />}
      <nav
        aria-label="Percorso"
        data-testid="briciole"
        className={
          className ??
          "flex flex-wrap items-center gap-1.5 text-[14px] text-muted-foreground"
        }
      >
        {scala.map((b, i) => {
          const ultima = i === scala.length - 1;
          return (
            <span key={b.percorso} className="flex items-center gap-1.5">
              {i > 0 && (
                <span className={className ? "sep" : "opacity-50"} aria-hidden="true">
                  /
                </span>
              )}
              {ultima ? (
                // `aria-current` dice a chi usa uno screen reader che questa è
                // la pagina in cui si trova: senza, la scala si legge come un
                // elenco di collegamenti di cui uno non funziona.
                <span aria-current="page">{b.nome}</span>
              ) : (
                <Link href={b.percorso} className={className ? undefined : "hover:underline"}>
                  {b.nome}
                </Link>
              )}
            </span>
          );
        })}
      </nav>
    </>
  );
};
