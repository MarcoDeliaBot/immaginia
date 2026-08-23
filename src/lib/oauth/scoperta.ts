import {
  AMBITI_OAUTH,
  AMBITI_RICHIEDIBILI,
  METODO_PKCE,
} from "@/lib/oauth/protocollo";
import { indirizziOauth } from "@/lib/oauth/indirizzi";

// ─────────────────────────────────────────────────────────────────────────────
// I DUE DOCUMENTI DI SCOPERTA (2/8)
//
// Sono costruiti da funzioni pure, e le rotte si limitano a servirli. Il motivo
// è che un documento di discovery sbagliato non fallisce: risponde 200 con
// dentro un campo in meno, e il client se ne va senza dire niente. Un test
// unitario può leggere questi oggetti e pretendere che i campi obbligatori ci
// siano; una rotta che li costruisce dentro di sé no.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Protected Resource Metadata (RFC 9728).
 *
 * ⚠️ `resource` DEVE essere l'identificatore della risorsa, non l'URL del
 * documento. È la confusione più comune, e ha una conseguenza precisa: il
 * client mette in `resource=` quello che legge qui, e noi confrontiamo quel
 * valore col destinatario del token. Se qui ci finisse l'URL del `.well-known`,
 * ogni token nascerebbe con il destinatario sbagliato e nessun controllo
 * fallirebbe — combacerebbero fra loro, e sarebbero entrambi sbagliati.
 */
export const metadatiRisorsaProtetta = () => {
  const i = indirizziOauth();
  return {
    resource: i.risorsa,
    // MCP 2026-07-28 lo irrigidisce da OPTIONAL (RFC 9728) a MUST, con almeno
    // un elemento: senza, un client conforme non sa a chi chiedere il token.
    authorization_servers: [i.emittente],
    resource_name: "Immaginia MCP",
    // ⚠️ QUI `offline_access` NON C'È, E NELL'ALTRO DOCUMENTO SÌ.
    // Non è una svista, è l'unico modo di rispettare due specifiche che si
    // contraddicono:
    //   · MCP 2026-07-28 (security considerations): i server MCP «SHOULD NOT»
    //     mettere `offline_access` fra gli `scopes_supported` della PRM o nel
    //     challenge — la PRM descrive che cosa protegge QUESTA risorsa, e la
    //     durata di una sessione non è un permesso su niente;
    //   · la documentazione OpenAI: se `offline_access` non compare negli
    //     `scopes_supported` dei metadata dell'authorization server, ChatGPT
    //     «may lose access after the original authorization expires».
    // Sono due documenti diversi che parlano di due cose diverse: dividerli
    // soddisfa entrambe alla lettera. Finché condividevano una sola costante
    // sembrava una scelta fra i due — e sarebbe stata una violazione in ogni
    // caso.
    scopes_supported: [...AMBITI_OAUTH],
    // Solo l'header `Authorization`. Gli altri due modi previsti dalla RFC 6750
    // — il parametro nella query e il campo nel corpo — mettono il token
    // nell'URL o nel form: finirebbe nei log del proxy e nella cronologia.
    // Il requisito 12 lo vieta, e il modo di vietarlo è non dichiararli.
    bearer_methods_supported: ["header"],
    // ⚠️ NESSUN `resource_documentation`, ED È UNA CORREZIONE.
    // Ci avevo messo `https://www.immaginia.com/docs/MCP`, che risponde 404:
    // `docs/MCP.md` vive nel repository, non sul sito. Il campo è OPTIONAL in
    // RFC 9728, e un campo assente è onesto — mentre un collegamento rotto lo
    // segue qualcuno: ChatGPT lo mostra come «saperne di più» accanto alla
    // richiesta di permesso. Trovato interrogando la produzione dopo il
    // deploy, non rileggendo il codice.
  };
};

