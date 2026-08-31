# PROMPT — VOCE 126: Import/export temi e riconciliazione offline (Gemello, a rotazione)

> La voce è 🟡 parziale con il residuo già dichiarato nel registro: «le funzioni
> pure esistono ma non hanno interfaccia». Il tuo lavoro è QUELLO: dare
> interfaccia a ciò che esiste, senza riscrivere i motori. Ramo nuovo da
> `origin/main`: `gemello/126-temi-ui`. Regola 23: commit pushati. MAI fondere.

## Il perimetro (dal registro)

1. **Esporta tema** — l'utente scarica il suo tema (colori + font) come file.
2. **Importa tema** — l'utente carica il file e ottiene il tema nel suo Brand
   Kit, con validazione onesta.
3. **Riconciliazione offline** — modifiche fatte senza rete che tornano online
   senza duplicare né perdere nulla.

## Gli ancoraggi

- **I motori puri esistono**: cerca in `src/lib/` e `src/features/` i moduli
  dell'import/export temi (serializzazione/deserializzazione e le regole di
  riconciliazione già scritte). NON li riscrivi: li usi e li fai arrivare
  all'utente. Se trovi funzioni morte o parziali, la prova le copre PRIMA di
  appoggiarci la UI.
- **La superficie**: il Brand Kit (`smoke-brand-template.mjs` ti mostra come si
  raggiunge) e/o le impostazioni account — decide il luogo più naturale: dove
  l'utente vede già il suo tema.
- **Formato del file**: quello che i motori puri già parlano. Se non esiste
  ancora un formato, la voce di registro decide: JSON con versione in testa
  (`"versione": 1`), così l'import può invecchiare bene.

## Le decisioni già chiuse da ZCode

1. **L'import è onesto o rifiuta**: file corrotto o versione sconosciuta →
   messaggio che dice il motivo, niente tema mezzo importato. Nessun
   salvataggio parziale.
2. **La riconciliazione non duplica**: se il tema è cambiato sia offline sia
   online, vince la regola scritta nei motori puri (verifica qual è e
   documentala nella UI con una riga: «ultima modifica vince» o quel che è).
   Il conflitto non fa perdere il lavoro in silenzio.
3. **Provenienza**: un tema importato porta la sua origine (il campo già
   previsto dai motori, se esiste) — l'utente vede «importato il …».
4. i18n ×37 per ogni etichetta nuova, traduzioni vere.

## Le prove (prima rosse, poi verdi)

- e2e: esporta → svuota → reimporta → il tema è identico (confronto dei dati,
  non dei byte); importa un file corrotto → messaggio di motivo e nessun
  cambiamento; importa due volte → nessun duplicato.
- Riconciliazione: modifica offline simulata + modifica online simulata →
  lo stato finale è quello della regola, mai un doppione (unitarie sulle
  funzioni pure + e2e sul flusso).
- Controllo positivo per le unitarie: indebolita la riconciliazione, la prova
  è rossa.

## Cancelli finali
```
npm run typecheck && npm run lint && npm run test:i18n
npm run test:unit && npm run test:budgets
node e2e/run.mjs <la tua prova nuova>
```
Ricevuta a Marco: hash dei commit, gate verbatim, e il nome del file di tema
esportato di prova. NON toccare ROADMAP/STATO/DOVE-SIAMO, gli 8 rossi, i gate.
