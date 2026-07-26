// ─────────────────────────────────────────────────────────────────────────────
// DAI BLOCCHI ALL'HTML DELLA LANDING (26/7).
//
// L'editor pagine esisteva già e salvava contenuti, ma **nessuna pagina li
// leggeva**: si poteva pubblicare e non vedere niente. Questo modulo chiude il
// cerchio — trasforma i blocchi in HTML e lo inserisce nella landing.
//
// Perché l'HTML lo scriviamo qui e non lo salviamo nel database: quello che si
// salva restano **contenuti** (titolo, testo, pulsante), mai markup. Il markup
// nasce qui, da noi, ogni volta. È la stessa ragione per cui l'editor non ha un
// campo HTML libero: se il markup arrivasse dal database, chiunque ottenga
// l'accesso admin lascerebbe uno script nel browser di ogni visitatore.
//
// Modulo puro: entra un contenuto, esce una stringa. Verificabile per intero.
// ─────────────────────────────────────────────────────────────────────────────

import {
  themeToCssVariables,
  type PageBlock,
  type PageContent,
} from "@/lib/page-content";

/** Il segnaposto dentro `_landing.html` dove finiscono i blocchi pubblicati. */
export const BLOCKS_MARKER = "<!-- BLOCCHI-EDITOR -->";

/**
 * Escape completo: qualunque cosa arrivi dai blocchi viene resa **testo**.
 * `sanitizePageContent` filtra già in ingresso, ma questa è la seconda porta:
 * se un giorno la prima si aprisse per un difetto, qui il markup resterebbe
 * comunque lettere sullo schermo invece che codice eseguito.
 */
export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const renderBlock = (block: PageBlock): string => {
  const heading = escapeHtml(block.heading ?? "").trim();
  const body = escapeHtml(block.body ?? "").trim();
  const label = escapeHtml(block.ctaLabel ?? "").trim();
  const href = escapeHtml(block.ctaHref ?? "").trim();
  const image = escapeHtml(block.image ?? "").trim();
  if (!heading && !body) return "";

  return [
    '<article class="page-block">',
    image
      ? `<img class="page-block__img" src="${image}" alt="" loading="lazy" decoding="async">`
      : "",
    heading ? `<h2 class="page-block__title">${heading}</h2>` : "",
    body ? `<p class="page-block__body">${body}</p>` : "",
    label && href
      ? `<a class="btn btn-magia page-block__cta" href="${href}">${label}</a>`
      : "",
    "</article>",
  ]
    .filter(Boolean)
    .join("\n");
};

/**
 * L'HTML della sezione con i blocchi visibili.
 * Stringa vuota se non c'è niente da mostrare: una sezione vuota sulla
 * homepage è peggio di nessuna sezione.
 */
export const renderPageBlocks = (content: PageContent | null): string => {
  const blocks = (content?.blocks ?? []).filter(
    (block) => block.visible !== false,
  );
  const rendered = blocks.map(renderBlock).filter(Boolean);
  if (!rendered.length) return "";

  return [
    '<section class="sec container page-blocks" data-od-id="page-blocks">',
    rendered.join("\n"),
    "</section>",
  ].join("\n");
};

/**
 * Le variabili del tema come attributo `style` per l'involucro della pagina.
 * Torna stringa vuota se non c'è un tema: senza, la landing usa i suoi colori
 * e non deve dipendere da questa tabella per essere leggibile.
 */
export const renderThemeStyle = (content: PageContent | null): string => {
  if (!content?.theme) return "";
  return Object.entries(themeToCssVariables(content.theme))
    .map(([name, value]) => `${name}: ${escapeHtml(String(value))}`)
    .join("; ");
};

/**
 * Inserisce i blocchi nel segnaposto. Se il segnaposto non c'è, l'HTML torna
 * **immutato**: meglio una landing senza le sezioni nuove che una landing
 * rotta da un inserimento a caso.
 */
export const injectPageBlocks = (
  html: string,
  content: PageContent | null,
): string => {
  if (!html.includes(BLOCKS_MARKER)) return html;
  return html.replace(BLOCKS_MARKER, renderPageBlocks(content));
};

/**
 * Riscrive il titolo e il testo di una sezione che esiste già nella landing.
 *
 * Si lavora sul markup con una sostituzione mirata invece di ricostruire la
 * sezione: la landing è HTML curato a mano, con classi e stili che non
 * vogliamo rigenerare. Qui si cambia **solo il testo dentro il primo `<h2>` e
 * il primo `<p>`** della sezione, lasciando intatto tutto il resto.
 *
 * Se la sezione non c'è, o non ha quei tag, l'HTML torna **immutato**: meglio
 * una riscrittura che non si applica che una pagina rotta.
 */
export const applySectionOverrides = (
  html: string,
  content: PageContent | null,
): string => {
  const sections = content?.sections;
  if (!sections) return html;

  let output = html;
  for (const [id, override] of Object.entries(sections)) {
    const heading = escapeHtml((override.heading ?? "").trim());
    const body = escapeHtml((override.body ?? "").trim());
    if (!heading && !body) continue;

    // La sezione va da `data-od-id="<id>"` fino al primo `</section>`.
    const start = output.indexOf(`data-od-id="${id}"`);
    if (start < 0) continue;
    const end = output.indexOf("</section>", start);
    if (end < 0) continue;
    let chunk = output.slice(start, end);

    if (heading) {
      chunk = chunk.replace(/(<h1[^>]*>)([\s\S]*?)(<\/h1>)/, `$1${heading}$3`);
      chunk = chunk.replace(/(<h2[^>]*>)([\s\S]*?)(<\/h2>)/, `$1${heading}$3`);
    }
    if (body) {
      chunk = chunk.replace(/(<p[^>]*>)([\s\S]*?)(<\/p>)/, `$1${body}$3`);
    }
    output = output.slice(0, start) + chunk + output.slice(end);
  }
  return output;
};
