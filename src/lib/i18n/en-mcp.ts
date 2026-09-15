// ─────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELLA SCHEDA MCP, IN UN PEZZO PROPRIO (24/8).
//
// Fino a oggi vivevano in `en-account.ts`: la scheda delle chiavi stava in
// /account, e la registrazione della pagina account copriva anche lei. Il 24/8
// la scheda è entrata nel pannello di controllo (decisione di Marco): il suo
// dizionario la segue, e lo registra la scheda stessa (`admin-mcp-panel.tsx`)
// al momento dell'import — così le stringhe esistono ovunque la scheda venga
// montata, e la pagina account non paga più chiavi che non mostra.
//
// ── ⚠️ NESSUNO LE IMPORTA DA `en.ts`, NEMMENO COME TIPO ──
// Vale la regola di tutti i pezzi: il tipo si compone in `chiavi.ts`, che a
// runtime non c'è.
//
// Le chiavi si chiamano `mcp.*` e NON più `account.mcp*`, e non è cosmesi:
// `preferenza-contatti.tsx` costruisce `t(\`account.contatti.${…}\`)` a
// runtime, e il cancello dei pezzi (check-quality-budgets) tratta — giustamente
// — chi costruisce una chiave col prefisso di un pezzo come se le usasse
// tutte. Con il prefisso `account.` questo pezzo sarebbe diventato un obbligo
// per la pagina account, cioè proprio il peso che il trasloco toglie. Il
// rinomino è passato per TUTTI i 35 dizionari tradotti e per ogni punto d'uso.
// ─────────────────────────────────────────────────────────────────────────────
export const enMcp = {
  "mcp.title": "MCP access keys",
  "mcp.desc": "Create a 90-day key for the Immaginia MCP server, for clients configured with a file (Claude Desktop, Cursor, Codex — ChatGPT connects on its own via OAuth). The key reads and creates your projects, uploads your images, queues validated editor commands and carries the console tools. You can revoke it at any time.",
  "mcp.name": "Key name",
  "mcp.create": "Create key",
  "mcp.copyOnce": "Copy this key now: it will not be shown again.",
  "mcp.copy": "Copy",
  "mcp.empty": "No active MCP keys.",
  "mcp.expires": "Expires {date}",
  "mcp.revoke": "Revoke",
  "mcp.copied": "Key copied",
  "mcp.limit": "You can keep up to 5 active keys. Revoke one first.",
  "mcp.confirmRevoke": "Revoke this MCP key? Connected agents will stop working immediately.",
} as const;

