// Uparivanje laptopa s web operaterom: dobije ključ stanice bez kopiranja datoteke.
//   1. Na mobitelu: operator.html -> "🔗 Upari laptop" -> "Napravi kod" (6 brojeva, vrijedi 10 min, radi jednom).
//   2. Ovdje:      node tools/upari.mjs 123456
// Zapiše lokalno-web-kljuc.txt u mapu igre. Ključ ne ispisuje. Ako datoteka već postoji, ne dira je (osim s --zamijeni).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const code = (args.find((a) => /\d/.test(a)) || '').replace(/\D/g, '');
const file = path.join(root, 'lokalno-web-kljuc.txt');
let cfg = {}; try { cfg = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8')); } catch {}
const url = cfg.web?.url || 'https://staging.robokacija.hr/apps/ericsson/api.php';

if (code.length !== 6) { console.log('Upiši kod od 6 brojeva s operater stranice: node tools/upari.mjs 123456'); process.exit(1); }
if (fs.existsSync(file) && fs.readFileSync(file, 'utf8').trim() && !args.includes('--zamijeni')) {
  console.log('lokalno-web-kljuc.txt već postoji, ništa ne mijenjam. (Za novi ključ: --zamijeni)'); process.exit(0);
}
try {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pair: code }) });
  const j = await res.json().catch(() => ({}));
  if (!j.ok || !j.key) { console.log('Nije uspjelo: ' + (j.error || ('server ' + res.status))); process.exit(1); }
  fs.writeFileSync(file, j.key + '\n', 'utf8');
  console.log('OK: laptop je uparen, ključ je spremljen u lokalno-web-kljuc.txt.\nSljedeće: node tools/provjera.mjs');
} catch (e) { console.log('Nema veze s ' + new URL(url).host + ': ' + e.message); process.exit(1); }
