# LETTERA 376 — L'INTERRUTTORE DEL TEMA SULLA HOME: UN PEZZO SOLO, TRE STATI

**Richiesta di Marco, 13 settembre 2026 · Numero 376 assegnato da ZCode il 13/9 (prossimo libero: 372-375 in giro)**
**Esecutore: Gemello 1 (interfaccia home) · Territorio chiuso, vedi §2**

---

## 0. NOTA SUL NUMERO — leggere prima

~~Questa lettera non ha ancora un numero~~ **Numero 376 assegnato da ZCode il 13/9** (372-375 sono in giro; 376 ricade nell'intervallo 194+ del Cervello 2).

---

## 1. COSA HA CHIESTO MARCO, TESTUALE

> «Vorrei una soluzione come questa per la home page di immaginia, no tre palle separate»

Riferimento visivo fornito da Marco: un controllo **segmentato unico** — una pillola sola che contiene tre scelte, `Auto` · `☀︎` · `☾`, con la scelta attiva evidenziata dentro la pillola.

**Non** tre bottoni circolari separati. **Non** un interruttore a due stati. Una pillola, tre segmenti, uno acceso.

Il codice che Marco ha allegato è **un esempio di struttura, non il codice da copiare**: dà la forma (un `div` contenitore, tre `button` con `data-theme-choice`), non lo stile né la semantica finale, che sono specificati sotto.

---

## 2. TERRITORIO CHIUSO

**Si può toccare solo:**

- il componente dell'intestazione/telaio della **home page** (probabile `site-chrome` / `SiteHeader`, **da confermare al passo 1** — non assumerlo);
- il nuovo componente del controllo tema (file nuovo, nome a scelta dell'esecutore, dichiarato in ricevuta);
- i **dizionari i18n** per le sole chiavi nuove di questa lettera;
- i file di prova nuovi di questa lettera.

**Tutto il resto è fuori territorio.**

### Divieti permanenti (validi sempre, su ogni lettera)

Non si toccano mai, per nessun motivo:
`criteri/` · `scripts/tabellone-criteri.mjs` · `docs/TABELLONE.md` · `ROADMAP.md` · `docs/STATO.html` · `docs/DOVE-SIAMO.md` · `scripts/check-roadmap-consistency.mjs` · `scripts/genera-lista.mjs` · `package.json`

### Divieti specifici di questa lettera

- **Non toccare la sezione «Aspetto» delle Impostazioni dell'editor** (voce 209). È un altro territorio, un'altra voce, un altro giro.
- **Non partire alla conquista del dark mode del sito.** Misurato il 4/9: classi `dark:` in **12 file su 410** `.tsx`. Questa lettera fa **l'interruttore sulla home**, non il tema scuro ovunque: quella è la voce 132 e aspetta una direzione visiva di Marco che non è ancora arrivata.
- **Nessuna dipendenza nuova.** Il motore del tema esiste già (`next-themes`): si usa quello.
- **Nessun tetto alzato.** Se un cancello di peso/byte diventa rosso, ci si ferma e lo si dichiara: il rialzo di un tetto è decisione di Marco (regola permanente, voce 292).

---

## 3. PASSO 1 OBBLIGATORIO — MISURARE PRIMA DI COSTRUIRE

Non si scrive una riga prima di aver misurato e **scritto in ricevuta**:

1. **Dov'è oggi l'interruttore del tema sulla home.** Il 4/9 risultava «interruttore presente»: trovarlo a `file:riga`, dire che forma ha oggi e se è quello che va sostituito.
2. **Quante home esistono.** Risultano più modelli di landing (`localized-landing`, `landing-editorial`, `_landing.html` e il telaio condiviso): dire **quali** rendono l'intestazione della home, così il controllo entra in **un posto solo** e non in tre copie divergenti. Se non esiste un posto condiviso, **fermarsi e dichiararlo** (§6).
3. **Come è configurato `next-themes`**: `attribute`, `enableSystem`, `defaultTheme`, dove vive il provider. Se `enableSystem` è spento, lo stato «Auto» non esiste ancora: dirlo.
4. **La home è pronta per il buio?** Aprire la home con tema scuro forzato e guardarla davvero, a 1440 e a 390: schermate allegate. Questo è il punto che decide se la lettera arriva in fondo o si ferma (§6).

---

## 4. COSA COSTRUIRE

### 4.1 Comportamento

Tre stati, mutuamente esclusivi, uno solo attivo:

| Stato | Cosa fa | Valore `next-themes` |
|---|---|---|
| **Auto** | segue l'impostazione del sistema operativo | `system` |
| **☀︎ Chiaro** | forza il tema chiaro | `light` |
| **☾ Scuro** | forza il tema scuro | `dark` |

- La scelta **si ricorda** fra le visite (è già il comportamento di `next-themes`: non reinventarlo).
- Lo stato attivo si vede **a colpo d'occhio** e non solo dal colore (forma/sfondo del segmento acceso, non solo una tinta diversa).
- Con «Auto» attivo, se l'utente cambia tema al sistema operativo mentre la pagina è aperta, **la pagina segue** senza ricaricare.

### 4.2 Forma

- **Una pillola sola** (`border-radius` pieno), sfondo della superficie secondaria del progetto.
- **Tre segmenti dentro**: il primo con l'etichetta testuale, gli altri due con le due icone.
- Il segmento attivo: superficie in rilievo (sfondo primario + ombra leggera), testo/icona a contrasto pieno.
- **Larghezza fluida**: l'etichetta «Auto» è tradotta in 36 lingue e in alcune è molto più lunga. La pillola non deve rompersi né tagliare il testo con la traduzione più lunga — **provarlo davvero**, non a occhio.
- A **390 px** l'intestazione della home non si deve rompere: se la pillola non ci sta accanto agli altri elementi, dichiarare la soluzione scelta (es. solo icone sotto una certa larghezza) invece di deciderlo in silenzio.
- **Usare i token di colore già esistenti del progetto.** Nessun colore nuovo inventato a mano.
- Transizione consentita sul segmento attivo, ma **spenta** con `prefers-reduced-motion`.

### 4.3 Semantica e tastiera

Il codice di esempio di Marco usa tre `button` con `aria-pressed`: funziona, ma per una scelta **esclusiva** la forma giusta è il gruppo radio.

- contenitore: `role="radiogroup"` + `aria-label` tradotto;
- ogni scelta: `role="radio"` + `aria-checked`;
- **tabindex mobile**: un solo elemento del gruppo raggiungibile con Tab, frecce ←/→ per spostarsi fra le tre scelte;
- le due icone **devono** avere un nome accessibile tradotto (`☀︎` e `☾` da soli non dicono niente a uno screen reader);
- anello di focus **visibile**, con il token di focus già in uso nel progetto.

### 4.4 La trappola tecnica da non sbagliare

Con `next-themes` in App Router, leggere il tema durante il render del server produce un **disallineamento di idratazione**: il bottone parte con lo stato sbagliato e React protesta in console.

Va gestito esplicitamente (montaggio, oppure il ripiego previsto dalla libreria) e va **dimostrato in ricevuta** che:

- al primo caricamento **non c'è lampo** del tema sbagliato;
- in console **non c'è nessun avviso di idratazione**.

### 4.5 Riferimento di struttura — **non da copiare senza aver misurato**

```tsx
// SOLO come riferimento di forma. Nomi, token e file veri escono dal passo 1.
const SCELTE = [
  { valore: 'system', chiave: 'tema.auto' },
  { valore: 'light',  chiave: 'tema.chiaro' },
  { valore: 'dark',   chiave: 'tema.scuro' },
] as const

// <div role="radiogroup" aria-label={t('tema.gruppo')} class="pillola">
//   {SCELTE.map(s => (
//     <button role="radio" aria-checked={theme === s.valore}
//             tabIndex={theme === s.valore ? 0 : -1}
//             onClick={() => setTheme(s.valore)}
//             onKeyDown={/* ← → spostano la scelta */}
//             aria-label={t(s.chiave)}>…</button>
//   ))}
// </div>
```

### 4.6 i18n

Quattro chiavi nuove (etichetta del gruppo + tre scelte), in **tutti** i dizionari del progetto — non solo it/en. In ricevuta il conteggio: *n/n dizionari*.

---

## 5. CANCELLI DA PASSARE

- `tsc` **0** errori · `lint` **0**
- Le sonde già esistenti sulla home in **entrambi i temi** (risultano `test-contrasto-marketing` e `test-accessibility`, che percorrono le pagine nei due temi): **verdi**. Se il controllo nuovo fa arrossire il contrasto, si corregge il controllo, **non** si abbassa la soglia.
- Prova nuova che congela il comportamento: i tre stati chiamano il valore giusto, lo stato attivo è uno solo, le frecce spostano la scelta.
- **Controprova obbligatoria** (una prova che deve diventare rossa se la cura sparisce): togliere la gestione dell'idratazione, o forzare due segmenti attivi insieme, deve far arrossire la prova. Dichiarare il rosso visto e il verde ripristinato.
- Peso: byte prima/dopo dell'entrata della home. Se sfonda un tetto → §6.

---

## 6. CONDIZIONI D'ARRESTO — fermarsi e scrivere, non proseguire

1. **La home in scuro è rotta o mezza rotta** (testi illeggibili, sezioni bianche, immagini che spariscono). In questo caso **non si consegna un bottone che porta l'utente su una pagina rotta**: ci si ferma, si allegano le schermate dei due temi a 1440 e 390, e la decisione torna a Marco. È l'esito più probabile e **non è un fallimento della lettera**: è la misura che serviva.
2. **Non esiste un punto condiviso** dove mettere il controllo e servirebbe duplicarlo su più modelli di landing.
3. **Il controllo tocca il telaio usato anche dall'editor** (fuori territorio, §2).
4. **Un tetto di peso diventa rosso.**
5. Servirebbe una dipendenza nuova.

In ogni caso di arresto: **zero righe di codice lasciate a metà**, un documento di misura, e il perché.

---

## 7. FORMA DELLA RICEVUTA

Numeri veri, non aggettivi:

1. Ramo e sha del commit.
2. File toccati, con `file:riga` per ogni punto d'aggancio.
3. Le quattro misure del passo 1, scritte.
4. **Schermate**: tre stati × due temi × due larghezze (1440 e 390).
5. Prova dal vivo dei tre stati: con «Auto» attivo, cambiando il tema al sistema operativo, la pagina segue — detto con cosa si è osservato.
6. Nessun lampo al caricamento, nessun avviso di idratazione in console: dichiarato.
7. i18n: *n/n* dizionari.
8. Cancelli: `tsc`, `lint`, sonde contrasto/accessibilità nei due temi, byte prima/dopo.
9. La controprova: il rosso visto e il verde ripristinato.
10. Quello che **non** è stato fatto e perché.

---

## 8. FUORI PORTATA, DICHIARATO

Questa lettera **non** chiude la voce 132 (modalità giorno e notte in tutto il sito). Fa l'interruttore sulla home e misura quanto la home è pronta al buio. Il resto del sito resta dov'è, in attesa della direzione visiva di Marco.
