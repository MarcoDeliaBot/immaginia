// I blocchi di un articolo, resi in HTML.
//
// Sta qui e non dentro le pagine perché lo usano sia l'indice (per l'anteprima)
// sia l'articolo: duplicarlo vorrebbe dire due punti da tenere allineati a ogni
// ritocco tipografico.
//
// Nessun `dangerouslySetInnerHTML` da nessuna parte: il contenuto è strutturato
// e l'HTML lo genera questo file. È la regola del progetto — una pagina pubblica
// non può rompersi né diventare un rischio per via di ciò che qualcuno ha
// scritto in un campo.
import type { BlocoArticolo } from "@/lib/blog";

export const BloccoArticolo = ({ blocco }: { blocco: BlocoArticolo }) => {
  switch (blocco.tipo) {
    case "titolo":
      return (
        <h2 className="mt-10 text-[26px] font-bold leading-tight text-foreground">
          {blocco.testo}
        </h2>
      );
    case "sottotitolo":
      // L'H3 della piramide (voce 265): sotto un H2, mai al posto di uno.
      return (
        <h3 className="mt-8 text-[21px] font-semibold leading-snug text-foreground">
          {blocco.testo}
        </h3>
      );
    case "immagine":
      // L'immagine dentro il corpo (voce 265): `alt` arriva obbligatorio dalla
      // sanificazione, la didascalia e i tag ci sono quando il JSON li porta.
      // `<img>` e non `next/image`: le immagini dell'AI passano da /api/files,
      // e la larghezza piena del corpo è già la misura giusta.
      return (
        <figure className="mt-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={blocco.src}
            alt={blocco.alt}
            loading="lazy"
            className="w-full rounded-xl border border-border"
          />
          {(blocco.didascalia || (blocco.tags && blocco.tags.length > 0)) && (
            <figcaption className="mt-2 text-[14px] leading-snug text-muted-foreground">
              {blocco.didascalia}
              {blocco.tags && blocco.tags.length > 0 && (
                <span className="mt-1 block">Tag: {blocco.tags.join(", ")}</span>
              )}
            </figcaption>
          )}
        </figure>
      );
    case "paragrafo":
      // 18px e interlinea larga: è un testo lungo, e la regola del progetto sui
      // testi grandi vale a maggior ragione dove si legge per due minuti.
      return (
        <p className="mt-4 text-[18px] leading-[1.75] text-foreground">{blocco.testo}</p>
      );
    case "elenco":
      return (
        <ul className="mt-4 list-disc space-y-2 pl-6 text-[18px] leading-[1.7] text-foreground">
          {blocco.voci.map((voce) => (
            <li key={voce}>{voce}</li>
          ))}
        </ul>
      );
    case "citazione":
      return (
        <blockquote className="mt-6 border-l-4 border-violet-300 bg-muted px-5 py-4 text-[17px] leading-[1.7] text-foreground">
          {blocco.testo}
          {blocco.fonte && (
            <span className="mt-2 block text-[14px] font-semibold text-muted-foreground">
              — {blocco.fonte}
            </span>
          )}
        </blockquote>
      );
    case "tabella":
      // La tabella scorre dentro il suo contenitore invece di allargare la
      // pagina: su telefono una tabella a due colonne ci sta, a quattro no, e
      // una pagina che scorre in orizzontale si legge come rotta.
      return (
        <div className="mt-5 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[380px] border-collapse text-[16px]">
            <thead>
              <tr className="bg-muted text-left">
                {blocco.intestazioni.map((h) => (
                  <th key={h} className="px-4 py-3 font-bold text-foreground">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {blocco.righe.map((riga) => (
                <tr key={riga.join("|")} className="border-t border-border">
                  {riga.map((cella, i) => (
                    <td
                      key={`${riga.join("|")}-${i}`}
                      className={
                        i === 0
                          ? "px-4 py-3 text-foreground"
                          : "px-4 py-3 font-semibold tabular-nums text-foreground"
                      }
                    >
                      {cella}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return null;
  }
};
