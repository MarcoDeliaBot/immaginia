# Immaginia MCP

Immaginia include un server MCP locale (`stdio`) che collega un assistente AI
compatibile all’account del proprietario senza esporre cookie o password. Il
server usa un Personal Access Token (PAT) esclusivamente per richieste HTTPS
all’API Immaginia.

## Configurazione

1. In Immaginia apri **Account → Accesso MCP**, assegna un nome al token e
   crealo. Copialo subito: il valore completo viene mostrato una sola volta.
2. Clona il repository e installa le dipendenze con `npm ci`.
3. Aggiungi il server alla configurazione del client MCP, sostituendo percorso e
   token:

```json
{
  "mcpServers": {
    "immaginia": {
      "command": "node",
      "args": ["C:/percorso/immaginia/scripts/immaginia-mcp.mjs"],
      "env": {
        "IMMAGINIA_API_TOKEN": "img_pat_INSERISCI_IL_TOKEN"
      }
    }
  }
}
```

Per sviluppo locale si può aggiungere
`"IMMAGINIA_URL": "http://localhost:3000"`. In ogni altro caso il bridge
accetta soltanto HTTPS e usa `https://www.immaginia.com` come origine.

In alternativa, dall’interno del repository si può avviare il server con
`npm run mcp` dopo avere definito `IMMAGINIA_API_TOKEN` nell’ambiente del
processo. Non inserire il PAT in `.env`, file versionati, prompt o screenshot.

## Strumenti

- `immaginia_list_projects`: elenca i progetti posseduti dall’account;
- `immaginia_inspect_project`: restituisce pagine e oggetti in forma limitata;
- `immaginia_apply_commands`: accoda un lotto atomico di massimo 50 comandi;
- `immaginia_command_status`: conferma se il lotto è stato salvato o è fallito;
- `immaginia_command_reference`: descrive i nove comandi V1 supportati.

Per applicare un lotto, il progetto deve essere aperto nell’editor web entro 30
minuti. L’editor reclama il lavoro con la sessione dell’utente, esegue il command
layer locale, attende la conferma dell’autosave e solo allora risponde `applied`.
Se un comando fallisce, l’intero lotto viene ripristinato.

## Sicurezza e privacy

- il database conserva solo SHA-256 del PAT e un prefisso non sensibile;
- ogni token scade dopo 90 giorni, è revocabile e ha scope minimi;
- revocare un token annulla anche i suoi lotti pendenti o reclamati;
- tutte le query verificano proprietario, token e progetto;
- richieste e risultati hanno limiti di dimensione, frequenza e durata;
- immagini, data URL, sorgenti remote e JSON Fabric grezzo sono esclusi dal
  riepilogo destinato all’assistente;
- il server MCP non scrive il token su `stdout` o `stderr`;
- i lotti scadono dopo 30 minuti e i claim interrotti sono recuperabili fino a
  tre tentativi.
- token inattivi e lotti terminali vengono eliminati dopo 30 giorni; gli eventi
  sintetici di attività restano separati per l’audit del prodotto.

Questa prima versione è intenzionalmente locale. Un endpoint MCP remoto sarà
aggiunto soltanto insieme a OAuth 2.1 completo; un PAT su un trasporto remoto
non sostituisce l’autorizzazione richiesta dallo standard.

## Sviluppo e verifica

```bash
npm run test:mcp-contract
npm run test:e2e:mcp
# con il server Next E2E attivo:
node e2e/test-mcp-bridge.mjs
```

La migrazione delle tabelle è `drizzle/0005_messy_salo.sql`; il bootstrap
idempotente serverless resta disponibile per il rollout automatico.
