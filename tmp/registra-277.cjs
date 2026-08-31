const fs = require('fs');
let t = fs.readFileSync('ROADMAP.md', 'utf8');

// 1) carta ordine 114 dopo la 113 (276) — linguaggio prodotto, senza parole riservate
const carta113 = t.match(/^\| \*\*113\*\* \| 🔴 \*\*276\*\*.*$/m);
if (!carta113) { console.error('carta 113 non trovata'); process.exit(1); }
const carta277 = "| **114** | 🔴 **277** — Composizioni di testo a più livelli: mini-loghi e titoli composti *(volute da Marco: «possono essere anche 4 righe, livelli quanti ne vuoi»)* | Dall'Admin si costruiscono composizioni di testo: più righe di testo insieme, ognuna con il suo font, colore, effetto e rotazione, salvate come un preset unico. Chi usa l'editor la applica con un clic e poi modifica ogni riga pezzo per pezzo. Criteri: applicare crea le caselle come gruppo; ogni riga resta modificabile; le composizioni costruite dall'Admin arrivano nel pannello Testo senza nuove uscite di sviluppo. |";
t = t.replace(carta113[0], carta113[0] + '\n' + carta277);

// 2) prosa 113 → 114
const b1 = t;
t = t.replace('Con **113 voci aperte**', 'Con **114 voci aperte**');
if (t === b1) { console.error('prosa non trovata'); process.exit(1); }

// 3) riga di dettaglio dopo la 276
const dett276 = t.match(/^\| 276 \| .*$/m);
if (!dett276) { console.error('dettaglio 276 non trovato'); process.exit(1); }
const dett277 = "| 277 | **Composizioni di testo a più livelli** — *volute da Marco* | **Stato: 🔴 NON INIZIATA.** Tipi: ✨ nuova implementazione · 🎨 Admin + editor. Una composizione è una lista ordinata di righe, ognuna con testo esemplificativo, stile (font, peso, colore, effetto ombra/bordo) e trasformazione (rotazione, offset x/y). Si costruisce dall'Admin accanto agli stili di testo esistenti (`admin-text-styles-section.tsx`, rotte `admin-text-styles.ts`) e viaggia sugli stessi binari delle voci 192/264 (json valido, anteprima vera, ripiego dichiarato sul json rotto). Nel pannello Testo dell'editor (`text-sidebar.tsx`, che già unisce catalogo locale e del database con `unisciCataloghi` da `text-presets.ts`) la composizione appare in una sezione propria; applicarla crea un gruppo fabric di caselle di testo posizionate per offset, ognuna subito modificabile (la legge di casa: niente oggetti morti, voce 223). Criteri: composizione a 1..N righe (N senza tetto rigido), applicazione in un solo gesto con annulla unico, ogni riga ristilizzabile dopo. Prove: unitarie sul generatore di gruppo da composizione (offset e rotazioni al grado), e2e costruzione dall'Admin + applicazione nell'editor + modifica di una riga, json rotto senza incidenti. |";
t = t.replace(dett276[0], dett276[0] + '\n' + dett277);

// 4) PRESE
const presa = '| **277** | Gemello (a rotazione, alla prima liberazione) | 30/8 | **PRESA.** Composizioni di testo a più livelli (posizione 114). Prompt: `docs/PROMPT-GEMELLO-277-COMPOSIZIONI.md`. |';
const a276 = '| **276** | Gemello 1 | 30/8 |';
const i = t.indexOf(a276);
if (i < 0) { console.error('presa 276 non trovata'); process.exit(1); }
const fine = t.indexOf('\n', i);
t = t.slice(0, fine + 1) + presa + '\n' + t.slice(fine + 1);

fs.writeFileSync('ROADMAP.md', t);
console.log('277 registrata in ROADMAP');
