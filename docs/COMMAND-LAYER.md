# Command layer Immaginia V1

Il command layer è l'API interna, serializzabile e versionata che permette a
UI, automazioni, AI e futuro server MCP di modificare un documento senza
esporre direttamente i metodi arbitrari dell'editor o di Fabric.

## Garanzie

- ogni oggetto top-level ha un `objectId` persistente nel JSON; i vecchi
  progetti vengono normalizzati automaticamente e gli id duplicati da clone
  vengono riparati;
- ogni batch usa `version: 1`, contiene da 1 a 50 comandi ed è validato con
  schema strict: proprietà sconosciute, numeri non finiti, colori non validi e
  valori fuori limite vengono rifiutati prima della modifica;
- workspace, guide, oggetti bloccati e watermark solo-export non possono
  essere modificati tramite comandi oggetto;
- il batch è atomico: un errore ripristina canvas, ordine e selezione iniziali;
- un batch riuscito genera un solo punto undo e un solo autosave finale;
- il journal in memoria conserva al massimo 200 ricevute ed è restituito in
  copia, quindi un consumer non può alterare lo storico interno;
- la history snapshot esistente resta il fallback affidabile. La futura V2
  migrerà gradualmente le azioni UI nel journal con checkpoint periodici.

## Comandi V1

| Tipo | Effetto |
| --- | --- |
| `object.select` | Seleziona uno o più `objectId` |
| `object.addText` | Crea testo con id deterministico o generato |
| `object.addShape` | Crea rettangolo, ellisse, triangolo o stella |
| `object.set` | Modifica proprietà ammesse (stile, opacità, angolo, visibilità, etichetta) |
| `object.move` | Sposta uno o più oggetti di `dx`/`dy` |
| `object.delete` | Elimina bersagli modificabili |
| `object.layer` | Avanti, indietro, primo o ultimo piano (sempre sopra il foglio) |
| `document.setBackground` | Cambia il colore del workspace |
| `document.resize` | Cambia dimensioni del workspace e riadatta lo zoom |

## Esempio

```ts
const result = await editor.executeCommands({
  version: 1,
  source: "ai",
  commands: [
    {
      version: 1,
      type: "object.addShape",
      payload: {
        objectId: "obj_card",
        shape: "rectangle",
        width: 640,
        height: 320,
        fill: "#7c3aed",
      },
    },
    {
      version: 1,
      type: "object.addText",
      payload: {
        objectId: "obj_title",
        text: "Immaginia",
        fill: "#ffffff",
      },
    },
  ],
});
```

Il risultato è una ricevuta serializzabile con `batchId`, origine, comandi
normalizzati, oggetti creati e oggetti interessati. Gli errori non lanciano
eccezioni verso il consumer: restituiscono `ok: false`, codice, messaggio e,
quando applicabile, indice del comando fallito.

## Confine MCP

La presenza di `source: "mcp"` non apre una porta di rete e non concede
autorizzazioni: identifica soltanto la provenienza nel journal. Il futuro
server MCP dovrà autenticare utente e progetto, verificare ownership/ruolo,
limitare dimensione e frequenza dei batch e poi inoltrare esclusivamente
questo schema. Non dovrà mai esporre `eval`, JSON Fabric arbitrario o nomi di
metodi dell'oggetto `Editor`.
