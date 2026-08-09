import type { DatiConferma } from "@/features/legal/conferma-ordine";

// ─────────────────────────────────────────────────────────────────────────────
// Invio email transazionali — SMTP DI CASA come prima scelta (Marco 18/7:
// "il mail server lo abbiamo in casa" → RESEND non serve più).
// Config su Vercel: SMTP_HOST · SMTP_PORT (465 = SSL, 587 = STARTTLS) ·
// SMTP_USER · SMTP_PASS · EMAIL_FROM (es. "Immaginia <info@immaginia.com>").
// Consiglio deliverability: record SPF e DKIM sul dominio immaginia.com.
// Fallback: se SMTP non è configurato e c'è RESEND_API_KEY, passa da Resend.
// ─────────────────────────────────────────────────────────────────────────────

// Dal 26/7 la configurazione arriva PRIMA dal database (pannello Admin) e poi
// dalle variabili d'ambiente: se Marco cambia la porta dal pannello, quella è
// la volontà più recente e deve vincere su ciò che è rimasto su Vercel.
// L'ambiente resta la via di bootstrap, così il recupero password funziona
// anche su un database appena creato.
// ─────────────────────────────────────────────────────────────────────────────
// GLI ALLEGATI (9/8) — servono a una mail sola, e per obbligo di legge
//
// Li usa solo la conferma d'ordine, che deve portarsi dietro i Termini invece di
// collegarli: un collegamento non è un supporto durevole (Corte di giustizia,
// caso Content Services C-49/11), e senza il testo allegato non si potrebbe
// dimostrare quale contratto era applicabile il giorno dell'acquisto.
//
// ⚠️ Il parametro è FACOLTATIVO apposta. Passandolo, nodemailer costruisce un
// messaggio a più parti con i suoi confini MIME; non passandolo, il messaggio
// resta esattamente quello di prima. Le altre otto email non cambiano di un
// byte — e `tests/ticket-avviso.test.ts`, che legge il corpo grezzo dal socket,
// continua a leggere quello che leggeva.
// ─────────────────────────────────────────────────────────────────────────────
export interface Allegato {
  nomeFile: string;
  testo: string;
}

async function sendViaSmtp(
  to: string,
  fallbackFrom: string,
  subject: string,
  html: string,
  allegati?: Allegato[],
): Promise<boolean> {
  try {
    const { loadSmtpConfig } = await import("@/lib/server/smtp-store");
    const config = await loadSmtpConfig();
    if (!config.host) return false;

    const nodemailer = await import("nodemailer");
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.user ? { user: config.user, pass: config.pass } : undefined,
      // Stessa regola della prova di invio in /admin: la verifica del
      // certificato si abbassa **solo** se è stata scelta esplicitamente.
      // Averlo qui e non solo nella prova è ciò che rende «la prova
      // funziona» una promessa vera anche per le email reali.
      tls: { rejectUnauthorized: !config.allowSelfSigned },
    });
    await transporter.sendMail({
      from: config.from || fallbackFrom,
      to,
      subject,
      html,
      ...(allegati?.length
        ? {
            attachments: allegati.map((a) => ({
              filename: a.nomeFile,
              content: a.testo,
              contentType: "text/plain; charset=utf-8",
            })),
          }
        : {}),
    });
    return true;
  } catch {
    return false;
  }
}

async function sendViaResend(
  to: string,
  from: string,
  subject: string,
  html: string,
  allegati?: Allegato[],
): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        html,
        // Resend vuole il contenuto in base64. Se la riserva partisse senza
        // l'allegato, la conferma d'ordine arriverebbe SENZA i Termini: cioè
        // formalmente spedita e sostanzialmente incompleta, che è il caso
        // peggiore — nessun errore da nessuna parte.
        ...(allegati?.length
          ? {
              attachments: allegati.map((a) => ({
                filename: a.nomeFile,
                content: Buffer.from(a.testo, "utf8").toString("base64"),
              })),
            }
          : {}),
      }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

