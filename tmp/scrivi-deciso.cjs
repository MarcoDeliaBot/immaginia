const fs = require('fs');
let t = fs.readFileSync('docs/DISEGNO-248-CONDIVISIONE-EDITABILE.md', 'utf8');

// La sezione «Cosa NON ho deciso» (dalla sua intestazione alla fine del file)
// viene SOSTITUITA dalle decisioni di Marco del 2/9.
const ancora = '## Cosa NON ho deciso — serve una parola di Marco';
const i = t.indexOf(ancora);
if (i < 0) { console.error('sezione non trovata'); process.exit(1); }

const nuovo = `## DECISO da Marco il 2/9 — le cinque scelte e la regola dei contenuti Pro

1. **Modifica senza account: SÌ** — e l'editor spinge a registrarsi. È il funnel delle iscrizioni.
2. **Il link NON scade.** Vive finché il proprietario non lo spegne. Condizione di sicurezza accettata da Marco: nel pannello del proprietario la **lista dei link è sempre visibile** — chi, quando, e il bottone «spegni» a fianco. Il server riverifica il gettone a ogni richiesta (già così: \`activeLink\`).
3. **Nessun limite di persone.** Una classe intera può entrare. I freni veri restano: rate-limit per link+IP, tetti su numero e peso delle operazioni, versioni di sicurezza, revoca a caldo.
4. **L'ospite carica file nella sessione: SÌ.** I file finiscono nello spazio del proprietario (è il suo progetto), con un limite di peso per file; se il progetto viene cancellato, i file vanno via con lui. ⚠️ Questa scelta ABROGA il punto A5 («in v1 l'ospite non carica»): la rotta di caricamento dovrà aprire una porta per gli ospiti — è lavoro in più, dichiarato e stimato a parte.
5. **Il piano: gli ospiti sono gratis; creare un link editabile è Pro; i tetti stanno sulle risorse** (peso e numero delle operazioni, niente AI per gli ospiti, niente caricamenti fuori quota). Non si contano le persone.

## La regola nuova di Marco — i contenuti Pro restano Pro

**«Le voci e gli elementi Pro restano Pro: un utente free non li può modificare.»**

Su Canva il lucchetto segue il **contenuto**: chi non paga apre il progetto condiviso, muove tutto ciò che è gratis, ma gli elementi Pro restano chiusi e all'export escono marchiati.

Cosa significa per noi (che NON abbiamo bandierine Pro per oggetto): quando un template Pro viene applicato, i suoi oggetti prendono una **bandierina Pro** che li rende CHIUSI per chi è free — si vedono, non si muovono, non si modificano. Vale per il proprietario free e per gli ospiti free.

**Resta aperta UNA sola cosa** (deciderà Marco quando si arriva all'export di un free su un progetto con contenuti Pro): l'export esce con l'acquerello sugli oggetti Pro (stile Canva) o gli oggetti Pro non escono? Il resto è deciso.
`;
t = t.slice(0, i) + nuovo;
fs.writeFileSync('docs/DISEGNO-248-CONDIVISIONE-EDITABILE.md', t);
console.log('sezioni decisioni scritte');

// La riga Immaginia della tabella di mercato si allinea alle decisioni
const vecchiaRiga = '| **Immaginia (voce 248)** | **Sì, senza account** | **Sì — 7 giorni di default, 90 al massimo** | **5 sessioni per link** | **No, in v1** | **Gli ospiti no; creare il link editabile è Pro; i tetti sulle risorse sì** |';
const nuovaRiga = '| **Immaginia (voce 248)** | **Sì, senza account** | **No — vive finché il proprietario non lo spegne** | **No** | **Sì, nella sessione (nello spazio del proprietario, con limite di peso)** | **Gli ospiti no; link editabile = Pro; tetti sulle risorse sì; e i contenuti Pro restano Pro anche dentro il progetto condiviso** |';
if (!t.includes(vecchiaRiga)) {
  // la tabella può stare con formattazione leggermente diversa: cerca per inizio
  const re = /\| \*\*Immaginia \(voce 248\)\*\*[^\n]*\n/;
  if (!re.test(t)) { console.error('riga Immaginia non trovata'); process.exit(1); }
  t = t.replace(re, nuovaRiga + '\n');
} else {
  t = t.replace(vecchiaRiga, nuovaRiga);
}
fs.writeFileSync('docs/DISEGNO-248-CONDIVISIONE-EDITABILE.md', t);
console.log('riga Immaginia della tabetta mercato allineata');
