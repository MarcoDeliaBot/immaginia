import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

// ─────────────────────────────────────────────────────────────────────────────
// OAUTH 2.1 PER IL SERVER MCP — LA PARTE CHE SI PUÒ PROVARE DA FERMA (2/8)
//
// Tutto quello che sta qui dentro è **puro**: nessun database, nessuna rete,
// nessun `Date.now()` nascosto. È voluto, e non è pulizia fine a se stessa.
// Le regole di sicurezza di un flusso OAuth sono cinque o sei confronti di
// stringhe, e sono esattamente le cose che nessuno riesce a provare quando
// stanno dentro una rotta: per vederle fallire servirebbe un client, un
// browser e un giro completo. Qui si vedono fallire in un test unitario.
//
// ⚠️ QUELLO CHE NON SI FA, E PERCHÉ
// Un access token JWT sarebbe stato più corto da scrivere e **impossibile da
// revocare**: un JWT è valido perché la firma torna, non perché qualcuno lo
// permetta ancora. Per revocarlo servirebbe comunque una lista in database da
// consultare a ogni chiamata — cioè esattamente il costo del token opaco, ma
// con in più la finestra in cui un token revocato continua a funzionare.
// Il requisito 7 chiede la revoca, quindi il token è opaco e la riga in
// database È il token. Come i PAT, che qui esistono già dal 30/7.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * ⚠️ GLI AMBITI CHE UN CLIENT OAUTH PUÒ OTTENERE, E SONO DUE.
 *
 * I PAT ne hanno otto (`API_TOKEN_SCOPES`): ticket, utenti, moderazione. Qui
 * ce ne sono due, e la differenza è deliberata — un PAT lo crea Marco dal suo
 * pannello sapendo cosa sta creando, mentre questo elenco è ciò che un client
 * sconosciuto può **chiedere da solo**, essendosi registrato da solo.
 *
 * Non è una scelta di comodo: `tickets:read` fa uscire le conversazioni del
 * supporto, `users:read` l'anagrafica, `moderation:propose` scrive nella coda
 * di chi approva. Nessuna di queste tre cose ha a che fare con «costruisci un
 * volantino», che è il motivo per cui ChatGPT si collega.
 *
 * Se un giorno servisse di più, si allarga QUI e in nessun altro posto: chi
 * concede legge questo elenco, chi verifica legge questo elenco.
 */
// ⚠️ `assets:write` E' ENTRATO IL 7/8, E NON E' UN ALLARGAMENTO DISTRATTO.
// Senza, il giro OAuth si sarebbe ROTTO nello stesso commit che lo ha creato:
// `immaginia_create_complete_project` — lo strumento predefinito di ChatGPT —
// carica immagini, e da oggi quella parte pretende `assets:write`. Un client
// OAuth ha `projects:write` e puo' gia' creare progetti: caricare le immagini
// che ci vanno dentro e' lo stesso gesto, non un potere nuovo. Resta un ambito
// A PARTE perche' un token PAT possa essere fatto senza — creare un foglio non
// costa niente, caricare file occupa spazio che si paga — e perche' il cliente
// debba comunque CHIEDERLO, e la persona lo veda scritto nel consenso.
export const AMBITI_OAUTH = ["projects:read", "projects:write", "assets:write"] as const;
export type AmbitoOauth = (typeof AMBITI_OAUTH)[number];

/** L'ambito concesso quando il client non ne chiede nessuno in particolare. */
export const AMBITO_PREDEFINITO: AmbitoOauth = "projects:read";

/**
 * ⚠️ `offline_access` NON DÀ ACCESSO A NIENTE, ED È PER QUESTO CHE STA FUORI
 * DA `AMBITI_OAUTH`.
 *
 * È il nome convenzionale con cui un client chiede «voglio poter continuare a
 * lavorare quando la persona non è davanti allo schermo», cioè un refresh
 * token. Qui il refresh token si emette sempre, quindi chiederlo non cambia
 * niente — ma va **accettato**, perché la documentazione OpenAI dice che
 * ChatGPT lo chiede quando lo vede negli `scopes_supported`, e un ambito
 * richiesto e non riconosciuto fa fallire l'autorizzazione con
 * `invalid_scope`: il giro morirebbe prima della pagina di consenso.
 *
 * Tenerlo fuori da `AMBITI_OAUTH` è la parte importante: `rileggiAmbiti`
 * filtra contro quell'elenco, quindi `offline_access` non può MAI diventare un
 * permesso sull'API. Se un giorno finisse dentro l'elenco sbagliato,
 * diventerebbe un ambito che concede — e nessuno se ne accorgerebbe, perché il
 * nome non somiglia a un permesso.
 */