/**
 * Authorization Server Metadata (RFC 8414).
 *
 * ⚠️ QUI MANCA `client_id_metadata_document_supported`, ED È UNA SCELTA.
 *
 * Nella revisione MCP 2026-07-28 la registrazione dinamica è `MAY` e porta
 * scritto «deprecated»; il meccanismo raccomandato è CIMD (Client ID Metadata
 * Documents), dove il `client_id` è l'URL di un documento che il client
 * pubblica. La documentazione OpenAI dice che ChatGPT **preferisce CIMD quando
 * l'authorization server dichiara di supportarlo**, e ripiega su DCR altrimenti.
 *
 * Abbiamo implementato solo la DCR, quindi questo flag non c'è: dichiararlo
 * senza saper leggere un documento CIMD manderebbe ChatGPT su una strada che
 * qui finisce contro un muro — e il ripiego non scatterebbe, perché il flag
 * dice il contrario. Non dichiarare una cosa che non si sa fare è l'unico modo
 * di far funzionare il ripiego.
 *
 * Resta un debito dichiarato: il giorno in cui la DCR verrà tolta davvero,
 * questo server va portato su CIMD.
 */
export const metadatiServerAutorizzazione = () => {
  const i = indirizziOauth();
  return {
    issuer: i.emittente,
    authorization_endpoint: i.autorizzazione,
    token_endpoint: i.token,
    registration_endpoint: i.registrazione,
    revocation_endpoint: i.revoca,
    // Qui `offline_access` c'è: vedi la spiegazione nella PRM, poco sopra.
    // È l'elenco di ciò che si può CHIEDERE a questo authorization server, e
    // chiedere di restare collegati è una richiesta legittima.
    scopes_supported: [...AMBITI_RICHIEDIBILI],
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    // `none` è il metodo dei client pubblici: nessun segreto, PKCE al suo
    // posto. È il caso di ChatGPT e di qualunque client che giri in un browser,
    // dove un `client_secret` sarebbe scritto in chiaro dentro la pagina.
    token_endpoint_auth_methods_supported: [
      "none",
      "client_secret_basic",
      "client_secret_post",
    ],
    revocation_endpoint_auth_methods_supported: ["none", "client_secret_basic"],
    // ⚠️ Un elenco con un elemento solo, e non è pigrizia: dichiarare anche
    // `plain` significherebbe permettere al client di scegliere di non essere
    // protetto. OAuth 2.1 lo ha tolto dalla specifica.
    code_challenge_methods_supported: [METODO_PKCE],
    // Niente `service_documentation`, per la stessa ragione della PRM.
  };
};

/**
 * Il `WWW-Authenticate` da mettere sui rifiuti (RFC 9728 §5.1).
 *
 * ⚠️ È IL PRIMO ANELLO DELLA CATENA. Un client conforme chiama `/mcp` senza
 * credenziali apposta, per farsi dire da qui dove trovare l'authorization
 * server. Senza `resource_metadata` vede «401» e si ferma: non ha nessun modo
 * di indovinare che questo server parli OAuth.
 *
 * `scope` è `SHOULD` nella specifica MCP, e la documentazione OpenAI dice che
 * ChatGPT lo usa per **spiegare alla persona che cosa sta per concedere**. Senza,
 * la schermata di collegamento è più povera, oppure il client chiede tutto.
 *
 * ⚠️ E `offline_access` NON entra mai in questo elenco: la specifica MCP dice
 * `SHOULD NOT` per il challenge esattamente come per la PRM.
 */
