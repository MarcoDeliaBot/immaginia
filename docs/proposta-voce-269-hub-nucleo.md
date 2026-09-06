# PROPOSTA VOCE 269 — le app dell'Hub: il nucleo condiviso che vale la pena estrarre (tranche 0)

*Gemello 1, 6/9/2026 — misura e proposta, zero codice. Unico contenuto del ramo `claude/313-hub-nucleo`. I quattro nuclei letti per intero, non toccati; `lib-importatori.mjs` letto, non toccato.*

## 1. I QUATTRO NUCLEI, IN UNA RIGA CIASCUNO

| Modulo | Righe | Che cosa è |
|---|---|---|
| `magic-start.ts` | 192 | Generazione one-shot: prompt → oggetti proposti a livelli (voce 148) |
| `stile-remix.ts` | 305 | Estrazione di uno stile da un progetto e riuso su un altro, con catena di provenienza e licenza (voce 149) |
| `libro-collaborativo.ts` | 154 | Kernel di convergenza multi-autore: operazioni con clock logico, LWW per campo, permessi per ruolo (voce 151) |
| `modello-raccolte.ts` | 170 | Contenitore di riferimenti privato per impostazione, condivisione opt-in revocabile (voce 150) |

## 2. I PATTERN COMUNI, CON FILE:RIGA

### P1 — Permesso CHIUSO di default, acceso solo da gesto esplicito *(il pattern più forte: 3 su 4)*
- `modello-raccolte.ts:25-33` — la `Raccolta` nasce con `condivisione: Condivisione | null` **null**; `apriCondivisione:121` e `revocaCondivisione:134` sono gesti espliciti; `richiediProprietario:71` respinge chi non è proprietario; `EsitoAccesso:139` = `"proprietario" | "ospite" | "negato"`.
- `stile-remix.ts:84` — `PERMESSI_CHIUSI = { condivisibile: false, remixabile: false }` è il **default di nascita**; `autorizza:198` ha il commento-false che dice tutto: «Accende i permessi: **lo sceglie l'autore, mai il default**».
- `libro-collaborativo.ts:52-56` — `puoScrivere(ruolo, campo)`: il lettore non scrive niente; `applica:64-73` **respinge alla fonte** («non entrano nella storia, quindi non possono nemmeno vincere una fusione per sbaglio»).
- `magic-start.ts` — niente: è generazione monoutente, non una risorsa che si condivide. *(Primo limite della generalizzazione, dichiarato.)*

### P2 — Provenienza/attribuzione dentro l'oggetto *(3 su 4, con grammatiche diverse)*
- `stile-remix.ts:31-36` — `ProvenienzaStile { autore, progetto, licenza, catena }` con `LicenzaStile:29` = `"privato" | "remix" | "marketing"` e `AnelloCatena:23-27` (chi, da dove, quando); `descriviLicenza:296` la rende leggibile.
- `libro-collaborativo.ts:21` — `autore` dentro ogni operazione (e come spareggio della fusione).
- `modello-raccolte.ts:26,60,66,121` — `proprietario` sulla raccolta e `chi` in ogni gesto.
- `magic-start.ts:23` — solo il `brandKit` come attribuzione di stile (debole).

### P3 — Spiegare, non tacere: ogni cosa porta la sua etichetta per la persona *(2 su 4 da manifesto, 4 su 4 per spirito)*
- `magic-start.ts:37` — ogni oggetto proposto ha `indicazione` («Il titolo: la prima cosa che si legge», :126, :140, :152, :174) + `suggerimento` per scopo :178-184.
- `stile-remix.ts:296` — `descriviLicenza` traduce i permessi in frase.
- `modello-raccolte.ts:139` — l'esito d'accesso è un vocabolario parlante, non un booleano.

