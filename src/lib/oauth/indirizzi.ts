// ─────────────────────────────────────────────────────────────────────────────
// GLI INDIRIZZI DEL FLUSSO OAUTH, IN UN POSTO SOLO (2/8)
//
// ⚠️ PERCHÉ NON SI RICAVANO DALLA RICHIESTA.
// La tentazione, in un handler, è costruire l'issuer da `request.url` o
// dall'header `Host`: funziona in locale e su ogni anteprima senza toccare
// niente. Ed è il modo classico di regalare un flusso OAuth: l'header `Host`
// lo scrive il client. Chi manda `Host: cattivo.example` si fa restituire un
// documento di discovery che dichiara `cattivo.example/oauth/authorize` come
// endpoint di autorizzazione — e un client che si fida della discovery ci
// manda l'utente.
//
// Quindi l'issuer viene da una variabile d'ambiente che scriviamo noi, con la
// costante canonica come ripiego. Su un'anteprima Vercel questo significa che
// la discovery indica comunque il sito vero: è corretto, perché il server MCP
// che stiamo proteggendo è quello.
// ─────────────────────────────────────────────────────────────────────────────

/** Il sito, senza barra finale. */
export const baseSito = (): string =>
  (process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com").replace(/\/+$/, "");

/**
 * L'emittente. Coincide con la radice del sito: è la scelta che tiene i
 * documenti `.well-known` nei percorsi semplici previsti da RFC 8414 senza il
 * segmento di percorso in coda.
 */
export const emittente = (): string => baseSito();

/**
 * ⚠️ LA RISORSA PROTETTA È QUESTA STRINGA, ED È QUELLA CHE FINISCE NEI TOKEN.
 * Un token emesso per `https://www.immaginia.com/mcp` non deve valere altrove;
 * il confronto lo fa `stessoDestinatario`, ma il valore nasce qui, una volta.
 */
export const risorsaMcp = (): string => `${baseSito()}/mcp`;

export const indirizziOauth = () => {
  const base = baseSito();
  return {
    emittente: emittente(),
    risorsa: risorsaMcp(),
    registrazione: `${base}/api/oauth/register`,
    autorizzazione: `${base}/oauth/authorize`,
    token: `${base}/api/oauth/token`,
    revoca: `${base}/api/oauth/revoke`,
    metadatiRisorsa: `${base}/.well-known/oauth-protected-resource/mcp`,
    documentazione: `${base}/docs/MCP`,
  };
};