export const AMBITO_RINNOVO = "offline_access";

/** Quello che un client può CHIEDERE. Diverso da quello che OTTIENE. */
export const AMBITI_RICHIEDIBILI = [...AMBITI_OAUTH, AMBITO_RINNOVO] as const;

export const PREFISSO_CODICE = "img_cod_";
export const PREFISSO_ACCESSO = "img_oat_";
export const PREFISSO_RINNOVO = "img_ort_";
export const PREFISSO_CLIENT = "img_cli_";

/**
 * Le durate, in millisecondi. Stanno insieme perché si leggono insieme: un
 * codice che vive quanto un token non è un codice, è un token con un altro
 * nome.
 */
export const DURATE = {
  /** Il codice di autorizzazione. La spec dice «massimo 10 minuti»; uno basta:
   *  il tempo fra il consenso e lo scambio è una redirezione del browser. */
  codice: 60_000,
  /** L'access token. Corto perché è quello che gira per la rete a ogni
   *  chiamata; il rinnovo esiste apposta per non farlo durare di più. */
  accesso: 60 * 60_000,
  /** Il refresh token. Oltre questo, si rifà il consenso. */
  rinnovo: 30 * 24 * 60 * 60_000,
} as const;

// ── I SEGRETI ────────────────────────────────────────────────────────────────

/**
 * 32 byte da `randomBytes` in base64url: 43 caratteri, gli stessi dei PAT.
 * Non è una coincidenza estetica — `authenticateApiToken` riconosce i due
 * formati con la stessa espressione, e un giorno in cui i due divergessero
 * sarebbe un giorno in cui uno dei due smette di funzionare in silenzio.
 */
export const generaSegreto = (prefisso: string): string =>
  `${prefisso}${randomBytes(32).toString("base64url")}`;

/**
 * ⚠️ L'UNICA FORMA IN CUI UN SEGRETO ENTRA NEL DATABASE.
 * Chi ruba il database non ottiene nessun token: ottiene delle impronte, che
 * non si presentano a `/mcp`. Vale per i codici, per gli access token e per i
 * refresh token — tutti e tre, senza eccezioni «tanto quello dura un minuto».
 */
export const improntaSegreto = (segreto: string): string =>
  createHash("sha256").update(segreto, "utf8").digest("hex");

/**
 * Le prime cifre, per farle vedere a una persona senza far vedere il token.
 * Serve al pannello e ai log: «img_oat_A3f…» identifica una riga, non apre
 * niente.
 */
export const abbrevia = (segreto: string): string => `${segreto.slice(0, 16)}…`;

/**
 * Confronto a tempo costante fra due stringhe. `===` su un segreto perde
 * al primo carattere diverso, e quel tempo si misura.
 */
export const confrontaSegreti = (a: string, b: string): boolean => {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  // `timingSafeEqual` esige la stessa lunghezza: confrontarla prima è
  // inevitabile e non è una perdita — la lunghezza di un token non è segreta.
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
};

// ── PKCE ─────────────────────────────────────────────────────────────────────

/**
 * ⚠️ SOLO `S256`, E `plain` È UN RIFIUTO, NON UN RIPIEGO.
 *
 * `plain` significa mandare il verificatore in chiaro nella prima richiesta:
 * chi la intercetta ha già tutto, e PKCE non protegge più niente. OAuth 2.1 lo
 * ha tolto dalla specifica. Accettarlo «per compatibilità» vorrebbe dire che un
 * client può scegliere di non essere protetto, e quella scelta la farebbe lui,
 * non noi.
 */
export const METODO_PKCE = "S256";

/** Il verificatore ammesso da RFC 7636: 43–128 caratteri dell'alfabeto unreserved. */
const VERIFICATORE = /^[A-Za-z0-9\-._~]{43,128}$/;

export const calcolaSfida = (verificatore: string): string =>
  createHash("sha256").update(verificatore, "ascii").digest("base64url");