### P4 — Stato iniziale come COSTANTE nominata
- `libro-collaborativo.ts:47` — `LIBRO_VUOTO`; `stile-remix.ts:84` — `PERMESSI_CHIUSI`; `magic-start.ts:15` — `"generale"` come scopo di ripiego. Lo «stato di partenza» non si improvvisa: si nomina.

### P5 — Clock logico e registro LWW *(2 su 4 — e questo è GIÀ stato estratto una volta)*
- `libro-collaborativo.ts:19-26` (`OperazioneLibro`), `:35-39` (`Registra<T>`), `fondi:84`, `ricalcola:110` — **e il generalizzato sta già in `progetto-collaborativo.ts`** (voce 134/151: `OperazioneProgetto`, `RegistraCampo`, `fondiProgetto`): il libro ne è il caso particolare.

### P6 — ID deterministici
- `modello-raccolte.ts:37-44` — `nuovoId`: contatore + base36, niente UUID casuali dove servono stringhe stabili.

## 3. LA PROPOSTA: estrarre POCO, e DOPO che le superfici sono montate

**Che vale la pena estrarre** (in `src/features/hub/`, giro futuro):

1. **`permessi-hub.ts`** — il P1: il tipo `{ condivisibile, remixabile }`, la costante `CHIUSI`, e la regola come funzione: *nessuna risorsa dell'Hub nasce condivisibile*. È l'invariante che oggi è scritto tre volte con tre grammatiche (null / PERMESSI_CHIUSI / puoScrivere) e zero volte come contratto.
2. **`provenienza-hub.ts`** — il P2: `{ autore, fonte, licenza: privato|remix|marketing, catena[] }` + `descrivi`. È il posto dove atterra anche l'**attribuzione dei servizi esterni del censimento 246**: Unsplash *richiede* attribution (e l'obbligo deve vivere in un campo, non in una promessa), Openverse porta la licenza CC per-opera, DeepL nulla. Un servizio esterno che entra nell'Hub entra con una riga di provenienza.
3. **`etichette-hub.ts`** — il P3: la convenzione «ogni oggetto dell'Hub porta una frase che dice cosa è e perché c'è» (`indicazione`), perché la quinta app non la reinventi col nome sbagliato.

**Che NON vale estrarre** (dichiarato onesto, come chiede la lettera):
- **Il kernel LWW/clock (P5) non si tocca**: è già estratto UNA volta in `progetto-collaborativo.ts`, che il libro usa come caso particolare. Una terza copia dell'astrazione (il modulo «genitore») sarebbe il difetto dei due cataloghi di icone, rovesciato: condividere per moda, non per bisogno. Se mai, il giro futuro è l'opposto: far **convergere** `libro-collaborativo.ts` su `progetto-collaborativo.ts` dove non divergono già.
- **Le tipologie di contenuto** (Ricordo/Stile/Proposta) restano nei loro moduli: sono ciò che distingue le app, non ciò che le unisce.

**Quando**: DOPO che le quattro superfici (303/304 qui, 315/316 da Gemello 2) sono montate e verdi. Estrarre l'invariante mentre quattro lettere stanno toccando i quattro moduli significa far collidere i rami sul file nuovo: il nucleo condiviso si toglie dallo scarto finale dei quattro montaggi, non da adesso.

## 4. INPUT DAL CENSIMENTO 246 (già consegnato: `claude/312-censimento-app`)

I servizi esterni si agganciano al nucleo in due punti precisi: la **provenienza** (Unsplash: attribution obbligatoria da registrare; Openverse: licenza CC per-opera da portare addosso all'elemento; Pixabay: nessuna, ma va detto) e i **permessi** (tutto ciò che un servizio esterno produce nasce `CHIUSO`, come tutto l'Hub). Nessun servizio esterno del censimento richiede un permesso nuovo: richiedono un campo di provenienza ben fatto.

*Ricevuta: i pattern sono citati con file:riga sopra; l'esito «vale la pena, ma stretto e dopo» è dichiarato con le sue ragioni. Zero righe di codice scritte, come da lettera.*
