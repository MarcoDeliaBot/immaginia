// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELL'AMMINISTRAZIONE, FUORI DAL PACCHETTO INIZIALE (12/9, voce 32).
// L'editor non le mostra mai: le registra la radice client di `app/admin`.
export const enAdmin = {
  "admin.tpl.modifica": "Edit content",
  "admin.tpl.confermaModifica": "You are about to edit the ORIGINAL “{nome}”: the catalog will publish your changes. To work on a copy, use “Clone”.",
  "admin.tpl.clona": "Clone",
  "admin.tpl.clonaInCorso": "Cloning…",
  "admin.tpl.clonaErrore": "Cloning failed: the template was not found or the server refused.",
  "admin.tpl.clonaSenzaMiniatura": "The clone was born without a thumbnail: the original's was not acceptable ({motivo}). The first save will regenerate it.",
  "admin.tpl.crea": "Create new",
  "admin.tpl.creaNome": "Template name",
  "admin.tpl.creaCategoria": "Category",
  "admin.tpl.creaConferma": "Create and open in the editor",
  "admin.tpl.creaErrore": "Creation failed: check the name and retry.",
  "admin.tpl.cat.post-instagram": "Instagram post",
  "admin.tpl.cat.storie-e-reel": "Stories and Reels",
  "admin.tpl.cat.poster-e-volantini": "Posters and Flyers",
  "admin.tpl.cat.presentazioni-e-banner": "Presentations and Banners",
  "admin.tpl.modificaAltrui": "Owned by {proprietario}: the editor only opens your own projects.",
  "admin.campagna.titolo": "Where people come from",
  "admin.campagna.sorgente": "Source",
  "admin.campagna.iscritti": "Sign-ups",
  "admin.campagna.finestra": "Sign-ups with a campaign: {n} in the last 30 days ({s} in total).",
  "admin.campagna.vuoto": "No campaigns in the last 30 days.",
  "admin.campagna.senzasorgente": "(no source)",
} as const;

export type enAdmin = typeof enAdmin;