export const sfidaAutenticazione = (
  ambitiRichiesti: readonly string[] = AMBITI_OAUTH,
  errore?: { codice: "insufficient_scope" | "invalid_token"; descrizione?: string },
): string => {
  const parti = [`Bearer realm="Immaginia MCP"`];
  if (errore) parti.push(`error="${errore.codice}"`);
  if (errore?.descrizione) {
    // Le virgolette dentro un parametro quoted-string romperebbero l'header:
    // meglio perderle che consegnare un header che nessuno riesce a leggere.
    parti.push(`error_description="${errore.descrizione.replace(/"/g, "'")}"`);
  }
  // ⚠️ SI ANNUNCIANO SOLO GLI AMBITI CHE QUESTO SERVER SA CONCEDERE.
  //
  // Difetto trovato il 2/8 lavorando al bridge, e introdotto la mattina stessa:
  // il 403 di una rotta che vuole `tickets:read` annunciava `scope="tickets:read"`.
  // Un client conforme fa esattamente quello che gli si dice — rifà il giro
  // chiedendo quell'ambito — e il nostro authorize risponde `invalid_scope`,
  // perché via OAuth quell'ambito non si concede. Cioè: l'header mandava il
  // client in un vicolo cieco, con la voce di chi sa la strada.
  //
  // Filtrare non è nascondere: se non resta niente da annunciare, il parametro
  // sparisce e resta la descrizione, che dice come si fa davvero (un token
  // personale). Un invito a riprovare una cosa impossibile è peggio del
  // silenzio.
  const annunciabili = ambitiRichiesti.filter((a) =>
    (AMBITI_OAUTH as readonly string[]).includes(a),
  );
  if (annunciabili.length) parti.push(`scope="${annunciabili.join(" ")}"`);
  parti.push(`resource_metadata="${indirizziOauth().metadatiRisorsa}"`);
  return soloLatin1(parti.join(", "));
};

/**
 * ⚠️ UN HEADER HTTP NON PUO' CONTENERE UNA FRECCIA, E IL PREZZO E' UN 500 (23/8).
 *
 * `Headers.set` converte il valore in ByteString: un carattere oltre 255 fa
 * lanciare `TypeError: Cannot convert argument to a ByteString`. Non e' un
 * header storto, e' un'eccezione — quindi la rotta che voleva rispondere
 * **403** risponde **500**, e il client legge «il server e' rotto» invece di
 * «non hai il permesso».
 *
 * Era vivo in produzione: la descrizione del 403 per gli ambiti non concedibili
 * via OAuth conteneva «Account → accesso MCP». Sei ambiti su nove passano di
 * li' (`tickets:*`, `users:*`, `moderation:propose`, `commands:write`), quindi
 * ogni rifiuto per ambito mancante su quelle rotte era un 500. L'ha trovato la
 * prova delle rotte del 23/8, non una persona: dal browser non si vede, perche'
 * ci si arriva solo con un token in mano.
 *
 * La frase e' stata riscritta in ASCII, ma la frase e' il sintomo: qui c'e' la
 * causa. Chi scrivera' la prossima descrizione — magari con un trattino lungo,
 * o le virgolette curve che un editor mette da solo — non deve poter rompere
 * una risposta di errore. Si sostituisce, non si tronca: un header monco si
 * legge male, ma almeno esce.
 */
const soloLatin1 = (testo: string): string =>
  testo.replace(/[^\u0000-\u00ff]/g, "?");

/** Se `true`, un giro di OAuth può ottenere questo ambito. */
export const concedibileViaOauth = (ambito: string): boolean =>
  (AMBITI_OAUTH as readonly string[]).includes(ambito);

/** Le intestazioni comuni: pubblici, cacheabili per poco, leggibili da browser. */
export const intestazioniScoperta = (): Record<string, string> => ({
  "Content-Type": "application/json",
  // Cinque minuti: abbastanza per non farsi interrogare a ogni chiamata,
  // abbastanza poco perché una correzione arrivi in giornata.
  "Cache-Control": "public, max-age=300",
  // Documenti pubblici per definizione: chiunque deve poterli leggere, anche
  // da una pagina. Qui `*` non concede niente — non c'è nessun segreto dentro
  // e nessun cookie viene inviato.
  "Access-Control-Allow-Origin": "*",
  "X-Content-Type-Options": "nosniff",
});
