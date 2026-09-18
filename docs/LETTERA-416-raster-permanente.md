# LETTERA 416 — IL RASTER DIVENTA CANCELLO (voce 122)
**Cancelli · ramo `gemello1/416-raster-permanente` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
L'ARRESTO della voce 122 (registrato in CONTINUA, 15/9) dice: il raster permanente è una **gate di regressione visiva** — le pagine renderizzate e confrontate a pixel con immagini-campione, a ogni corsa dei cancelli. Bloccava su quattro decisioni di Marco. **Marco ha deciso il 18/9**:
1. **Pagine**: quelle delle **basi già esistenti** (le immagini-campione nate dai confronti raster fatti finora) — NON si inventano pagine nuove.
2. **Chi fa il confronto**: il **cancello su main** (uno script dei cancelli, come `check-roadmap-consistency`: si lancia in locale e in CI, non tocca produzione).
3. **Tolleranza**: **0,1%** dei pixel può differire (antialiasing, font subpixel).
4. **Dove**: le baseline **nel repository**.

## COSA C'È OGGI
La meccanica a pixel esiste: la sonda di contrasto interno e i confronti raster dei collaudi già renderizzano e confrontano (il cancellino è «riusare la meccanica a pixel della sonda di contrasto interno», frase dell'arresto). Le basi esistenti sono quelle dei collaudi raster già girati. PASSO 0 obbligatorio: **enumera le basi che esistono davvero oggi** (quale pagina, quale dimensione, dove stanno) e consegnane la lista in ricevuta PRIMA di scrivere la gate — se una base manca o è ambigua, si dichiara, non si ricrea a fantasia.

## COSA DEVI FARE
1. **Lo script dei cancelli** (es. `scripts/check-raster-permanente.mjs`): renderizza le pagine delle basi esistenti (stesso ambiente: stesso viewport, stessi font, tema fisso), confronta a pixel con la base, fallisce se i pixel diversi superano lo **0,1%**. Il rapporto dice QUALE zona è diversa (bounding box dei pixel che differiscono), non solo il conteggio.
2. **Aggiornamento baseline dichiarato**: un comando esplicito (es. `npm run raster:base -- <id>`) che rigenera UNA base e mostra il diff; mai silenzioso, mai in Automatico.
3. **Entra nei cancelli**: `npm run check` lo chiama. Deve passare VUOTO su main oggi (se una pagina differisce oltre tolleranza già ora, fermati e dillo: è un difetto di prodotto da registrare, non un rosso da nascondere).
4. **Le basi in repo**: directory dedicata (proponi: `tests/raster-basi/`), immagini puntabili, una riga di manifesto per ciascuna (pagina, viewport, tema, data, perché esiste).
5. **Prove**: la prova della gate stessa (base spostata di 1 pixel → verde sotto 0,1%, rossa sopra; base mancante → rosso col nome; base aggiornata col comando → verde).

## TERRITORIO — puoi creare o toccare SOLO
Lo script nuovo · la directory basi + manifesto · `package.json` (solo le voci dei due comandi) · la chiamata dentro `npm run check` · le prove nuove.

## DIVIETI SPECIFICI
- **Zero codice di prodotto**: nessun file in `src/` (se una pagina non è renderizzabile da script, fermati e dillo — non la cambi per renderla testabile).
- Nessuna dipendenza nuova senza dichiararla in ricevuta (il peso dei cancelli è un tetto).

## CONDIZIONI DI ARRESTO
- Se le basi esistenti risultano < 2 pagine distinte, o coprono solo pagine oggi defunte → fermati e dillo: la gate si scrive su ciò che ha senso, non su ciò che c'è.

## RICEVUTA
La lista PASSO 0 delle basi (pagina/viewport/tema), il comando dei cancelli e il suo esito, il conteggio pixel della soglia su un caso vero, il manifest delle basi.
