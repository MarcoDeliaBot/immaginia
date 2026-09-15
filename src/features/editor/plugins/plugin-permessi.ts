// ─────────────────────────────────────────────────────────────────────────────
// IL MODELLO DEI PERMESSI DEI PLUGIN (voce 9, tranche A1 — incarico 401).
//
// ⚠️ QUESTO È UN MODELLO, NON UNA DIFESA. Oggi un plugin gira con gli stessi
// poteri dell'editor: il manifesto dichiara cosa serve, il cancello verifica
// che la dichiarazione ci sia, ma NON c'è isolamento vero — nessun processo
// separato, nessun proxy, nessun limite a runtime. La promessa è che quando
// l'isolamento arriverà (tranche successiva, decisione di Marco), il modello
// sarà già lì a dirgli cosa fermare.
//
// ── COME FUNZIONA ──
// Ogni plugin del manifesto dichiara i suoi PERMESSI: le scope di cui ha
// bisogno per funzionare. Un plugin senza `permessi` è RIFIUTATO dal
// cancello del manifesto — non parte nemmeno.
// Chi verifica un'azione a runtime chiama `verificaPermessi(plugin, azione)`
// e riceve `true` solo se l'azione è dentro le scope dichiarate.
// ─────────────────────────────────────────────────────────────────────────────

/** Le scope che un plugin può dichiarare. */
export const SCOPE_PERMESSI = [
  "read:canvas",
  "write:canvas",
  "read:project",
  "write:project",
  "network",
  "storage:local",
  "ui:panel",
  "ui:rail",
] as const;

export type ScopePermessi = (typeof SCOPE_PERMESSI)[number];

export const SCOPE_PERMESSI_VALIDI: ReadonlySet<string> = new Set(SCOPE_PERMESSI);

/** I permessi dichiarati da un plugin. */
export interface PermessiPlugin {
  readonly scopes: readonly ScopePermessi[];
  /** Le rotte esterne che il plugin contatta (solo se `network` è dichiarato). */
  readonly rotte?: readonly string[];
}

/** Le azioni che il runtime può chiedere a un plugin. */
export type AzionePlugin =
  | { tipo: "read"; target: "canvas" | "project" }
  | { tipo: "write"; target: "canvas" | "project" }
  | { tipo: "network"; url: string }
  | { tipo: "storage"; operazione: "read" | "write" }
  | { tipo: "ui"; superficie: "panel" | "rail" };

/** Verifica che tutte le scope dichiarate siano valide. */
export const permessiValidi = (scopes: readonly string[]): scopes is readonly ScopePermessi[] =>
  scopes.every((s) => SCOPE_PERMESSI_VALIDI.has(s));

/** Il cancello: un'azione è dentro le scope dichiarate? */
export const azioneConsentita = (
  permessi: PermessiPlugin,
  azione: AzionePlugin,
): boolean => {
  switch (azione.tipo) {
    case "read":
      return permessi.scopes.includes(`read:${azione.target}` as ScopePermessi);
    case "write":
      return permessi.scopes.includes(`write:${azione.target}` as ScopePermessi);
    case "network": {
      if (!permessi.scopes.includes("network")) return false;
      // se il plugin dichiara rotte, l'URL deve combaciare con una di esse
      if (permessi.rotte?.length) {
        return permessi.rotte.some((rotta) => azione.url.startsWith(rotta));
      }
      return true;
    }
    case "storage":
      return permessi.scopes.includes("storage:local");
    case "ui":
      return permessi.scopes.includes(
        azione.superficie === "panel" ? "ui:panel" : "ui:rail",
      );
  }
};
