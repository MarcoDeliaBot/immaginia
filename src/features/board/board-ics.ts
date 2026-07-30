// ─────────────────────────────────────────────────────────────────────────────
// LE SCADENZE NEL TUO CALENDARIO (30/7 — punto 1 della lista di Marco).
//
// ── PERCHÉ UN FILE .ics E NON UN'INTEGRAZIONE ──
// Collegarsi a Google Calendar vuol dire OAuth, un consenso da rinnovare, e i
// permessi di scrittura sul calendario di qualcun altro — cioè una superficie
// di fiducia enorme per una funzione che serve a ricordarsi una data. Un file
// `.ics` è lo **standard**: lo aprono Google Calendar, Apple Calendar, Outlook
// e Thunderbird senza chiedere niente a nessuno, e non esce un solo dato in più
// di quello che l'utente ha scelto di esportare.
//
// ── QUELLO CHE ANCORA NON C'È, DETTO SUBITO ──
// Oggi il file si **scarica**, e la rotta pretende di essere loggati. Un
// *abbonamento* `webcal://` che tenga il calendario aggiornato da solo
// richiederebbe un indirizzo raggiungibile senza cookie — cioè un token
// firmato, come quello degli attestati. Il formato qui sotto è già pronto per
// quello (`REFRESH-INTERVAL`, UID stabili): manca solo la porta.
//
// ── LE REGOLE DEL FORMATO CHE SI SBAGLIANO IN SILENZIO ──
// Tre cose fanno rifiutare un file da Google senza dire perché:
//   1. le righe più lunghe di 75 ottetti vanno **spezzate** (RFC 5545 §3.1);
//   2. virgole, punti e virgola e barre nel testo vanno **protette**;
//   3. gli a capo dentro un campo diventano `\n` letterale, non una riga nuova.
// Nessuna delle tre dà errore qui: danno un calendario che «non si importa».
// ─────────────────────────────────────────────────────────────────────────────

export interface ScadenzaCalendario {
  id: string;
  titolo: string;
  /** Il giorno, in `YYYY-MM-DD`. Le schede hanno una data, non un orario. */
  giorno: string;
  bacheca: string;
  descrizione?: string;
  completata?: boolean;
  link?: string;
}

/**
 * Protegge un testo per un campo iCalendar.
 *
 * L'ordine conta: la barra rovesciata si raddoppia **per prima**, o le barre
 * aggiunte dai passi successivi verrebbero raddoppiate a loro volta.
 */
export const proteggiIcs = (testo: string): string =>
  testo
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

/**
 * Spezza una riga a 75 ottetti, come pretende l'RFC.
 *
 * Si contano gli **ottetti** e non i caratteri: «à» ne occupa due in UTF-8, e
 * un file pieno di accenti — cioè qualunque file italiano — supererebbe il
 * limite pur sembrando corto. Le righe di continuazione cominciano con uno
 * spazio, che è ciò che le lega alla precedente.
 */
export const spezzaRiga = (riga: string): string => {
  const byte = Buffer.from(riga, "utf8");
  if (byte.length <= 75) return riga;
  const pezzi: string[] = [];
  let inizio = 0;
  let limite = 75;
  while (inizio < byte.length) {
    let fine = Math.min(inizio + limite, byte.length);
    // Non si taglia MAI a metà di un carattere multi-byte: i byte di
    // continuazione hanno i bit alti `10`, e spezzare lì produce un file che
    // non è nemmeno UTF-8 valido.
    while (fine < byte.length && (byte[fine] & 0xc0) === 0x80) fine--;
    pezzi.push(byte.subarray(inizio, fine).toString("utf8"));
    inizio = fine;
    limite = 74; // le righe dopo la prima perdono un ottetto per lo spazio
  }
  return pezzi.join("\r\n ");
};

/** `YYYY-MM-DD` → `YYYYMMDD`. Torna `null` se la data non è una data. */
export const giornoIcs = (giorno: string): string | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(giorno.trim());
  if (!m) return null;
  const d = new Date(`${giorno}T00:00:00Z`);
  return Number.isFinite(d.getTime()) ? `${m[1]}${m[2]}${m[3]}` : null;
};

/** Il giorno dopo, per `DTEND`: in iCalendar la fine è **esclusiva**. */
export const giornoDopo = (giorno: string): string | null => {
  const base = giornoIcs(giorno);
  if (!base) return null;
  const d = new Date(`${giorno}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10).replace(/-/g, "");
};

/**
 * Il calendario completo.
 *
 * `adesso` arriva da fuori — mai `Date.now()` qui dentro: serve al campo
 * `DTSTAMP`, e una funzione che guarda l'orologio non si può misurare.
 *
 * Le schede **completate** non entrano: un calendario pieno di cose già fatte
 * è un calendario che si smette di guardare.
 */
export const costruisciIcs = (
  scadenze: ScadenzaCalendario[],
  adesso: number,
  nomeCalendario = "Immaginia",
): string => {
  const stamp = new Date(adesso).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const righe = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Immaginia//Bacheche//IT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${proteggiIcs(nomeCalendario)}`,
    // Ogni quanto un calendario abbonato ricontrolla. Un'ora e' il minimo che
    // Google rispetta davvero; chiedere meno non lo fa aggiornare di piu'.
    "X-PUBLISHED-TTL:PT1H",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
  ];

  for (const s of scadenze) {
    if (s.completata) continue;
    const inizio = giornoIcs(s.giorno);
    const fine = giornoDopo(s.giorno);
    if (!inizio || !fine) continue;
    righe.push(
      "BEGIN:VEVENT",
      // L'UID deve essere STABILE fra due esportazioni: se cambiasse, chi ha
      // un abbonamento vedrebbe l'evento cancellato e ricreato ogni ora —
      // notifiche comprese.
      `UID:${s.id}@immaginia.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${inizio}`,
      `DTEND;VALUE=DATE:${fine}`,
      `SUMMARY:${proteggiIcs(s.titolo || "Senza titolo")}`,
      `DESCRIPTION:${proteggiIcs(
        [s.descrizione, s.bacheca ? `Bacheca: ${s.bacheca}` : ""].filter(Boolean).join("\n"),
      )}`,
    );
    if (s.link) righe.push(`URL:${proteggiIcs(s.link)}`);
    righe.push("END:VEVENT");
  }

  righe.push("END:VCALENDAR");
  // CRLF, non `\n`: e' quello che dice l'RFC, ed e' quello che alcuni
  // programmi pretendono per accettare il file.
  return righe.map(spezzaRiga).join("\r\n") + "\r\n";
};
