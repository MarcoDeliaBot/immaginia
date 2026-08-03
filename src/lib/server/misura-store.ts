// ─────────────────────────────────────────────────────────────────────────────
// L'IDENTIFICATIVO DI GOOGLE ANALYTICS, CAMBIABILE DAL PANNELLO (3/8, voce 31).
//
// ── PERCHÉ NON BASTAVA UNA COSTANTE NEL CODICE ──
// Marco: «mettilo in /admin». Ha ragione, e il motivo è pratico: cambiare
// proprietà GA — o spegnere la misurazione — non deve richiedere un deploy né
// un giro su Vercel. È la stessa ragione per cui l'SMTP vive già lì.
//
// ── L'ORDINE DI PRECEDENZA, E PERCHÉ È QUESTO ──
//   1. quello che c'è nel pannello, se c'è;
//   2. altrimenti `NEXT_PUBLIC_GA_ID`, se impostata;
//   3. altrimenti l'identificativo predefinito di Immaginia.
// Il pannello vince perché è la cosa che si può cambiare in dieci secondi
// mentre il sito è vivo; l'ambiente resta la via di bootstrap, come per l'SMTP.
//
// ── ⚠️ UNA STRINGA VUOTA È UNA DECISIONE, NON UN VALORE MANCANTE ──
// Svuotare il campo nel pannello **spegne** Google Analytics. Se il vuoto
// ricadesse sul predefinito, non ci sarebbe nessun modo di spegnerlo dal
// pannello — e un interruttore che non spegne è peggio di nessun interruttore.
// Per questo il valore salvato si distingue fra «non c'è» (`null`) e «c'è, ed
// è vuoto» (`""`).
//
// ── ⚠️ SI LEGGE IN CACHE, E NON È UN'OTTIMIZZAZIONE ──
// Questa lettura sta nel layout RADICE, cioè su ogni pagina del sito. Senza
// cache sarebbe una query al database **per ogni visita** — che è esattamente
// il modo in cui il 26/7 è finita la quota di Neon. Cinque minuti di TTL: il
// tempo che passa fra il salvataggio nel pannello e l'effetto sul sito.
// ─────────────────────────────────────────────────────────────────────────────
import { ID_GA_PREDEFINITO } from "@/features/marketing/ga-host";
import { cachedPublicRead, TTL_PUBBLICO } from "@/lib/server/cached-read";
import { readSettings, writeSettings } from "@/lib/server/app-settings";

export const CHIAVE_GA = "misura.ga_id";

/**
 * Il valore salvato dal pannello, oppure `null` se non è mai stato scritto.
 *
 * `""` e `null` sono due cose diverse: la prima vuol dire «spento da Marco»,
 * la seconda «mai deciso, vale il predefinito».
 */
export const leggiIdGaSalvato = cachedPublicRead(
  "misura-ga-id",
  async (): Promise<string | null> => {
    try {
      const { values } = await readSettings([CHIAVE_GA]);
      const grezzo = values[CHIAVE_GA];
      return typeof grezzo === "string" ? grezzo.trim() : null;
    } catch {
      // Database muto: si torna `null`, cioè «vale il predefinito». Mai
      // un'eccezione nel layout radice — sarebbe il sito intero giù per una
      // misurazione.
      return null;
    }
  },
  { revalidate: TTL_PUBBLICO },
);

/** Scrive il valore scelto nel pannello. Stringa vuota = spegni. */
export const salvaIdGa = async (valore: string, chi: string | null): Promise<boolean> =>
  writeSettings({ [CHIAVE_GA]: valore.trim() }, chi);

/**
 * Che cosa deve usare il sito, applicando l'ordine di precedenza.
 *
 * Non decide se caricare: quello lo fa `idGa` guardando l'host, e il consenso
 * lo decide chi visita. Qui si risponde solo a «quale identificativo».
 */
export const idGaConfigurato = (
  salvato: string | null,
  daAmbiente: string | undefined = process.env.NEXT_PUBLIC_GA_ID,
): string | undefined => {
  if (salvato !== null) return salvato.length > 0 ? salvato : undefined;
  const ambiente = daAmbiente?.trim();
  if (ambiente && ambiente.length > 0) return ambiente;
  return ID_GA_PREDEFINITO;
};