export type EsitoPkce =
  | { ok: true }
  | { ok: false; motivo: "metodo-non-ammesso" | "verificatore-malformato" | "non-corrisponde" };

/**
 * Verifica il verificatore contro la sfida memorizzata al momento del consenso.
 *
 * ⚠️ I tre motivi sono distinti QUI e collassano in un solo `invalid_grant`
 * verso il client: dentro servono per capire, fuori sarebbero un oracolo che
 * dice a chi prova quale pezzo ha indovinato.
 */
export const verificaPkce = (
  verificatore: string,
  sfidaAttesa: string,
  metodo: string,
): EsitoPkce => {
  if (metodo !== METODO_PKCE) return { ok: false, motivo: "metodo-non-ammesso" };
  if (!VERIFICATORE.test(verificatore)) {
    return { ok: false, motivo: "verificatore-malformato" };
  }
  return confrontaSegreti(calcolaSfida(verificatore), sfidaAttesa)
    ? { ok: true }
    : { ok: false, motivo: "non-corrisponde" };
};

// ── LA REDIRECT URI ──────────────────────────────────────────────────────────

/**
 * ⚠️ CONFRONTO ESATTO, CARATTERE PER CARATTERE, E NIENTE ALTRO.
 *
 * Questa è la funzione che decide dove finisce il codice di autorizzazione. Se
 * sbaglia, il codice arriva a qualcun altro e il flusso è finito prima di
 * cominciare — con il consenso dell'utente regolarmente dato.
 *
 * Tutte le scorciatoie che sembrano ragionevoli sono buchi noti:
 *   - `startsWith` → `https://amico.it/cb` accetta `https://amico.it/cb.evil.com`
 *     e anche `https://amico.it/cb/../../qualsiasi`;
 *   - confrontare solo l'origine → un redirect aperto sul sito del client basta
 *     a rubare il codice;
 *   - normalizzare con `new URL()` → `https://a.it/cb` e `https://a.it/cb/`
 *     diventano diversi o uguali a seconda della versione di Node, e la
 *     sicurezza non può dipendere da questo.
 *
 * Quindi: la stringa registrata, uguale. RFC 6749 §3.1.2.3 e OAuth 2.1 dicono
 * la stessa cosa, ed è l'unica regola che non ha casi particolari.
 */
export const redirectAmmessa = (
  richiesta: string,
  registrate: readonly string[],
): boolean => registrate.some((r) => r === richiesta);

/**
 * Rilegge la colonna `redirectUris`, che è un array JSON.
 *
 * ⚠️ UN JSON ROTTO DEVE DARE UN ELENCO VUOTO, NON UN'ECCEZIONE.
 * Con l'elenco vuoto `redirectAmmessa` risponde `false` e il flusso si ferma
 * dicendo «redirect non registrata» — che è la verità. Un'eccezione, invece,
 * uscirebbe come 500 da una rotta che non se l'aspetta, e nel caso peggiore
 * porterebbe con sé il contenuto della colonna in un messaggio d'errore.
 */