// Invio generico (feedback & co.): SMTP di casa prima, Resend di riserva
export async function sendEmail(opts: {
  to: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";
  const html = `<pre style="font-family:Inter,Arial,sans-serif;font-size:14px;line-height:1.6;color:#1A1533;white-space:pre-wrap">${opts.text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")}</pre>`;
  return (
    (await sendViaSmtp(opts.to, from, opts.subject, html)) ||
    (await sendViaResend(opts.to, from, opts.subject, html))
  );
}

export async function sendResetEmail(
  to: string,
  link: string,
): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:28px;color:#1A1533">
    <div style="font-size:22px;font-weight:800;margin-bottom:6px">
      <span style="color:#7C3AED">imm</span>aginia
    </div>
    <h2 style="font-size:19px;margin:18px 0 8px">Reimposta la tua password</h2>
    <p style="font-size:14px;line-height:1.6;color:#453F5C">
      Abbiamo ricevuto una richiesta di reimpostazione della password per questo
      indirizzo. Clicca il pulsante qui sotto entro <b>30 minuti</b>:
    </p>
    <p style="margin:26px 0">
      <a href="${link}"
         style="background:#7C3AED;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;display:inline-block">
        Scegli una nuova password
      </a>
    </p>
    <p style="font-size:12px;color:#6B6580;line-height:1.6">
      Se non hai richiesto tu il cambio, ignora questa email: la tua password
      resterà quella di sempre. Il link funziona una volta sola.
    </p>
  </div>`;

  const subject = "Reimposta la tua password — Immaginia";
  // SMTP di casa prima; Resend solo come rete di sicurezza
  return (
    (await sendViaSmtp(to, from, subject, html)) ||
    (await sendViaResend(to, from, subject, html))
  );
}

export async function sendVerifyEmail(
  to: string,
  link: string,
): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:28px;color:#1A1533">
    <div style="font-size:22px;font-weight:800;margin-bottom:6px">
      <span style="color:#7C3AED">imm</span>aginia
    </div>
    <h2 style="font-size:19px;margin:18px 0 8px">Conferma il tuo indirizzo email</h2>
    <p style="font-size:14px;line-height:1.6;color:#453F5C">
      Ci siamo quasi! Clicca il pulsante qui sotto per confermare che questa email
      è tua. Il link vale <b>48 ore</b>.
    </p>
    <p style="margin:26px 0">
      <a href="${link}"
         style="background:#7C3AED;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;display:inline-block">
        Conferma la mia email
      </a>
    </p>
    <p style="font-size:12px;color:#6B6580;line-height:1.6">
      Se non hai creato tu un account su Immaginia, ignora pure questa email.
    </p>
  </div>`;

  const subject = "Conferma la tua email — Immaginia";
  return (
    (await sendViaSmtp(to, from, subject, html)) ||
    (await sendViaResend(to, from, subject, html))
  );
}

// ── AVVISI DI SQUADRA (26/7) ────────────────────────────────────────────────
// Un invito e un passaggio in revisione sono cose che accadono mentre non stai
// guardando: senza un'email si scoprono per caso, giorni dopo.
//
// Non falliscono mai in modo rumoroso: se l'email non parte, l'invito è già
// registrato nel database e la persona lo vedrà comunque entrando. L'email è
// un avviso, non il meccanismo.

const shell = (
  title: string,
  body: string,
  action?: { label: string; href: string },
  // ⚠️ Il piè di pagina è un PARAMETRO dal 6/8 (voce 59): quello di default
  // dice «fai parte di un progetto su Immaginia», che per l'avviso di un
  // ticket è semplicemente falso — lo riceve il proprietario, e non c'entra
  // nessun progetto. Una riga sbagliata in fondo a una mail che si legge tutti
  // i giorni si smette di leggere, e con lei si smette di leggere la mail.
  piede = "Ricevi questa email perché fai parte di un progetto su Immaginia.",
) => `
  <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:28px;color:#1A1533">
    <div style="font-size:22px;font-weight:800;margin-bottom:6px">
      <span style="color:#7C3AED">imm</span>aginia
    </div>
    <h2 style="font-size:19px;margin:18px 0 8px">${title}</h2>
    <p style="font-size:14px;line-height:1.6;color:#453F5C">${body}</p>
    ${
      action
        ? `<p style="margin:26px 0">
             <a href="${action.href}"
                style="background:#7C3AED;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;display:inline-block">
               ${action.label}
             </a>
           </p>`
        : ""
    }
    <p style="font-size:12px;color:#6B6580;line-height:1.6">${piede}</p>
  </div>`;

