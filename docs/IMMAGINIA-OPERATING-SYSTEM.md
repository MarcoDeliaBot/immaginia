# Immaginia Operating System

**Stato:** proposta operativa iniziale  
**Data:** 31 luglio 2026  
**Obiettivo:** consentire a un assistente AI autorizzato di pianificare il lavoro, monitorare gli aggiornamenti, creare progetti e sviluppare template di qualità in Immaginia, mantenendo controlli espliciti sulle operazioni sensibili.

---

## 1. Risultato atteso

Immaginia deve disporre di un sistema operativo continuo composto da quattro funzioni integrate:

1. **Pianificazione** — trasformare obiettivi e richieste in backlog, priorità, dipendenze e criteri di completamento.
2. **Monitoraggio** — controllare repository, pull request, CI, roadmap, problemi aperti e stato della piattaforma.
3. **Esecuzione assistita** — creare e modificare progetti, asset e template tramite MCP remoto e API Immaginia.
4. **Controllo qualità** — impedire la pubblicazione di template tecnicamente validi ma graficamente mediocri o poco modificabili.

Il sistema non deve limitarsi a generare immagini. Deve produrre template realmente modificabili, verificabili e mantenibili.

---

## 2. Architettura operativa

```text
Assistente AI
   ├── Pianificatore attività
   ├── Monitor GitHub / CI / roadmap
   ├── Revisore qualità template
   └── Client Immaginia MCP
             ↓
Remote MCP Server + OAuth / scopes
             ↓
API Immaginia
   ├── Projects
   ├── Editor commands
   ├── Assets
   ├── Templates
   └── Publication workflow
             ↓
Database + storage + editor Fabric.js
```

### Due canali distinti

- **MCP Immaginia:** progetti privati, modifiche al canvas, caricamento asset, bozze e template dinamici.
- **GitHub + pull request:** codice applicativo, migrazioni, template built-in globali e modifiche strutturali.

Un progetto privato non deve richiedere una modifica al repository. Un template globale integrato non deve essere pubblicato senza revisione tramite pull request o procedura amministrativa equivalente.

---

## 3. Livelli di autonomia

### Operazioni autonome consentite

- leggere repository, issue, PR e risultati CI;
- controllare avanzamento e dipendenze;
- creare piani e backlog;
- creare branch e pull request in bozza;
- creare bozze di progetto e template privati;
- eseguire controlli automatici di qualità;
- proporre priorità e correttivi;
- notificare blocchi, regressioni e ritardi.

### Operazioni che richiedono approvazione

- merge su `main`;
- deploy in produzione;
- pubblicazione nel catalogo globale;
- eliminazione definitiva di progetti o asset;
- migrazioni distruttive;
- modifiche a fatturazione, permessi o sicurezza;
- utilizzo di asset con licenza non verificata.

---

## 4. Workstream principali

### WS1 — Remote MCP e autorizzazione

Obiettivo: collegare in modo sicuro un assistente AI a Immaginia.

Deliverable:

- server MCP remoto;
- autenticazione OAuth o equivalente;
- scopes separati;
- audit log;
- revoca accesso;
- rate limiting;
- idempotenza sulle operazioni di creazione;
- separazione netta tra lettura e scrittura.

Scopes minimi:

```text
projects:read
projects:write
assets:write
templates:write
templates:publish
monitoring:read
```

### WS2 — Creazione e gestione progetti

Tool MCP prioritari:

```text
immaginia_list_projects
immaginia_inspect_project
immaginia_create_project
immaginia_duplicate_project
immaginia_upload_asset
immaginia_apply_commands
immaginia_command_status
immaginia_archive_project
```

`immaginia_create_project` deve restituire almeno:

```json
{
  "projectId": "proj_...",
  "editorUrl": "https://www.immaginia.com/editor/proj_...",
  "created": true
}
```

La creazione deve supportare `idempotencyKey`, dimensioni, nome, JSON Fabric iniziale, categoria e stato del progetto.

### WS3 — Template factory

Tool MCP prioritari:

```text
immaginia_create_template
immaginia_update_template
immaginia_generate_thumbnail
immaginia_validate_template
immaginia_publish_template
```

Il sistema deve distinguere:

