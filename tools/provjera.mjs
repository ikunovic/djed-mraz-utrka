// Provjera laptopa za "Utrku s Djedom Mrazom": što je spremno, a što fali (i kako to popraviti).
//   node tools/provjera.mjs            (pokreće ga i postavi-laptop.bat)
// Ništa ne mijenja. Lozinke i ključ ne ispisuje, samo javi postoje li i rade li.
import fs from 'fs';
import path from 'path';
import net from 'net';
import { fileURLToPath } from 'url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rd = (f) => { try { return fs.readFileSync(path.join(root, f), 'utf8').trim(); } catch { return ''; } };
const cfg = JSON.parse(rd('config.json') || '{}');
let fails = 0, warns = 0;
const ok = (t) => console.log(`  OK    ${t}`);
const bad = (t, fix) => { fails++; console.log(`  FALI  ${t}\n        -> ${fix}`); };
const warn = (t, fix) => { warns++; console.log(`  PAZI  ${t}\n        -> ${fix}`); };

console.log('\nProvjera stanice "Utrka s Djedom Mrazom"\n');

// 1) Node i paketi
const major = +process.versions.node.split('.')[0];
major >= 20 ? ok(`Node.js ${process.versions.node}`) : bad(`Node.js ${process.versions.node} je prestar`, 'instaliraj LTS s https://nodejs.org');
fs.existsSync(path.join(root, 'node_modules', 'node-insim')) ? ok('paketi (npm install)') : bad('paketi nisu instalirani', 'u ovoj mapi pokreni: npm install');

// 2) LFS
const lfsDir = rd('lokalno-lfs-mapa.txt') || 'D:\\LFS';
const exe = path.join(lfsDir, 'LFS.exe');
if (!fs.existsSync(exe)) bad(`LFS.exe nije u ${lfsDir}`, 'instaliraj LFS (https://www.lfs.net/downloads) ili upiši pravu mapu u lokalno-lfs-mapa.txt (jedan redak)');
else {
  ok(`LFS u ${lfsDir}`);
  fs.existsSync(path.join(lfsDir, 'data', 'layout', 'BL1_djedmraz.lyt')) ? ok('ciljna linija (layout BL1_djedmraz)')
    : bad('nema layouta s ciljnom linijom', 'pokreni postavi-laptop.bat (kopira lfs-host\\BL1_djedmraz.lyt u LFS\\data\\layout)');
  fs.existsSync(path.join(lfsDir, 'mods', 'vehicles', 'SANTA SLEIGH', 'SANTA SLEIGH.veh')) ? ok('saonice (mod SANTA SLEIGH)')
    : bad('nema moda saonica', 'pokreni postavi-laptop.bat (kopira lfs-mod\\mods u LFS\\mods)');
  const lfsCfg = (() => { try { return fs.readFileSync(path.join(lfsDir, 'cfg.txt'), 'utf8'); } catch { return ''; } })();
  const ver = (() => { try { return (fs.readFileSync(path.join(lfsDir, 'deb.log'), 'utf8').match(/LFS: (\S+)/) || [])[1]; } catch { return null; } })();
  if (ver) (/^0\.([89]|\d{2})/.test(ver) ? ok(`LFS verzija ${ver}`) : bad(`LFS verzija ${ver} je prestara (testirano na 0.8D)`, 'ažuriraj LFS na najnoviju (https://www.lfs.net/downloads), pa ponovno postavi-laptop.bat'));
  const mf = (lfsCfg.match(/^Mod Filters (.+)$/m) || [])[1];
  if (mf && mf.trim().split(/\s+/)[3] !== '0') warn(`filter modova u LFS-u skriva dio modova (Mod Filters ${mf.trim()})`, 'zatvori LFS i u cfg.txt postavi: Mod Filters 00003fff 0f 03 0 0 (ili u odabiru auta isključi filter)');
  if (lfsCfg && !/^Selected Car SANTA SLEIGH/m.test(lfsCfg)) warn('u LFS-u nisu odabrane saonice', 'u Garaži odaberi SANTA SLEIGH, ili zatvori LFS i u cfg.txt postavi redak: Selected Car SANTA SLEIGH');
  const drv = (() => { try { return fs.readFileSync(path.join(lfsDir, 'data', 'misc', 'drv.nam'), 'latin1'); } catch { return ''; } })();
  if (drv && !['Mraz', 'Grinch', 'Nikola'].every(n => drv.includes(n))) warn('LFS ne zna AI imena Mraz, Grinch, Nikola', 'u LFS-u dodaj AI vozače s tim imenima (ili alat ai-imena s drugog laptopa)');
  if (!lfsCfg) warn('LFS još nije pokrenut ni jednom (nema cfg.txt)', 'pokreni LFS, prijavi se lfs.net računom s licencom S3 (lozinku upisuje Ivan)');
}

