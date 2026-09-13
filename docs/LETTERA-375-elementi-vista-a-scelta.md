# LETTERA 375 — Elementi: la vista semplice torna di default, la vista Canva si sceglie dalle Impostazioni (voce 18/7, filosofia d'uso di Marco del 13/9)

**A:** l'esecutore in sessione fresca · **Da:** ZCode, 13/9 · **Base:** origin/main
fresca. **La decisione è di Marco, testuale**: «la soluzione che c'era prima era
più semplice, era più user-friendly» come DEFAULT; la vista Canva (quelle di
oggi: usati di recente, consigliati, categorie a card) resta per chi la vuole,
**scelta dalle Impostazioni dell'editor**. Applica la filosofia d'uso
registrata: il default è la cosa semplice per tutti, la potenza si scopre.

## Passo 0

1. Verifica su main: `shape-sidebar.tsx` contiene la vista V2 Canva
   (usati di recente → consigliati → categorie a card, le viste
   `ElemView`). La **lista semplice precedente non esiste più nel codice**:
   va ricostruita (è la cura di questa lettera, non un revert — il codice di
   luglio è andato).
2. Misura dove le Impostazioni dell'editor dichiarano le loro sezioni
   (Griglia, Guide, Stampa…: è l'elenco che si vede aprendo Impostazioni) e
   dove vivono le preferenze dell'editor (idioma delle preferenze esistenti:
   tema, griglia).
3. Nessun ramo 375 esistente; coerenza 1036+ verde.

## La cura

1. **La vista semplice (default per tutti)**: dentro `shape-sidebar.tsx` una
   seconda vista — ricerca + **lista unica scorribile di tutte le forme**,
   raggruppata da piccoli titoli di categoria, senza card, senza usati di
   recente, senza consigliati, senza «Vedi tutto». Cerca funziona come nella
   vista Canva (stesso motore, stessa ricerca senza accenti della 188).
2. **L'interruttore nelle Impostazioni**: nuova sezione richiudibile
   **«Elementi»** con due scelte — **«Lista semplice»** (default) e
   **«Vista Canva»** — salvata come preferenza dell'editor (idioma delle
   preferenze esistenti, chiave nuova dichiarata). Il pannello la legge al
   montaggio e il cambio è immediato senza ricaricare.
3. **La vista Canva resta intera**: usati di recente, consigliati, categorie
   a card, «Vedi tutto» — zero tolte. Solo non è più il default.
4. Chiavi i18n nuove (sezione Impostazioni, nomi delle due viste) × 36 con
   traduzioni vere; le lingue con parola uguale all'inglese si iscrivono in
   `i18n-identita-legittime.json`.

## Prove (uscite reali)

- Unitarie: il default è «lista» per chi non ha mai scelto; la scelta si
  salva e si rilegge; valore spazzato → default; la ricerca funziona in
  entrambe le viste.
- Browser: prima apertura → lista semplice; Impostazioni → Elementi → Canva →
  il pannello cambia al volo; ricarica → resta Canva; ritorno a Lista → torna
  la lista. La vista Canva è identica a quella di oggi (niente tolte).
- Cancelli: typecheck 0, lint 0, i18n 0 difetti, suite 0 rosse, coerenza
  intatta, budgets (il peso sale poco: misurato e dichiarato).

## Condizioni di arresto

- Le due viste non sono separabili senza riscritture pesanti: misura e
  consegna il piano.
- Le Impostazioni dell'editor non accettano nuove sezioni senza rompere
  prove esistenti: misura e riporta.

## Fuori territorio

Il contenuto della vista Canva (niente tolte), `unita-misura.ts`, le altre
sezioni delle Impostazioni, i registri.