- bozza privata;
- template interno in revisione;
- template approvato;
- template pubblicato;
- template deprecato.

### WS4 — Monitoraggio e reporting

Il monitor deve controllare:

- nuovi commit su `main`;
- pull request aperte, ferme o con CI fallita;
- issue bloccate;
- regressioni segnalate;
- modifiche ai file critici dell’editor;
- modifiche a MCP, API, template registry e autenticazione;
- stato del backlog template;
- template in revisione da troppo tempo;
- metriche di utilizzo e qualità quando disponibili.

Output previsto:

- alert solo per cambiamenti significativi;
- riepilogo giornaliero sintetico;
- revisione settimanale con priorità, rischi e prossime azioni.

---

## 5. Processo di sviluppo dei template

Ogni template deve seguire questo ciclo.

### 5.1 Brief

Definire:

- obiettivo comunicativo;
- settore e pubblico;
- formato e dimensioni;
- gerarchia dei contenuti;
- tono visivo;
- elementi obbligatori;
- elementi vietati;
- livello gratuito o Pro;
- varianti necessarie.

### 5.2 Ricerca e direzione creativa

Produrre:

- riferimenti visivi;
- palette;
- tipografia;
- composizione;
- stile fotografico o illustrativo;
- differenziazione rispetto ai template esistenti.

Non copiare un design esistente. I riferimenti devono servire a identificare pattern efficaci e standard qualitativi.

### 5.3 Costruzione modificabile

Requisiti:

- testi come oggetti editabili;
- forme separate;
- immagini sostituibili;
- livelli nominati o identificabili;
- nessun testo rasterizzato salvo motivazione esplicita;
- JSON Fabric valido;
- coordinate coerenti;
- area sicura rispettata;
- rapporto dimensionale corretto;
- font disponibili o con fallback verificato.

### 5.4 Quality gate

Ogni template riceve un punteggio su 100.

| Area | Punti |
|---|---:|
| Composizione e bilanciamento | 20 |
| Gerarchia e leggibilità | 15 |
| Qualità tipografica | 10 |
| Coerenza cromatica | 10 |
| Qualità e pertinenza degli asset | 10 |
| Originalità e utilità commerciale | 10 |
| Modificabilità nell’editor | 15 |
| Validità tecnica e rendering | 10 |

Soglie:

- **90–100:** pubblicabile;
- **80–89:** approvabile dopo piccoli correttivi;
- **70–79:** revisione obbligatoria;
- **sotto 70:** respinto.

Nessun template può essere pubblicato se ottiene meno di:

- 12/15 in modificabilità;
- 8/10 in validità tecnica;
- 12/15 in gerarchia e leggibilità.

### 5.5 Verifiche automatiche

- JSON parsabile;
- canvas con dimensioni corrette;
- nessun oggetto fuori area senza intenzione documentata;
- nessun asset mancante;
- nessun font non supportato;
- contrasto minimo accettabile;
- assenza di placeholder tecnici;
- thumbnail generata;
- apertura corretta nell’editor;
- esportazione PNG verificata;
- nessun errore console bloccante.

### 5.6 Revisione visiva

La revisione deve confrontare:

- brief iniziale;
- rendering effettivo;
- thumbnail;
- comportamento nell’editor;
- qualità su desktop e mobile;
- facilità con cui un utente può sostituire testo e immagini.

### 5.7 Pubblicazione e osservazione

Dopo la pubblicazione misurare, quando i dati saranno disponibili:

- aperture;
- utilizzi;
- completamento del progetto;
- esportazioni;
- abbandoni;
- elementi modificati più frequentemente;
- errori di caricamento;
- valutazione utenti.

---

## 6. Definition of Done per template

Un template è completato solo quando:

- rispetta il brief;
- supera la soglia di qualità;
- è completamente modificabile;
- possiede thumbnail coerente;
- apre senza errori nell’editor;
- esporta correttamente;
- usa asset con licenza verificata;
- contiene nome, categoria, tag e indicazione Free/Pro;
- ha superato revisione tecnica e visiva;
- è stato approvato per la destinazione prevista.

---

## 7. Backlog iniziale

### P0 — Fondamenta

