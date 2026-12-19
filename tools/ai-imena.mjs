// Upiše imena AI vozača (Mraz, Grinch, Nikola iz config.json) u LFS popis AI vozača data/misc/drv.nam,
// da "/ai Mraz" radi (inače LFS javi "Nepoznati AI vozač"). Jednom po računalu; LFS mora biti zatvoren.
//   node tools/ai-imena.mjs [--lfs C:\LFS] [--provjeri]
// drv.nam: "SRAINM" zaglavlje (12 B), zatim zapisi od 36 B: ime (24 B), tablica (8 B), 4 B.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const mapFile = path.join(dir, 'lokalno-lfs-mapa.txt');
const lfsDir = arg('--lfs') || (fs.existsSync(mapFile) ? fs.readFileSync(mapFile, 'utf8').split(/\r?\n/)[0].trim() : 'D:\\LFS');
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8'));
const names = [cfg.race?.santa_ai_name || 'Mraz', ...(cfg.race?.extra_ai || ['Grinch', 'Nikola'])];
const file = path.join(lfsDir, 'data', 'misc', 'drv.nam');
const HDR = 12, REC = 36;

const read = () => {
  const b = fs.readFileSync(file);
  if (b.toString('latin1', 0, 6) !== 'SRAINM') throw new Error('drv.nam nema očekivano zaglavlje SRAINM');
  const n = (b.length - HDR) / REC;
  if (!Number.isInteger(n)) throw new Error('drv.nam ima neočekivanu duljinu ' + b.length);
  const list = [];
  for (let i = 0; i < n; i++) list.push(b.toString('latin1', HDR + i * REC, HDR + i * REC + 24).replace(/\0.*$/s, ''));
  return { b, list };
};
const write = (buf, i, text, off, len) => { buf.fill(0, HDR + i * REC + off, HDR + i * REC + off + len); buf.write(text.slice(0, len - 1), HDR + i * REC + off, 'latin1'); };

if (!fs.existsSync(file)) { console.log('Nema ' + file + ' (pokreni LFS barem jednom ili upiši mapu u lokalno-lfs-mapa.txt)'); process.exit(1); }
const { b, list } = read();
const missing = names.filter(n => !list.some(x => x.toLowerCase() === n.toLowerCase()));
console.log('AI vozači u LFS-u: ' + list.slice(0, 8).join(', ') + (list.length > 8 ? ', ...' : ''));
if (!missing.length) { console.log('[OK] ' + names.join(', ') + ' već postoje'); process.exit(0); }
if (args.includes('--provjeri')) { console.log('[!!] nedostaju: ' + missing.join(', ')); process.exit(2); }

let running = false;
try { running = /LFS\.exe/i.test(execSync('tasklist /fi "imagename eq LFS.exe"', { encoding: 'utf8' })); } catch {}
if (running) { console.log('[!!] LFS radi. Zatvori ga (ili u chatu /exit) pa ponovo pokreni ovaj alat: LFS pri izlazu prepiše drv.nam.'); process.exit(1); }

fs.copyFileSync(file, file + '.bak');
// imena idu na prva mjesta koja nisu već jedno od traženih imena
let slot = 0;
for (const n of missing) {
  while (slot < list.length && names.some(x => x.toLowerCase() === list[slot].toLowerCase())) slot++;
  if (slot >= list.length) { console.log('[!!] nema slobodnog mjesta za ' + n); process.exit(1); }
  write(b, slot, n, 0, 24); write(b, slot, n.toUpperCase(), 24, 8);
  console.log(`  mjesto ${slot + 1}: ${list[slot]} -> ${n}`);
  list[slot] = n; slot++;
}
fs.writeFileSync(file, b);
console.log('[OK] upisano u ' + file + ' (stara verzija: drv.nam.bak)');
