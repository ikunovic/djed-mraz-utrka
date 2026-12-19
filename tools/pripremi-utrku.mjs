// Priprema LFS-a za utrku jednim pokretanjem (Single Player, Blackwood, layout, AI Mraz/Grinch/Nikola, svoj auto u gledatelje).
//   node tools/pripremi-utrku.mjs [--admin LOZINKA] [--bez-klika] [--bez-djeteta]
// Pokreće je i server.mjs kad operater klikne START ili "Pripremi LFS" (sve s weba).
// Svaki korak se potvrđuje iz LFS-a (IS_STA, IS_NPL); ako nešto ne prođe, skripta kaže što točno kliknuti.
// Ne šalje /restart: to radi START na operaterskoj stranici (server.mjs).
import '../lib/insim-compat.mjs';
import { InSim } from 'node-insim';
import { PacketType, IS_TINY, IS_MST, IS_SCC, TinyType } from 'node-insim/packets';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'config.json'), 'utf8'));
const adminFile = path.join(dir, 'lokalno-admin.txt');
const admin = arg('--admin') ?? (fs.existsSync(adminFile) ? fs.readFileSync(adminFile, 'utf8').split(/\r?\n/)[0].trim() : (cfg.lfs.admin_password || ''));
const race = cfg.race || {};
const TRACK = arg('--staza') || 'BL1';
const LAYOUT = race.layout || 'djedmraz';
const AIS = [race.santa_ai_name || 'Mraz', ...(race.extra_ai || ['Grinch', 'Nikola'])];
const noClick = args.includes('--bez-klika');
const withKid = !args.includes('--bez-djeteta');   // event: dijete vozi (ljudski auto u utrci); proba: samo AI

const ISS_GAME = 1, ISS_FRONT_END = 256, ISS_MULTI = 512;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const strip = (s) => String(s || '').replace(/\^[0-9LGCJEHTBSKV8]/g, '');
const log = (s) => console.log(s);
const ok = (s) => console.log('  [OK] ' + s);
const err = (s) => console.log('  [!!] ' + s);

let sta = null;
const players = new Map();   // PLID -> { name, ai }
const inSim = new InSim();

const send = async (msg, pause = 700) => { inSim.send(new IS_MST({ Msg: msg })); await sleep(pause); };
const refresh = async () => {
  inSim.send(new IS_TINY({ ReqI: 2, SubT: TinyType.TINY_SST }));
  players.clear();
  inSim.send(new IS_TINY({ ReqI: 3, SubT: TinyType.TINY_NPL }));
  await sleep(600);
};
const waitFor = async (cond, seconds, step = 500) => {
  for (let t = 0; t < seconds * 1000; t += step) { await refresh(); if (cond()) return true; await sleep(step); }
  return false;
};
const inRace = () => sta && (sta.Flags & ISS_GAME) && !(sta.Flags & ISS_FRONT_END) && sta.RaceInProg > 0;
const aiNames = () => [...players.values()].filter(p => p.ai).map(p => p.name.toLowerCase());
const humans = () => [...players.values()].filter(p => !p.ai);

// klik / tipkanje u LFS prozoru (tools/lfs-klik.ps1); vraća true ako je poslano
const klik = (...a) => {
  if (noClick) return false;
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(dir, 'tools', 'lfs-klik.ps1'), '-Title', 'Live for Speed', ...a], { encoding: 'utf8' });
  return r.status === 0 && !/PREKID/.test(r.stdout || '');
};
// rezerva za naredbe s parametrom: upiši u chat (T, tekst, Enter)
const chat = async (text) => { if (klik('-Key', '0x54')) { await sleep(400); klik('-Text', text); await sleep(300); klik('-Key', 'enter'); await sleep(800); return true; } return false; };

let unknownAi = false;
const addAis = async () => {
  await refresh();
  for (const name of AIS) {
    if (aiNames().includes(name.toLowerCase())) { ok(name + ' je već tu'); continue; }
    unknownAi = false;
    await send('/ai ' + name, 1500);
    let joined = await waitFor(() => aiNames().includes(name.toLowerCase()), 4);
    if (!joined && !unknownAi && await chat('/ai ' + name)) joined = await waitFor(() => aiNames().includes(name.toLowerCase()), 4);
    if (joined) ok(name + ' dodan');
    else if (unknownAi) { err(`LFS ne poznaje AI vozača "${name}". Zatvori LFS, pokreni: node tools/ai-imena.mjs, pa ponovo ovu skriptu.`); process.exit(1); }
    else err(`${name} nije dodan: u LFS-u T, upiši /ai ${name}, Enter`);
  }
};

inSim.on(PacketType.ISP_STA, (p) => { sta = p; });
inSim.on(PacketType.ISP_NPL, (p) => { players.set(p.PLID, { name: strip(p.PName), ai: !!(p.PType & 2) }); });
inSim.on(PacketType.ISP_PLL, (p) => { players.delete(p.PLID); });
inSim.on(PacketType.ISP_MSO, (p) => { const m = strip(p.Msg); if (!m) return; if (/nepoznat|unknown/i.test(m) && /ai/i.test(m)) unknownAi = true; log('    LFS: ' + m); });
let done = false;
inSim.on('disconnect', () => { if (done) return; err('InSim veza prekinuta. Kriva admin lozinka u lokalno-admin.txt ili LFS nema /insim 29999.'); process.exit(1); });
inSim.on('error', (e) => { if (done) return; err('Nema veze s LFS-om (' + e.message + '). Pokreni LFS i u chatu upiši /insim 29999.'); process.exit(1); });

