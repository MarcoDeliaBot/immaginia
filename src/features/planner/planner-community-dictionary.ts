// ─────────────────────────────────────────────────────────────────────────────
// LA REGISTRAZIONE DEL DIZIONARIO COMMUNITY — UN MODULO, UN EFFETTO (voce 125).
//
// Esiste per separare due cose che avevo confuso: **mostrare** le stringhe e
// **renderle disponibili**. La presentazione (`planner-community-parts.tsx`)
// torna pura — componenti che ricevono il testo da una prop tipata e non
// toccano il dizionario — e l'effetto collaterale vive qui, dichiarato nel
// nome del file.
//
// ⚠️ UNA SOLA VOLTA, E IN UN SOLO POSTO. Prima la chiamata stava sia in
// `planner-community-parts.tsx` sia in `planner-studio-dialog.tsx`: due
// registrazioni per un effetto solo. `registraDizionarioExtra` deduplica per
// IDENTITÀ di riferimento, quindi la seconda era già un non-fare — ma un
// non-fare scritto due volte è una cosa che il prossimo lettore deve
// verificare, e questo modulo esiste perché non debba.
//
// Lo importa **soltanto** la radice della superficie, `planner-studio-dialog`,
// che il cockpit carica con `dynamic()`: così le 48 stringhe restano nel chunk
// della Community e fuori dal pacchetto iniziale di editor e dashboard.
// ─────────────────────────────────────────────────────────────────────────────

import { enCommunity } from "@/lib/i18n/en-community";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

registraDizionarioExtra(enCommunity);
