// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DEL BRAND KIT, FUORI DAL PACCHETTO INIZIALE (8/8, voce 32).
//
// `en.ts` e' l'unico dizionario dentro il pacchetto iniziale, e lo scarica
// OGNI pagina: una superficie che l'editor non mostra mai non deve farsi
// pagare le sue stringhe da chi apre la home o la dashboard.
// ──────────────────────────────────────────────────────────────────────────────
export const enBrandKit = {
  "brand.title": "Brand kit",
  "brand.subtitle": "Your logo, colours, fonts and contacts — ready while you design, so you stop looking for them.",
  "brand.empty.title": "Nothing here yet",
  "brand.empty.body": "Add your colours first: they are the ones you look for every time.",
  "brand.name": "Brand name",
  "brand.namePlaceholder": "e.g. Aurora Bakery",
  "brand.colors": "Colours",
  "brand.colorsHint": "Up to {n}. They appear in the editor colour picker, under «Your brand».",
  "brand.colorAdd": "Add colour",
  "brand.colorRemove": "Remove colour {c}",
  "brand.colorInvalid": "That is not a colour: try #ff0000 or rgb(255,0,0).",
  "brand.colorDuplicate": "This colour is already in your kit.",
  "brand.colorsFull": "Eight is the limit: a longer list is a history of attempts, not a palette.",
  "brand.logo": "Logo",
  "brand.logoHint": "PNG with transparency works best on any background.",
  "brand.logoRemove": "Remove logo",
  "brand.fonts": "Fonts",
  "brand.fontHeading": "Headings",
  "brand.fontBody": "Body text",
  "brand.fontNone": "Not chosen",
  "brand.contacts": "Contacts",
  "brand.contactsHint": "What goes on a flyer or a business card.",
  "brand.email": "Email",
  "brand.phone": "Phone",
  "brand.site": "Website",
  "brand.save": "Save brand kit",
  "brand.saved": "Brand kit saved.",
  "brand.saveFailed": "Not saved: the brand kit service is unavailable.",
  "brand.completeness": "{n}% complete",
  "brand.nav": "Brand kit",
  "brand.addKit": "Add a brand",
  "brand.untitled": "Brand with no name",
  "brand.saveError": "It could not be saved. Try again in a moment.",
  "brand.tema.esporta": "Export theme",
  "brand.tema.importa": "Import theme",
  "brand.tema.importataOk": "Theme imported",
  "brand.tema.importataCon": "Theme imported (exported on {data})",
  "brand.tema.formato": "That file is not a recognizable theme",
  "brand.tema.versione": "Unknown file version",
  "brand.tema.vuoto": "The file contains no usable theme",
  "brand.tema.offlineCoda": "You're offline: the theme is saved on this device and will sync when you're back",
  "brand.tema.offlineOk": "The theme edited offline is back online",
  "brand.tema.regola": "Last change wins"
} as const;