// 3) lokalne tajne (samo postoje li)
rd('lokalno-admin.txt') ? ok('lokalno-admin.txt (admin lozinka LFS-a)')
  : warn('nema lokalno-admin.txt', 'za Single Player nije nužno; za host: upiši admin lozinku hosta u lokalno-admin.txt (jedan redak), dobiješ je od Ivana');
const key = rd('lokalno-web-kljuc.txt');
key ? ok('lokalno-web-kljuc.txt (ključ za web ljestvicu)')
  : warn('nema ključa za web', 'bez njega ljestvica radi samo na TV-u. Ključ daje Ivan (password manager), spremi ga u lokalno-web-kljuc.txt');

// 4) web
const url = cfg.web?.url;
if (!url) warn('u config.json nema web.url', 'web ljestvica je isključena');
else {
  try {
    const p = await fetch(url + '?ping', { signal: AbortSignal.timeout(6000) }).then(r => r.json());
    p.ok ? ok(`web gore (${new URL(url).host}, API v${p.version})`) : bad('web ne odgovara ispravno', 'provjeri internet ili staging deploy');
    if (key && p.ok) {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, live: null }), signal: AbortSignal.timeout(6000) });
      r.status === 200 ? ok('ključ za web prihvaćen') : bad(`web odbija ključ (HTTP ${r.status})`, 'ključ u lokalno-web-kljuc.txt nije dobar; traži točan ključ od Ivana');
    }
  } catch (e) { bad(`nema veze s webom (${e.message})`, 'spoji internet (mobilni hotspot je dovoljan)'); }
}

// 5) LFS InSim (samo ako LFS radi)
const port = cfg.lfs?.port || 29999;
const open = await new Promise((res) => { const s = net.connect({ host: cfg.lfs?.host || '127.0.0.1', port }); s.setTimeout(1500);
  s.on('connect', () => { s.destroy(); res(true); }); s.on('error', () => res(false)); s.on('timeout', () => { s.destroy(); res(false); }); });
open ? ok(`LFS InSim sluša na portu ${port}`) : warn(`LFS InSim ne sluša na portu ${port}`, 'pokreni dan-D.bat (pokreće LFS s /insim=29999) ili u LFS chatu upiši: /insim 29999');

// 6) aplikacija
const app = await fetch('http://localhost:8080/api/state', { signal: AbortSignal.timeout(1500) }).then(r => r.json()).catch(() => null);
app ? ok(`aplikacija radi (LFS spojen: ${app.lfs?.connected ? 'da' : 'ne'})`) : warn('aplikacija ne radi', 'pokreni dan-D.bat');

console.log(fails ? `\n${fails} stvar(i) FALI, ${warns} za paziti. Popravi FALI pa ponovno pokreni provjeru.\n`
  : `\nSve bitno je spremno (${warns} za paziti). Pokreni dan-D.bat.\n`);
process.exitCode = fails ? 1 : 0;