const ROLE_WORDS: Record<string, string> = {
  approver: "Approvatore — puoi approvare o rimandare indietro il lavoro",
  editor: "Redattore — puoi lavorare al progetto e mandarlo in revisione",
  commenter: "Commentatore — puoi vedere e commentare",
};

/** Invito a un progetto. `false` se l'email non è partita: non è un errore. */
export async function sendTeamInviteEmail(opts: {
  to: string;
  projectName: string;
  role: string;
  invitedBy: string;
  link: string;
}): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";
  const html = shell(
    `${opts.invitedBy} ti ha aggiunto a «${opts.projectName}»`,
    `Il tuo ruolo: <b>${ROLE_WORDS[opts.role] ?? opts.role}</b>.`,
    { label: "Apri la bacheca", href: opts.link },
  );
  const subject = `Sei nel team di «${opts.projectName}» — Immaginia`;
  return (
    (await sendViaSmtp(opts.to, from, subject, html)) ||
    (await sendViaResend(opts.to, from, subject, html))
  );
}

/** Avviso di cambio colonna: lo riceve chi deve fare la mossa successiva. */
export async function sendStageEmail(opts: {
  to: string;
  projectName: string;
  from: string;
  to_: string;
  movedBy: string;
  link: string;
}): Promise<boolean> {
  const sender = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";
  const inReview = opts.to_ === "revisione";
  const html = shell(
    inReview
      ? `«${opts.projectName}» aspetta la tua revisione`
      : `«${opts.projectName}» è passato a ${opts.to_}`,
    inReview
      ? `${opts.movedBy} ha finito di lavorarci e l'ha mandato in revisione.`
      : `${opts.movedBy} l'ha spostato da ${opts.from} a <b>${opts.to_}</b>.`,
    { label: "Apri il progetto", href: opts.link },
  );
  const subject = inReview
    ? `Da rivedere: «${opts.projectName}» — Immaginia`
    : `«${opts.projectName}» → ${opts.to_} — Immaginia`;
  return (
    (await sendViaSmtp(opts.to, sender, subject, html)) ||
    (await sendViaResend(opts.to, sender, subject, html))
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// L'ADDEBITO NON È RIUSCITO (30/7)
//
// Fino a oggi nessuno avvisava nessuno: l'evento di Stripe non era ascoltato,
// e chi aveva semplicemente cambiato carta se ne accorgeva quando il Pro si
// spegneva. Questa mail è la metà gentile della decisione di Marco («tre giorni
// di tolleranza e blocco morbido»): la tolleranza serve a poco se in quei tre
// giorni la persona non sa che deve fare qualcosa.
//
// ── COME È SCRITTA, E PERCHÉ ──
// Non accusa e non minaccia. Nove volte su dieci è una carta scaduta, non
// qualcuno che se ne va: il tono è quello di un promemoria, il verbo è
// «aggiorna», e il pulsante porta dritto al posto dove si cambia la carta —
// non alla pagina dei prezzi, che sarebbe chiedere di ricomprare una cosa che
// ha già.
//
// Dice anche **cosa continua a funzionare**, perché è la domanda che si fa
// chiunque legga una mail così: i progetti restano aperti e scaricabili.
// ─────────────────────────────────────────────────────────────────────────────
export async function sendPaymentFailedEmail(opts: {
  to: string;
  nome: string | null;
  giorni: number;
}): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";
  const app = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.immaginia.com";
  const saluto = opts.nome ? `Ciao ${opts.nome}, ` : "Ciao, ";
  const html = shell(
    "Non siamo riusciti a rinnovare il tuo abbonamento",
    `${saluto}l'addebito di questo mese non è andato a buon fine — di solito è una
     carta scaduta o un massimale, e si risolve in un minuto.
     <br><br>
     <b>Per ${opts.giorni} giorni non cambia quasi niente:</b> i tuoi progetti restano
     aperti, li puoi modificare e scaricare come sempre. Restano sospese le funzioni
     Pro e la creazione di progetti nuovi, finché il pagamento non va a buon fine.
     <br><br>
     Se aggiorni il metodo di pagamento, tutto torna acceso da solo.`,
    { label: "Aggiorna il metodo di pagamento", href: `${app}/account` },
  );
  const subject = "Il pagamento non è riuscito — Immaginia";
  return (
    (await sendViaSmtp(opts.to, from, subject, html)) ||
    (await sendViaResend(opts.to, from, subject, html))
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// «GUARDA, DOVRESTI APPROVARE QUESTO» (30/7 — richiesta esplicita di Marco).
//
// ── PERCHE' NON RIUSA `sendStageEmail` ──
// Quella parla del FLUSSO DI REVISIONE: ha un «da» e un «a», e il testo dice
// che un progetto e' passato da uno stato all'altro. Qui non c'e' nessuno
// stato: c'e' una scheda su una bacheca, con un titolo scritto da una persona
// e magari una scadenza. Piegare l'altra funzione avrebbe voluto dire un «da»
// e un «a» finti in ogni chiamata.
//
// ── COSA CI STA DENTRO, E PERCHE' ──
// Il nome della bacheca e chi manda: una mail che dice solo «hai una scheda»
// obbliga ad aprire il link per capire di che lavoro si tratta, e chi la
// riceve al telefono in mezzo a un'altra cosa la rimanda a dopo — cioe' a mai.
// La scadenza, se c'e', sta nel testo: e' l'unica informazione che cambia
// l'ordine in cui si fanno le cose.
// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// «È ARRIVATO UN TICKET» (voce 59, 6/8 — chiesta da Marco)
//
// Questa mail ha un solo destinatario e un solo mestiere: **far sapere che c'è
// qualcuno che aspetta**. Il 6/8 due ticket sono rimasti in coda tre minuti
// l'uno dall'altro senza svegliare nessuno.
//
// ── COSA CI STA DENTRO, E PERCHÉ ──
// L'oggetto del ticket nel SOGGETTO della mail: una notifica che dice solo «hai
// un ticket» obbliga ad aprire il pannello per capire se è urgente, e chi la
// legge al telefono la rimanda a dopo. Il messaggio per intero nel corpo,
// perché nove volte su dieci basta quello per capire di cosa si tratta — e
// perché la voce 59 dice che l'indagine parte da lì.
// La priorità si vede: `alta` è rossa, ed è l'unica cosa che cambia l'ordine
// in cui si fanno le cose.
//
// ⚠️ IL TESTO DEL CLIENTE VA SEMPRE SCAPPATO. Ci arriva grezzo da un `textarea`
// pubblico: un `<script>` o un `<img onerror>` nel corpo del ticket
// diventerebbe HTML dentro la casella di posta di Marco. È lo stesso motivo per
// cui `sendEmail` fa `replace(/</g, "&lt;")` — qui vale per due campi.
// ─────────────────────────────────────────────────────────────────────────────
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function sendTicketAlertEmail(opts: {
  to: string;
  oggetto: string;
  categoria: string;
  priorita: string;
  daEmail: string | null;
  messaggio: string;
  link: string;
}): Promise<boolean> {
  const sender = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";
  const urgente = opts.priorita === "alta";
  const chi = opts.daEmail ? esc(opts.daEmail) : "account senza email in chiaro";
  const html = shell(
    `Nuova richiesta: «${esc(opts.oggetto)}»`,
    `Da <b>${chi}</b> · categoria <b>${esc(opts.categoria)}</b> · priorità
     <b style="color:${urgente ? "#DC2626" : "#453F5C"}">${esc(opts.priorita)}</b>
     <br><br>
     <span style="display:block;border-left:3px solid #7C3AED;padding-left:12px;white-space:pre-wrap">${esc(
       opts.messaggio,
     )}</span>`,
    { label: "Apri il ticket", href: opts.link },
    "Ricevi questa email perché sei il riferimento dell'assistenza di Immaginia.",
  );
  const subject = `${urgente ? "[urgente] " : ""}Ticket: ${opts.oggetto} — Immaginia`;
  return (
    (await sendViaSmtp(opts.to, sender, subject, html)) ||
    (await sendViaResend(opts.to, sender, subject, html))
  );
}

export async function sendCardEmail(opts: {
  to: string;
  bacheca: string;
  scheda: string;
  mittente: string;
  nota: string;
  scadenza: string | null;
  link: string;
}): Promise<boolean> {
  const sender = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";
  const quando = opts.scadenza ? ` Scadenza: <b>${opts.scadenza}</b>.` : "";
  const nota = opts.nota ? `<br><br>«${opts.nota}»` : "";
  const html = shell(
    `${opts.mittente} ti ha assegnato «${opts.scheda}»`,
    `Sulla bacheca <b>${opts.bacheca}</b>.${quando}${nota}`,
    { label: "Apri la scheda", href: opts.link },
  );
  const subject = `Da fare: «${opts.scheda}» — Immaginia`;
  return (
    (await sendViaSmtp(opts.to, sender, subject, html)) ||
    (await sendViaResend(opts.to, sender, subject, html))
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LA CONFERMA D'ORDINE (9/8) — l'unica email di questo file che è un DOCUMENTO
//
// Le altre otto avvisano: se non arrivano si perde una notifica. Questa è la
// prova di un contratto, e se non arriva l'art. 57 comma 4 del Codice del
// Consumo azzera quello che possiamo trattenere in caso di recesso, mentre
// l'art. 53 porta il termine per recedere a dodici mesi. Tutto quello che c'è
// dentro sta in `features/legal/conferma-ordine.ts`, che è puro e ha le sue
// prove voce per voce; qui resta solo il trasporto.
//
// ⚠️ Ed è l'unica che porta un ALLEGATO: i Termini nella versione accettata.
// Il perché sta nel commento sopra `allegatoTermini`.
//
// ⚠️ **ED È L'UNICA TRADOTTA.** Le altre otto sono in italiano fisso; questa
// esce in tutte e trentadue le lingue del prodotto. La prima stesura era
// italiana come le altre e l'avevo presentata a Marco come una scelta
// ragionata: lui l'ha respinta, e aveva ragione — un prodotto che parla
// trentadue lingue non può mandare l'unico documento contrattuale in una sola,
// e «non c'è da dove prendere la lingua» era un limite da togliere, non un
// motivo. La lingua adesso si registra col consenso all'ordine.
//
// Restano in italiano e inglese i **Termini allegati**: tradurre ventitré
// sezioni di contratto in trentadue lingue senza un avvocato è più pericoloso
// del problema che risolve, perché una clausola tradotta male vale — e vale
// contro di noi. La conferma, che è nella sua lingua, glielo dice.
//
// ── ⚠️ IL MOMENTO IN CUI PARTE ──
// L'art. 51 comma 7 dice «al più tardi prima che l'esecuzione del servizio abbia
// inizio». Chi la chiama la manda **subito dopo** aver registrato l'abbonamento,
// non prima, e la ragione è concreta: mandarla prima vorrebbe dire che un guasto
// del server di posta blocca l'attivazione di chi ha già pagato. Fra «il cliente
// riceve la conferma qualche centesimo di secondo dopo che la riga esiste» e «il
// cliente paga e non entra finché la posta non riparte», la prima è l'unica che
// non danneggia nessuno — e in quel frattempo il cliente è ancora sulla pagina
// di Stripe, quindi il servizio non ha davvero avuto inizio.
// ─────────────────────────────────────────────────────────────────────────────
export async function sendOrderConfirmationEmail(
  to: string,
  dati: DatiConferma,
): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? "Immaginia <info@immaginia.com>";
  // Caricato al bisogno: si porta dietro il testo integrale dei due documenti
  // legali, e non c'è ragione che il recupero della password lo tenga in
  // memoria. È lo stesso criterio con cui il webhook importa i suoi pezzi.
  const { costruisciConfermaOrdine } = await import(
    "@/features/legal/conferma-ordine"
  );
  const { testiConfermaDi } = await import(
    "@/features/legal/conferma-testi"
  );
  const { oggetto, html, allegato } = costruisciConfermaOrdine(
    dati,
    await testiConfermaDi(dati.lingua),
  );
  const allegati = [allegato];
  return (
    (await sendViaSmtp(to, from, oggetto, html, allegati)) ||
    (await sendViaResend(to, from, oggetto, html, allegati))
  );
}
