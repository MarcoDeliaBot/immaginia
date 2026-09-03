const { execSync } = require('child_process');
const mio = process.pid;
const righe = execSync('tasklist /FI "IMAGENAME eq node.exe" /FO CSV', { encoding: 'utf8' })
  .trim()
  .split('\n')
  .slice(1);
let uccisi = 0;
for (const riga of righe) {
  const campi = riga.match(/"([^"]+)"/g)?.map((c) => c.slice(1, -1));
  if (!campi) continue;
  const [nome, pid, , , memK] = campi;
  const mb = parseInt(memK.replace(/[^0-9]/g, ''), 10) / 1024;
  if (mb > 1024 && Number(pid) !== mio) {
    console.log(`kill ${pid} (${Math.round(mb)} MB)`);
    try { process.kill(Number(pid), 'KILL'); uccisi++; } catch (e) { console.log('  fallito:', e.message); }
  }
}
console.log('uccisi:', uccisi);
