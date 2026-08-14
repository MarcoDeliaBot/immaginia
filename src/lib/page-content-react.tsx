// ─────────────────────────────────────────────────────────────────────────────
// DAI BLOCCHI ALLA PAGINA, IN REACT (voce 90).
//
// La home è un file HTML letto da disco e manipolato come stringa, e per lei
// esiste `page-content-html.ts`. Le altre pagine modificabili sono componenti
// React: qui non c'è nessuna stringa da cucire, e non deve nascerne una.
//
// ── PERCHÉ QUESTO MODULO È PIÙ SICURO DI QUELLO PER LA HOME ──
// Là il markup si costruisce concatenando testo, e la difesa è `escapeHtml`
// applicata a mano su ogni campo: funziona finché **qualcuno si ricorda** di
// chiamarla. Qui il testo passa da React, che lo inserisce come nodo di testo:
// `<script>` scritto in un titolo finisce a schermo come lettere, e non c'è
// nessuna riga da ricordarsi di scrivere. L'iniezione non è respinta, è
// **impossibile da esprimere** — l'unico tipo di difesa che non si dimentica.
//
// Le classi sono quelle di `immaginia-landing.css` (`.page-block*`), già usate
// dalla home: una sezione pubblicata si presenta uguale su tutte le pagine.
//
// ⚠️ Qui **non** si applica il tema. I token del tema (`--page-accent` e
// compagni) oggi li legge solo `.page-block*`, e `--page-scale` non li legge
// nessuno: portarli sull'involucro di ogni pagina prometterebbe un tema di
// pagina che non esiste. È lavoro di un'altra voce.
// ─────────────────────────────────────────────────────────────────────────────
import {
  bloccoVisibile,
  type PageBlock,
  type PageContent,
} from "@/lib/page-content";
import { ImgSemplice } from "@/components/img-semplice";

/**
 * Il testo di una sezione riscritta dal pannello, o quello originale.
 *
 * Il predefinito è **obbligatorio** e non ha caso vuoto: una pagina deve saper
 * esistere senza database, e il modo per garantirlo è non permettere di
 * chiamare questa funzione senza dire che cosa mostrare quando non c'è niente.
 */
export const testoSezione = (
  contenuto: PageContent | null,
  sezione: string,
  campo: "heading" | "body",
  predefinito: string,
): string => {
  const scritto = contenuto?.sections?.[sezione]?.[campo];
  return typeof scritto === "string" && scritto.trim() ? scritto : predefinito;
};

/**
 * La riscrittura di una sezione, oppure `null` se non ce n'è una.
 *
 * Serve dove il testo originale **non è una stringa** ma JSX con dentro il suo
 * stile — `<span className="em">Gratis.</span>`, un `<br />` voluto. Lì
 * `testoSezione` non si può usare: chiederebbe un predefinito di tipo stringa e
 * appiattirebbe la grafica anche quando nessuno ha riscritto niente. Con questa
 * il predefinito resta il JSX di partenza, intatto.
 */
export const riscrittura = (
  contenuto: PageContent | null,
  sezione: string,
  campo: "heading" | "body",
): string | null => {
  const scritto = contenuto?.sections?.[sezione]?.[campo];
  return typeof scritto === "string" && scritto.trim() ? scritto : null;
};

const Blocco = ({ blocco }: { blocco: PageBlock }) => {
  const heading = (blocco.heading ?? "").trim();
  const body = (blocco.body ?? "").trim();
  const label = (blocco.ctaLabel ?? "").trim();
  const href = (blocco.ctaHref ?? "").trim();
  const image = (blocco.image ?? "").trim();
  // Un blocco senza titolo né testo non è una sezione: è spazio vuoto in mezzo
  // alla pagina. Meglio non renderlo affatto.
  if (!heading && !body) return null;

  return (
    <article className="page-block">
      {image ? (
        // `alt` vuoto di proposito: è un'immagine decorativa scelta dal
        // pannello, e un testo alternativo inventato da noi sarebbe una
        // descrizione falsa letta ad alta voce da uno screen reader.
        <ImgSemplice
          className="page-block__img"
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
        />
      ) : null}
      {heading ? <h2 className="page-block__title">{heading}</h2> : null}
      {body ? <p className="page-block__body">{body}</p> : null}
      {label && href ? (
        <a className="btn btn-magia page-block__cta" href={href}>
          {label}
        </a>
      ) : null}
    </article>
  );
};

/**
 * Le sezioni pubblicate dal pannello. `null` se non ce n'è nessuna visibile:
 * una sezione vuota in fondo a una landing è peggio di nessuna sezione.
 */
export const BlocchiPagina = ({
  contenuto,
}: {
  contenuto: PageContent | null;
}) => {
  // `bloccoVisibile` e' la stessa funzione che decide se si puo'
  // pubblicare: se qui filtrassimo diversamente, il pannello potrebbe dire
  // «Pubblicato» per qualcosa che questa funzione poi non disegna.
  const visibili = (contenuto?.blocks ?? []).filter(bloccoVisibile);
  if (!visibili.length) return null;

  return (
    <section className="sec container page-blocks" data-od-id="page-blocks">
      {visibili.map((blocco, indice) => (
        <Blocco key={blocco.id || `blocco-${indice}`} blocco={blocco} />
      ))}
    </section>
  );
};
