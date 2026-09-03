const fs = require('fs');
let t = fs.readFileSync('ROADMAP.md', 'utf8');

// carta ordine 107 (dopo l'ultima esistente)
const ultime = [...t.slice(t.indexOf("### 🔢 L'ORDINE DI PRIORITÀ"), t.indexOf('### Miei — li posso fare da solo')).matchAll(/^\| \*\*(\d+)\*\* \| (?:🔴|🟡|⛔|🔶|🟢|📌)? ?\*\*(\d+[a-z]?)\*\*/gm)];
const ultima = ultime[ultime.length - 1];
const nuovaPos = Number(ultima[1]) + 1;
const carta = `| **${nuovaPos}** | 🔴 **278** — Musica: la riga in ascolto si vede, e la barra di progresso comanda il brano *(chiesta da Marco il 31/8 con screenshot)* | Nel pannello Musica, quando un brano parte deve VEDERSI che sta suonando: una luce che gira attorno alla riga in ascolto, così il bottone non sembra morto. E accanto al play una barra di progresso dinamica per andare avanti e indietro nel brano. Criteri: l'effetto solo sulla riga che suona, la barra cercabile a trascinamento e da tastiera, il tempo rimanente visibile; una sola musica per volta. |`;
const ultimaRiga = t.slice(0, t.indexOf('\n', ultima.index)).split('\n').pop();
t = t.replace(ultimaRiga, ultimaRiga + '\n' + carta);

// prosa
const b1 = t;
t = t.replace('Con **106 voci aperte**', 'Con **107 voci aperte**');
if (t === b1) { console.error('prosa non trovata'); process.exit(1); }

// dettaglio dopo l'ultimo dettaglio esistente (riga | NNN | ** in coda al blocco dettagli)
const dettagli = [...t.matchAll(/^\| (\d+[a-z]?) \| \*\*[^|]*/gm)];
const ultimaDet = dettagli[dettagli.length - 1];
const rigaDet = t.slice(t.indexOf(ultimaDet[0])).split('\n')[0];
const dett278 = '| 278 | **Musica: riga viva e barra di progresso** — *chiesta da Marco il 31/8* | **Stato: 🔴 NON INIZIATA.** Tipi: 🎨 miglioramento grafico/UX · ✨ piccola implementazione. File: \\`src/features/editor/components/musica-media.tsx\\` (150 righe, un solo \\`Audio\\` condiviso in \\`audioRef\\`, stato \\`inAscolto\\` = id della riga in riproduzione, righe con classe \\`rounded-lg border border-border/70 p-2 text-[13px]\\`). Tre cure: (1) **luce che gira** attorno alla riga in ascolto — anello conico CSS in rotazione (\\`conic-gradient\\` + keyframes, GPU, solo sulla riga attiva, \\`prefers-reduced-motion\\` rispettato); (2) **barra di progresso** con \\`timeupdate\\`: avanzamento, trascinamento per il seek, tempo trascorso/totale; (3) igiene: cleanup alla smontatura, una sola fonte sonora, pausa al cambio riga. Criteri: nessun nuovo state globale, l\'effetto sparisce in pausa (resta un bordo tenue), il seek non fa partire download nuovi. Prove: e2e con audio di prova servito da rotta locale — play accende l\'effetto (testid), la barra avanza, il trascinamento cambia \\`currentTime\\`, pausa ferma tutto; unitarie sulla formattazione del tempo. |';
t = t.replace(rigaDet, rigaDet + '\n' + dett278);

// PRESE
const presa = '| **278** | Gemello (a rotazione) | 31/8 | **PRESA.** Musica: luce che gira sulla riga in ascolto + barra di progresso con seek. Prompt: `docs/PROMPT-GEMELLO-278-MUSICA-PLAYER.md`. |';
const aPrev = '| **3 test rossi** | Gemello 2 (con la 261) | 31/8 |';
const iP = t.indexOf(aPrev);
if (iP < 0) { console.error('ancora prese non trovata'); process.exit(1); }
const fineP = t.indexOf('\n', iP);
t = t.slice(0, fineP + 1) + presa + '\n' + t.slice(fineP + 1);

fs.writeFileSync('ROADMAP.md', t);
console.log('278 registrata, posizione ' + nuovaPos);