1. Definire il protocollo remoto MCP e il modello di autenticazione.
2. Aggiungere `immaginia_create_project`.
3. Aggiungere `immaginia_duplicate_project`.
4. Aggiungere `immaginia_upload_asset`.
5. Aggiungere audit log e idempotenza.
6. Stabilire il formato persistente dei template dinamici.

### P1 — Template factory

1. Aggiungere `immaginia_create_template`.
2. Aggiungere `immaginia_validate_template`.
3. Aggiungere generazione thumbnail.
4. Implementare stati bozza/revisione/approvato/pubblicato.
5. Implementare la scheda di valutazione qualità.
6. Creare il primo lotto pilota di template.

### P2 — Monitoraggio

1. Monitorare commit, PR, CI e issue.
2. Creare report giornaliero condizionale.
3. Creare revisione settimanale.
4. Evidenziare automaticamente blocchi e dipendenze.
5. Collegare metriche reali dei template quando disponibili.

### P3 — Ottimizzazione

1. Varianti automatiche per formato.
2. A/B test delle thumbnail.
3. Suggerimenti basati sull’utilizzo reale.
4. Deprecazione dei template poco utilizzati o problematici.
5. Libreria di componenti grafici riutilizzabili.

---

## 8. Primo lotto pilota di template

Il lotto iniziale deve testare categorie e composizioni differenti:

1. promozione prodotto e-commerce;
2. servizio professionale locale;
3. ristorazione/evento;
4. bellezza e benessere;
5. pet care;
6. real estate;
7. annuncio informativo;
8. carosello educativo.

Per ogni concept sono richieste almeno:

- una versione principale;
- una variante cromatica;
- una variante con immagine sostituibile;
- una thumbnail verificata;
- una scheda qualità compilata.

La priorità non è produrre molti template, ma definire uno standard ripetibile.

---

## 9. Metriche operative

### Sviluppo

- tempo medio da brief a PR;
- PR ferme oltre 3 giorni lavorativi;
- percentuale CI verde;
- numero di regressioni riaperte;
- dipendenze bloccanti.

### Template

- punteggio medio qualità;
- percentuale respinta al primo controllo;
- tempo medio di revisione;
- percentuale di elementi editabili;
- errori di apertura/esportazione;
- utilizzo ed esportazioni per template.

### MCP

- operazioni riuscite;
- errori per tool;
- retry e duplicazioni evitate;
- latenza;
- azioni negate per scope;
- audit completeness.

---

## 10. Ritmo operativo

### Ogni giorno

- controllare cambiamenti significativi nel repository;
- verificare PR e CI;
- segnalare blocchi;
- aggiornare la priorità delle attività interessate.

### Ogni settimana

- rivedere roadmap e backlog;
- selezionare il prossimo lotto di template;
- controllare i punteggi qualità;
- identificare debito tecnico;
- definire le tre priorità della settimana successiva.

### Ogni mese

- valutare le metriche di utilizzo;
- ritirare o migliorare template deboli;
- aggiornare la libreria di componenti;
- rivedere scopes, sicurezza e affidabilità MCP.

---

## 11. Sequenza di implementazione consigliata

### Sprint 1 — Controllo e creazione

- specifica Remote MCP;
- autenticazione/scopes;
- `create_project`;
- `duplicate_project`;
- test e documentazione.

### Sprint 2 — Asset e comandi

- upload asset;
- gestione storage;
- miglioramento command queue;
- audit log;
- idempotenza.

### Sprint 3 — Template factory

- modello template dinamico;
- creazione e validazione;
- thumbnail;
- workflow di revisione.

### Sprint 4 — Monitoraggio continuo

- monitor GitHub e CI;
- report condizionali;
- metriche template;
- revisione settimanale automatizzata.

---

## 12. Decisione operativa

La fonte di verità deve essere questo documento, affiancato da issue GitHub eseguibili. Il monitoraggio non deve produrre rumore: una notifica viene generata soltanto quando esiste almeno una modifica significativa, un blocco, una regressione, una scadenza o una decisione richiesta.

Il primo obiettivo tecnico è rendere possibile la creazione sicura di un progetto Immaginia da parte dell’assistente. Il primo obiettivo editoriale è costruire un lotto pilota ristretto, misurabile e di qualità elevata, prima di aumentare il volume dei template.
