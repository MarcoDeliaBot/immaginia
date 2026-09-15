// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELLE CRITICHE, FUORI DAL PACCHETTO INIZIALE (9/8, voce 32).
//
// `en.ts` e' l'unico dizionario dentro il pacchetto iniziale, e lo scarica OGNI
// pagina: una superficie che l'editor non mostra mai non deve farsi pagare le
// sue stringhe da chi apre la home o la dashboard.
//
// ⚠️ Queste dodici sono uscite per **pagare** la barra dell'editor legata
// all'account: quella funzione e' costata 183 byte compressi contro 99 di
// margine, e il tetto non si alza. Le mostra una sola superficie — la pagina
// pubblica di un disegno — e nessun pezzo dell'editor le nomina, ne' iniziale
// ne' differito: verificato prima di muoverle, perche' un pezzo differito che
// le registrasse le rimetterebbe nel conteggio e il guadagno sarebbe zero.
// ──────────────────────────────────────────────────────────────────────────────
export const enCritique = {
  "critique.title": "Ask for a critique",
  "critique.intro": "Five aspects, and two things to write: what already works and what you would change. No scores without words.",
  "critique.strength": "What already works",
  "critique.suggestion": "What you would change, and how",
  "critique.send": "Send the critique",
  "critique.sent": "Sent. Thank you: a critique written like this teaches something.",
  "critique.own": "This is your work: a critique of yourself would not be a critique.",
  "critique.received": "Critiques received",
  "critique.none": "No critiques yet. Be the first: it takes two minutes and it is worth more than a like.",
  "critique.summary": "Average of {n} critiques",
  "critique.unreliable": "Too few answers for the average to mean much.",
  "critique.login": "Sign in to write a critique.",
} as const;