inSim.on('connect', async () => {
  log('== Priprema utrke s Djedom Mrazom ==');
  await refresh();
  if (!sta) { err('LFS ne odgovara.'); process.exit(1); }
  ok(`spojeno na LFS, staza ${sta.Track}`);

  // dijete mora biti u utrci; ako utrka vozi bez njega, vrati se na postavke utrke (/end) i složi iznova
  if (withKid && inRace() && humans().length === 0) { log('0) Utrka vozi bez djeteta: natrag na postavke utrke'); await send('/end', 2500); await refresh(); }

  // 1) Single Player i staza (samo ako utrka još ne vozi)
  if (!inRace()) {
    if (sta.Flags & ISS_MULTI) { err('LFS je u Multiplayeru. Za Single Player izađi iz hosta (Esc, Exit) pa ponovo pokreni skriptu.'); process.exit(1); }
    log('1) Single Player i staza');
    await send('/sp', 1500);
    // uvijek pošalji /track: nakon pokretanja LFS-a Single Player zna biti bez staze, a STA i dalje javlja staru
    await send('/track ' + TRACK, 2000); await refresh();
    if (sta.Track === TRACK) ok('staza ' + TRACK); else err(`staza je ${sta.Track}, a treba ${TRACK}: odaberi Blackwood GP ručno`);
    log('2) Ciljna linija (layout ' + LAYOUT + ')');
    await send('/axload ' + LAYOUT, 1000);   // samo u izborniku, nikad usred utrke (LFS se zna srušiti)

    // AI vozače dodaj već u izborniku (startna lista), tada ljudski auto ne treba
    log('3) AI vozači na startnoj listi: ' + AIS.join(', '));
    await addAis();
    if (withKid) {
      log('3b) Dijete (ljudski auto) na startnoj listi');
      if (!humans().length) await send('/join', 1500);
      if (await waitFor(() => humans().length > 0, 4)) ok('ljudski auto ' + humans()[0].name + ' je na listi');
      else err('ljudski auto nije na listi: u LFS-u klikni "uključi se u utrku"');
    }

    // GO: gumb KRENI dolje desno, inače čekaj da operater klikne
    log('4) Pokretanje utrke (KRENI)');
    // provjereno na LFS 0.7G, 1920x1080; lfs-klik vraća minimiziran prozor i dovodi ga u prvi plan
    // preko cijelog zaslona LFS prati relativni miš (rel), u prozoru apsolutni kursor (cursor): probaj oba
    let started = false;
    for (const method of ['rel', 'cursor', 'cursor']) {
      // prvi AI s novim autom (saonice) otvori poruku "Updated AI path info" s gumbom OK: Enter je zatvori
      if (method === 'cursor') { klik('-Key', 'enter'); await sleep(800); }
      if (klik('-X', '0.9375', '-Y', '0.963', '-Method', method)) log(`    kliknuo KRENI (${method}), čekam...`);
      if ((started = await waitFor(inRace, 6))) break;
    }
    if (!started) {
      log('    >>> U LFS-u klikni KRENI (dolje desno). Čekam do 2 minute... <<<');
      if (!(await waitFor(inRace, 120, 1000))) { err('utrka nije pokrenuta. Klikni KRENI i ponovo pokreni skriptu.'); process.exit(1); }
    }
  } else log('1-4) utrka već vozi, preskačem izbornik');
  ok('utrka vozi');

  // AI vozači na stazi: dodaj one kojih nema (npr. ako je utrka već vozila)
  log('5) AI vozači na stazi');
  await addAis();

  // proba bez djeteta: ljudski auto u gledatelje (inače stoji na stazi i blokira AI)
  await refresh();
  if (!withKid) log('6) Ljudski auto u gledatelje');
  for (const h of withKid ? [] : humans()) {
    await send('/spec ' + h.name, 1000);
  }
  if (!withKid && humans().length) {
    const gone = await waitFor(() => humans().length === 0, 4);
    if (gone) ok('ljudski auto je u gledateljima');
    else { err('ljudski auto je još na stazi: u LFS-u pritisni Shift+S'); }
  } else if (!withKid) ok('nema ljudskog auta na stazi');

  // 5) sažetak
  await refresh();
  // kamera: dijete vozi iz prvog lica (pogled vozača); LFS inače za novi auto pokaže pogled izvana
  for (const [plid, p] of players) if (!p.ai) { try { inSim.send(new IS_SCC({ ViewPLID: plid, InGameCam: 3 })); ok('pogled iz vozačevog sjedala za ' + p.name); } catch {} }
  const onTrack =[...players.values()].map(p => p.name + (p.ai ? ' (AI)' : '')).join(', ') || 'nitko';
  log('');
  log('Na stazi: ' + onTrack);
  const missing = AIS.filter(n => !aiNames().includes(n.toLowerCase()));
  const kidOk = withKid ? humans().length > 0 : humans().length === 0;
  if (missing.length === 0 && kidOk) {
    log('SVE SPREMNO.');
    done = true; inSim.disconnect(); setTimeout(() => process.exit(0), 300);
  } else {
    log('NIJE SVE SPREMNO: ' + [missing.length ? 'nedostaju ' + missing.join(', ') : '', !kidOk ? (withKid ? 'nema auta za dijete' : 'ljudski auto na stazi') : ''].filter(Boolean).join('; '));
    done = true; inSim.disconnect(); setTimeout(() => process.exit(2), 300);
  }
});

inSim.connect({ Host: cfg.lfs.host || '127.0.0.1', Port: cfg.lfs.port || 29999, IName: 'priprema', Admin: admin, ReqI: 1 });
