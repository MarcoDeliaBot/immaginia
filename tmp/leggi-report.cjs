const fs = require('fs');
const j = JSON.parse(fs.readFileSync('/home/immaginia/.local/state/immaginia/runs/20260902T175906+0200-6922eb9f-emergency.log.json', 'utf8'));
console.log('ok:', j.ok);
console.log('passi:', j.passi.map(p => p.passo + ':' + (p.esito || '?')).join(' | '));
if (j.proveFallite) {
  console.log('--- prove rosse:');
  j.proveFallite.forEach(f => console.log('ROSSA:', f.file || f.suite, '·', f.nome));
}