export const leggiRedirect = (grezzo: string): string[] => {
  try {
    const v = JSON.parse(grezzo);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};

/**
 * Le redirect URI che accettiamo in **registrazione**. Qui la regola è più
 * larga (non sappiamo chi si registrerà) ma non è assente:
 *   - solo `https`, perché un codice che viaggia in chiaro è un codice regalato;
 *   - niente frammento, che RFC 6749 vieta esplicitamente;
 *   - niente credenziali nell'URL.
 *
 * `http://localhost` è ammesso perché serve a chi sviluppa un client in
 * locale, ed è il solo caso in cui la specifica lo prevede.
 */
export const redirectRegistrabile = (uri: string): boolean => {
  let u: URL;
  try {
    u = new URL(uri);
  } catch {
    return false;
  }
  if (u.hash !== "") return false;
  if (u.username !== "" || u.password !== "") return false;
  if (u.protocol === "https:") return true;
  return (
    u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1")
  );
};

// ── GLI AMBITI ───────────────────────────────────────────────────────────────

export type EsitoAmbiti =
  | { ok: true; ambiti: string[] }
  | { ok: false; sconosciuti: string[] };

/**
 * Legge il parametro `scope` (stringa separata da spazi, RFC 6749 §3.3).
 *
 * ⚠️ CHIEDERE UN AMBITO CHE NON ESISTE È UN ERRORE, NON UN SILENZIO.
 * La tentazione è filtrare e andare avanti: il client chiede
 * `projects:write tickets:read`, noi concediamo il primo e tacciamo sul
 * secondo. Poi lui prova a leggere i ticket, prende 403 e nessuno capisce
 * perché — perché nessuno gli ha mai detto di no. `invalid_scope` esiste per
 * questo, ed è previsto dalla specifica.
 */
export const leggiAmbiti = (grezzo: string | null | undefined): EsitoAmbiti => {
  const richiesti = (grezzo ?? "").split(/\s+/).filter(Boolean);
  if (!richiesti.length) return { ok: true, ambiti: [AMBITO_PREDEFINITO] };
  const sconosciuti = richiesti.filter(
    (a) => !(AMBITI_RICHIEDIBILI as readonly string[]).includes(a),
  );
  if (sconosciuti.length) return { ok: false, sconosciuti };
  // `Set` perché `projects:read projects:read` non deve diventare due ambiti.
  return { ok: true, ambiti: [...new Set(richiesti)] };
};

/**
 * ⚠️ GLI AMBITI CHE CONCEDONO DAVVERO, filtrati contro `AMBITI_OAUTH`.
 * È il punto in cui `offline_access` sparisce: è stato chiesto, è stato
 * concesso, ed è nato un refresh token — ma sull'API non apre niente.
 */

export const scriviAmbiti = (ambiti: readonly string[]): string => ambiti.join(" ");

export const rileggiAmbiti = (grezzo: string): AmbitoOauth[] =>
  grezzo
    .split(/\s+/)
    .filter((a): a is AmbitoOauth => (AMBITI_OAUTH as readonly string[]).includes(a));

// ── IL DESTINATARIO (RFC 8707) ───────────────────────────────────────────────

/**
 * ⚠️ IL TOKEN VALE PER UN SOLO POSTO, E QUESTA FUNZIONE DICE QUALE.
 *
 * Senza questo controllo, un token emesso per Immaginia è spendibile su
 * qualunque altro server MCP che si fidi dello stesso emittente — è il
 * «confused deputy» che la specifica MCP nomina per esteso. Il confronto
 * ignora la barra finale, perché `https://x/mcp` e `https://x/mcp/` sono lo
 * stesso posto e su questo i client non sono d'accordo fra loro.
 */
export const stessoDestinatario = (a: string, b: string): boolean => {
  const pulisci = (v: string) => v.trim().replace(/\/+$/, "").toLowerCase();
  return pulisci(a) === pulisci(b) && pulisci(a) !== "";
};

// ── GLI ERRORI ───────────────────────────────────────────────────────────────

/**
 * I codici di errore ammessi da RFC 6749 §5.2 e §4.1.2.1. Sono un elenco
 * chiuso perché un errore inventato («token-scaduto») non lo capisce nessun
 * client, e il client non fa l'unica cosa che dovrebbe fare: rifare il giro.
 */
export const ERRORI_OAUTH = [
  "invalid_request",
  "invalid_client",
  "invalid_grant",
  "unauthorized_client",
  "unsupported_grant_type",
  "invalid_scope",
  "access_denied",
  "server_error",
  "invalid_token",
  "insufficient_scope",
  // I due della registrazione dinamica (RFC 7591 §3.2.2). Stanno nello stesso
  // elenco perché escono dallo stesso costruttore: due elenchi separati
  // sarebbero due posti in cui dimenticarsi di aggiungere un codice.
  "invalid_redirect_uri",
  "invalid_client_metadata",
] as const;
export type ErroreOauth = (typeof ERRORI_OAUTH)[number];

/**
 * ⚠️ LA DESCRIZIONE NON CONTIENE MAI IL VALORE.
 *
 * Il requisito 12 dice «nessun token in URL, log o messaggi di errore», e il
 * posto in cui questa regola si viola per distrazione è proprio qui: «il token
 * xyz è scaduto» è un messaggio utilissimo e un segreto scritto in un log che
 * qualcuno leggerà. Questa funzione è l'unico modo previsto per costruire un
 * errore OAuth, e non accetta il valore nemmeno volendo.
 */
export const erroreOauth = (
  errore: ErroreOauth,
  descrizione?: string,
): { error: ErroreOauth; error_description?: string } =>
  descrizione ? { error: errore, error_description: descrizione } : { error: errore };
