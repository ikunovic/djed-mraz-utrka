// Djed Mraz utrka: spaja se na Live for Speed (InSim), mjeri metre u 90 s i poslužuje stranice za TV i operatera.
import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLfsUi } from './lib/lfs-ui.mjs';
import './lib/insim-compat.mjs';
import { InSim } from 'node-insim';
import { PacketType, IS_PLH, IS_TINY, IS_SCC, IS_JRR, JRRAction, ObjectInfo, TinyType, PlayerHCap, PlayerHCapFlags, InSimFlags } from 'node-insim/packets';
import {
  createRound, configureLane, startRound, abortRound, tick, timeLeftS,
  feedPosition, mciToMeters, stripColors, finalResults, levelTarget, pickSanta, santaMeters, failLane, laneWon, rankCompare, newLane } from './lib/round.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(fs.readFileSync(path.join(here, 'config.json'), 'utf8'));
const args = process.argv.slice(2);
const argVal = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
if (argVal('--lfs-host')) cfg.lfs.host = argVal('--lfs-host');
if (argVal('--lfs-port')) cfg.lfs.port = Number(argVal('--lfs-port'));
const readLocalAdmin = () => { try { return fs.readFileSync(path.join(here, 'lokalno-admin.txt'), 'utf8').trim(); } catch { return ''; } };   // lokalno, nije u gitu
cfg.lfs.admin_password = argVal('--lfs-admin') ?? process.env.LFS_ADMIN ?? (cfg.lfs.admin_password || readLocalAdmin());   // admin lozinka hosta (ne u repo)
if (argVal('--port')) cfg.http.port = Number(argVal('--port'));
if (args.includes('--no-handicap')) cfg.handicaps = false;   // ograničenje vožnje radi zaseban limiter.mjs
const includeAi = args.includes('--include-ai');            // test: AI vozači se mogu odabrati kao "dijete"
if (argVal('--duration')) cfg.round.duration_s = Number(argVal('--duration'));
if (argVal('--countdown')) cfg.round.countdown_s = Number(argVal('--countdown'));

const assistCfg = JSON.parse(fs.readFileSync(path.join(here, 'assist.json'), 'utf8'));
function resolveAssist(level) {
  const prof = cfg.levels[String(level)]?.profile || 'srednji';
  const p = assistCfg.profiles[prof];
  const vars = { ...assistCfg.controls, duration: cfg.round.duration_s };
  vars.duration_hint = assistCfg.duration_hint.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  const fill = (t) => t.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  return {
    profile: prof, label: p.label, gearbox: p.gearbox, start_view: p.start_view,
    steps: p.steps.map(x => ({ icon: x.icon, title: x.title, text: fill(x.text) })),
    hints: p.hints.map(k => ({ icon: k, label: k === 'reset' ? 'RESET' : k === 'gas' ? 'GAS' : 'KOČNICA', text: fill('{' + k + '}') })),
  };
}
// Koja traka je dijete za OVIM laptopom (1 ili 2): lokalno-traka.txt (jedan broj, nije u gitu) ili --traka N. Drugi laptop upiše 2.
const readLocalLane = () => { try { return fs.readFileSync(path.join(here, 'lokalno-traka.txt'), 'utf8').trim(); } catch { return ''; } };
const localLaneIdx = Math.max(0, (parseInt(argVal('--traka') ?? readLocalLane(), 10) || 1) - 1);
// ljudski auto ovog računala (u Single Playeru i na hostu lokalni igrač ima UCID 0)
const localHuman = () => [...players.values()].find(p => !p.ai && p.ucid === 0) || null;
function applyStartView() {
  const a = resolveAssist(round.level);
  const cam = a.start_view === 'cockpit' ? 3 : 0;      // VIEW_DRIVER : VIEW_FOLLOW (djeluje samo na računalu koje je spojeno na InSim)
  // kamera samo na auto ovog računala; prije se slala za svaku traku pa je zadnja (npr. AI na traci 2) "ukrala" pogled
  const me = localHuman();
  if (me) { try { inSim.send(new IS_SCC({ ViewPLID: me.plid, InGameCam: cam })); } catch {} }
}

const dataDir = path.join(here, 'data');
const boardFile = argVal('--board') || path.join(dataDir, 'rezultati.json');
fs.mkdirSync(path.dirname(boardFile), { recursive: true });
let board = [];
try { board = JSON.parse(fs.readFileSync(boardFile, 'utf8')); } catch { board = []; }
const saveBoard = () => { fs.writeFileSync(boardFile, JSON.stringify(board, null, 1)); webDirty = true; pushWeb(); };

// ---------- javna ljestvica (staging.robokacija.hr/apps/ericsson) ----------
// Šalje cijelu ljestvicu nakon svake runde; ako nema interneta, pokušava ponovno svakih 30 s.
// Ključ je samo lokalno (lokalno-web-kljuc.txt, nije u gitu); bez ključa ili s --no-web ništa se ne šalje.
const webUrl = argVal('--web-url') || cfg.web?.url || '';
const webKeyFile = argVal('--web-key-file') ? path.resolve(argVal('--web-key-file')) : path.join(here, 'lokalno-web-kljuc.txt');
const station = localLaneIdx + 1;          // broj stanice na webu = traka ovog laptopa (lokalno-traka.txt)
const webKey = fs.existsSync(webKeyFile) ? fs.readFileSync(webKeyFile, 'utf8').trim() : '';
const webOn = !!(webUrl && webKey && !args.includes('--no-web'));
// TESTNI laptop (lokalno-test.txt ili --test): smije glumiti stanicu (naredbe s weba, prikaz uživo), ali samo dok je pravi
// laptop te stanice ugašen, i nikad ne šalje svoju ljestvicu.
// Dva laptopa s istom stanicom dobivaju iste naredbe s weba i prepisuju si ljestvicu, pa se testni laptop sam povuče
// čim vidi da web za njegovu stanicu piše netko drugi. Pravi laptop (bez lokalno-test.txt) uvijek radi kao i prije.
const testMode = args.includes('--test') || fs.existsSync(path.join(here, 'lokalno-test.txt'));
let webActive = !testMode, peerMismatch = 0, lastSentState = null, peerMsg = '';
const stateKey = (st) => st ? JSON.stringify([st.phase, st.car, st.lane?.name, st.lane?.distance_m, st.lane?.finished]) : '';
function peerLog(m) { if (m !== peerMsg) { peerMsg = m; console.log('[web] ' + m); } }
async function checkPeer() {
  try {
    const res = await fetch(webUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: webKey, stations: 1 }), signal: AbortSignal.timeout(5000) });
    const j = await res.json().catch(() => ({}));
    if (!j.ok) { webActive = false; return peerLog('testni laptop: ne mogu provjeriti stanicu (' + (j.error || res.status) + '), ostajem bez weba'); }
    const r = (j.stations || []).find(x => x.station === station) || {};
    if (!webActive) {
      if (r.online) return peerLog(`testni laptop: stanica ${station} je zauzeta (pravi laptop radi), čekam bez weba`);
      webActive = true; peerMismatch = 0; lastSentState = null;
      return peerLog(`testni laptop: stanica ${station} je slobodna, glumim je`);
    }
    // aktivni testni laptop: ako stanje na webu nije ono što smo mi zadnje poslali, piše ga još netko
    if (lastSentState && r.state && stateKey(r.state) !== stateKey(lastSentState)) peerMismatch++; else peerMismatch = 0;
    if (peerMismatch >= 2) { webActive = false; peerLog(`testni laptop: stanicu ${station} piše i drugi laptop, povlačim se s weba`); }
  } catch {}
}
// dok čeka, provjerava svake 4 s; dok glumi stanicu, provjera ide tik prije svakog trećeg vlastitog upisa (pollRemote),
// jer se tada vidi je li netko drugi pisao u zadnjih ~1,5 s
let pollCount = 0;
if (webOn && testMode) { console.log(`TESTNI laptop: stanica ${station} samo dok je pravi laptop ugašen`); checkPeer(); setInterval(() => { if (!webActive) checkPeer(); }, 4000); }
let webDirty = false, webBusy = false, lastSantaM = 0;
async function pushWeb() {
  // testni laptop nikad ne šalje ljestvicu: zamijenio bi prave rezultate stanice (rezultati mu ostaju lokalno)
  if (!webOn || testMode || webBusy || !webDirty) return;
  webBusy = true;
  const best = new Map();                 // jedan redak po nadimku: najbolja vožnja
  for (const r of board) { const b = best.get(r.name); if (!b || rankCompare(r, b) < 0) best.set(r.name, r); }
  const rows = [...best.values()].sort(rankCompare).slice(0, 60)
    .map(r => ({ name: r.name, distance_m: r.distance_m, beat_santa: !!r.beat_santa, time_s: r.time_s ?? null, failed: r.failed ?? null, at: r.at }));
  try {
    const res = await fetch(webUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: webKey, station, board: rows, finish_m: round.finishM, santa_m: lastSantaM }), signal: AbortSignal.timeout(8000) });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.ok) { webDirty = false; console.log(`[web] ljestvica poslana (${j.rows} redaka)`); }
    else console.log('[web] odbijeno:', res.status, j.error || '');
  } catch (e) { console.log('[web] nema veze:', e.message); }
  webBusy = false;
}
if (webOn) setInterval(pushWeb, 30000);
// Utrka uživo na webu: dok runda traje, svake 2 s pošalje kratko stanje (nadimci, metri, Djed, preostalo vrijeme).
// Kad runda završi, pošalje live:null pa web makne okvir "UŽIVO". Isključi s "web.live": false u config.json.
const liveOn = webOn && cfg.web?.live !== false;
let liveBusy = false, liveWasOn = false;
async function pushLive() {
  if (!liveOn || !webActive || liveBusy) return;
  const on = round.phase === 'countdown' || round.phase === 'running';
  if (!on && !liveWasOn) return;
  liveBusy = true;
  const now = Date.now();
  const live = on ? {
    phase: round.phase,
    time_left_s: Math.max(0, Math.round(timeLeftS(round, now))),
    finish_m: round.finishM,
    kids: round.lanes.filter(l => l.active && l.name).map(l => ({ name: String(l.name).slice(0, 16), distance_m: Math.round(l.distance),
      finished: !!l.finishedAt, failed: l.failed ?? null, time_s: l.finishedAt ? Math.round((l.finishedAt - round.startedAt) / 10) / 100 : null })),
    santa_m: Math.round(round.santa.active ? round.santa.distance : 0),
    santa_wait_s: round.phase === 'running' && now - round.startedAt < round.santaDelayS * 1000 ? Math.ceil(round.santaDelayS - (now - round.startedAt) / 1000) : null,
  } : null;
  try {
    const res = await fetch(webUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: webKey, station, live }), signal: AbortSignal.timeout(4000) });
    if (res.ok) liveWasOn = on;
  } catch {}
  liveBusy = false;
}
if (liveOn) setInterval(pushLive, 2000);

// Upravljanje s weba (operator.html na stagingu, s bilo kojeg uređaja). Laptop je iza routera, pa web ne može zvati njega:
// laptop svake ~1,5 s javi svoje stanje i povuče naredbe za svoju stanicu (api.php, "poll"). Naredbe izvršava kroz vlastiti
// lokalni API (isto kao gumbi na lokalnoj operaterskoj stranici). Isključi s "web.remote": false u config.json.
const remoteOn = webOn && cfg.web?.remote !== false;
let remoteAck = -1, remoteBusy = false, remoteErr = '', remoteOkAt = 0;
function remoteState() {
  const s = snapshot(), l = s.lanes[localLaneIdx] || {};
  return {
    phase: s.phase, time_left_s: Math.max(0, Math.round(s.timeLeftS ?? 0)), lfs: s.lfs.connected, race: s.lfs.race > 0,
    car: localHuman()?.name || '', prep: s.prep, level: String(round.level),
    levels: Object.fromEntries(Object.entries(cfg.levels).map(([k, v]) => [k, v.label])),
    lane: { name: l.name || '', distance_m: l.distance_m || 0, finished: !!l.finished, failed: l.failed ?? null, time_s: l.time_s ?? null,
      beat_santa: !!(lastResult || []).find(x => x.name === l.name && x.beat_santa) },
    santa_m: Math.round(round.santa.active ? round.santa.distance : 0), error: remoteErr,
  };
}
async function localApi(action, body = {}) {
  const r = await fetch(`http://127.0.0.1:${cfg.http.port}/api/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  return r.ok ? '' : (j.error || j.reason || `${action}: greška ${r.status}`);
}
async function runRemote(c) {
  console.log(`[web] naredba ${c.seq}: ${c.action}${c.name !== undefined ? ' "' + c.name + '"' : ''}${c.level ? ' ' + c.level : ''}`);
  const map = { name: ['lane', { i: localLaneIdx, name: c.name ?? '' }], start: ['start'], stop: ['stop'], new: ['new'], prepare: ['prepare'], level: ['level', { level: c.level }] };
  const m = map[c.action]; if (!m) return;
  remoteErr = await localApi(m[0], m[1]).catch(e => e.message);
  if (remoteErr) console.log('[web] ' + remoteErr);
}
async function pollRemote() {
  if (!webActive) return;
  if (remoteBusy) return;
  remoteBusy = true;
  if (testMode && ++pollCount % 3 === 0) { await checkPeer(); if (!webActive) { remoteBusy = false; return; } }
  try {
    const res = await fetch(webUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: webKey, station, poll: { ack: remoteAck, state: (lastSentState = remoteState()) } }), signal: AbortSignal.timeout(5000) });
    const j = await res.json();
    if (j.ok) {
      if (!remoteOkAt) console.log(`[web] upravljanje s weba spojeno (stanica ${station})`);
      remoteOkAt = Date.now();
      const cmds = (j.cmds || []).sort((a, b) => a.seq - b.seq);
      remoteAck = Math.max(remoteAck, j.seq ?? 0, ...cmds.map(c => c.seq));
      // naredbe ne čekamo (START s pripremom LFS-a traje ~30 s); redom, jedna za drugom
      remoteQueue = remoteQueue.then(async () => { for (const c of cmds) await runRemote(c); });
    } else console.log('[web] upravljanje:', j.error || res.status);
  } catch (e) { if (remoteOkAt && Date.now() - remoteOkAt > 15000) { console.log('[web] nema veze s webom:', e.message); remoteOkAt = 0; } }
  remoteBusy = false;
}
let remoteQueue = Promise.resolve();
if (remoteOn) { setInterval(pollRemote, 1500); console.log(`Upravljanje s weba: stanica ${station}, ${webUrl.replace(/api\.php$/, 'operator.html')}`); }

const round = createRound(cfg);
const players = new Map(); // plid -> {plid, ucid, name, ai}
let lfsConnected = false, connectedAt = 0;
let lastResult = null;

// ---------- InSim ----------
const inSim = new InSim();
function connectLfs() {
  inSim.connect({
    Host: cfg.lfs.host,
    Port: cfg.lfs.port,
    IName: 'Djed Mraz utrka',
    Admin: cfg.lfs.admin_password,
    Flags: InSimFlags.ISF_MCI | InSimFlags.ISF_CON,
    Interval: cfg.lfs.interval_ms,
    ReqI: 1,
  });
}
inSim.on('connect', () => {
  lfsConnected = true; connectedAt = Date.now(); console.log('LFS: spojeno');
  // zatraži popis igrača koji su već na stazi
  inSim.send(new IS_TINY({ ReqI: 2, SubT: TinyType.TINY_NPL }));
  inSim.send(new IS_TINY({ ReqI: 3, SubT: TinyType.TINY_SST }));
});
let raceInProg = null;   // 0 = nema utrke (izbornik / treba kliknuti GO), 1 = utrka, 2 = kvalifikacije
inSim.on(PacketType.ISP_STA, (p) => { raceInProg = p.RaceInProg; });
inSim.on('disconnect', () => { const quick = lfsConnected && Date.now() - connectedAt < 2000; lfsConnected = false; players.clear(); console.log('LFS: veza prekinuta, ponovno za 3 s' + (quick ? ' (LFS je odmah prekinuo: kriva ili nedostaje admin lozinka? --lfs-admin ili LFS_ADMIN)' : '')); setTimeout(connectLfs, 3000); broadcast(); });
inSim.on('error', (e) => { console.log('LFS greška:', e.message); });
inSim.on(PacketType.ISP_NPL, (p) => {
  const name = stripColors(p.PName), ai = !!(p.PType & 2);
  players.set(p.PLID, { plid: p.PLID, ucid: p.UCID, name, ai });
  // Djed se priključio iz boksa: od sada se mjere njegovi metri (od mjesta gdje je krenuo)
  if (round.santaPending && ai && name.toLowerCase() === santaAiName.toLowerCase()) {
    Object.assign(round.santa, { plid: p.PLID, active: true, distance: 0, last: null, finishedAt: null });
    round.santaPending = false; santaJoinAt = 0; applyHandicaps(true);
    say('Djed Mraz izlazi iz boksa s punom vrećom! Bježi!'); console.log('[djed] priključio se, PLID', p.PLID);
  }
  broadcast();
});
inSim.on(PacketType.ISP_PLL, (p) => { players.delete(p.PLID); broadcast(); });
// Popis igrača zna zastarjeti (povratak u izbornik, nova utrka, restart): tada ga obriši i zatraži iznova.
function refreshPlayers() {           // stari unosi koji ne stignu u novom popisu (NPL) unutar 1,5 s se brišu
  const stale = new Set(players.keys());
  const seen = (p) => stale.delete(p.PLID);
  inSim.on(PacketType.ISP_NPL, seen);
  try { inSim.send(new IS_TINY({ ReqI: 2, SubT: TinyType.TINY_NPL })); } catch {}
  setTimeout(() => { inSim.off(PacketType.ISP_NPL, seen); if (stale.size) { for (const id of stale) players.delete(id); broadcast(); } }, 1500);
}
for (const t of [PacketType.ISP_RST, PacketType.ISP_MPE, PacketType.ISP_REN]) inSim.on(t, refreshPlayers);
inSim.on(PacketType.ISP_RST, () => { if (round.waitGreen) round.rstSeenAt = Date.now(); });
setInterval(() => { if (lfsConnected && round.phase === 'idle') refreshPlayers(); }, 15000);
inSim.on(PacketType.ISP_MCI, (p) => {
  const now = Date.now();
  if (round.phase === 'countdown' && round.waitGreen && round.rstSeenAt && now - round.rstSeenAt > 800) {
    const ids = new Set([...round.lanes.filter(l => l.active).map(l => l.plid), round.santa.plid].filter(x => x != null));
    if (p.Info.some(c => ids.has(c.PLID) && c.Speed / 327.68 > 1)) { round.countdownEndsAt = now; round.waitGreen = false; }
  }
  // Djed na startu: zapamti točku iza zadnjeg auta (u smjeru vožnje), tamo će stajati dok puni vreću
  if (round.santaHold && round.phase === 'countdown' && round.rstSeenAt && now - round.rstSeenAt > 1500) {
    const s = p.Info.find(c => c.PLID === round.santa.plid);
    if (s && s.Speed / 327.68 < 0.5) {
      const h = s.Heading / 32768 * Math.PI, fx = -Math.sin(h), fy = Math.cos(h), M = 65536;
      const near = p.Info.filter(c => Math.hypot(c.X - s.X, c.Y - s.Y) < 60 * M);
      const rear = near.reduce((r, c) => (c.X * fx + c.Y * fy < r.X * fx + r.Y * fy ? c : r), s);
      const back = rear === s ? 0 : 8 * M;
      round.santaGrid = { X: Math.round((rear.X - fx * back) / 4096), Y: Math.round((rear.Y - fy * back) / 4096),
        Zbyte: Math.min(240, Math.round(rear.Z / 16384) + 1), Heading: ((s.Heading >> 8) + 128) & 255 };
    }
  }
  for (const c of p.Info) feedPosition(round, c.PLID, mciToMeters(c), now);
});
// Sudar s Djedom: IS_CON daje brzinu približavanja (SpClose, 10 = 1 m/s). Jači udarac = traka pada.
inSim.on(PacketType.ISP_CON, (p) => {
  const sp = (p.SpClose & 0x0fff) / 10;
  const a = p.A.PLID, b = p.B.PLID, s = round.santa.plid;
  if (round.phase !== 'running' || s == null || (a !== s && b !== s)) return;
  if (round.santaHold && Date.now() - round.startedAt < (round.santaDelayS + 2) * 1000) return;   // Djed stoji na startu: dodir se ne računa
  const kid = a === s ? b : a;
  const lim = cfg.race?.crash_ms ?? 3;
  console.log(`[udarac] PLID ${kid} u Djeda ${sp.toFixed(1)} m/s (granica ${lim})`);
  if (sp >= lim) { const l = failLane(round, kid, 'udarac'); if (l) say(`Udarac u Djeda Mraza! ${l.name} ispada iz utrke.`); }
});
const santaAiName = cfg.race?.santa_ai_name || 'Mraz';
const extraRe = new RegExp((cfg.race?.extra_ai || ['Grinch', 'Nikola']).join('|'), 'i');
let santaJoinAt = 0, santaJoinSent = 0;   // kad poslati /ai Djeda; kad je poslano (za rezervu ako se ne javi)
const ui = createLfsUi((pkt) => { if (lfsConnected) { try { inSim.send(pkt); } catch {} } });

function applyHandicaps(on) {
  const r = cfg.race || {};
  // težina mijenja samo Djeda: jačina njegovog auta (levels.N.santa_intake_pct); Grinch i Nikola kao djeca (extra_intake_pct)
  const santaTRes = cfg.levels[String(round.level)]?.santa_intake_pct ?? r.santa_intake_pct ?? 0;
  const aiCaps = [];
  if (round.santa.plid != null) aiCaps.push(new PlayerHCap({ PLID: round.santa.plid,
      Flags: PlayerHCapFlags.MASS | PlayerHCapFlags.INTAKE_RESTRICTION | PlayerHCapFlags.SILENT,
      H_Mass: on ? (r.santa_mass_kg || 0) : 0, H_TRes: on ? santaTRes : 0 }));
  for (const e of round.extras || []) if (e.plid != null) aiCaps.push(new PlayerHCap({ PLID: e.plid,
      Flags: PlayerHCapFlags.MASS | PlayerHCapFlags.INTAKE_RESTRICTION | PlayerHCapFlags.SILENT,
      H_Mass: 0, H_TRes: on ? (r.extra_intake_pct || 0) : 0 }));
  if (aiCaps.length && lfsConnected) {
    try { inSim.send(new IS_PLH({ ReqI: 0, NumP: aiCaps.length, HCaps: aiCaps })); } catch (e) { console.log('PLH AI:', e.message); }
  }
  if (cfg.handicaps === false) return;
  const lv = cfg.levels[String(round.level)];
  const caps = round.lanes.filter(l => l.plid != null).map(l => new PlayerHCap({
    PLID: l.plid,
    Flags: PlayerHCapFlags.MASS | PlayerHCapFlags.INTAKE_RESTRICTION | PlayerHCapFlags.SILENT,
    H_Mass: on ? (lv.extra_mass_kg || 0) : 0,
    H_TRes: on ? (lv.intake_restriction_pct || 0) : 0,
  }));
  if (!caps.length || !lfsConnected) return;
  try { inSim.send(new IS_PLH({ ReqI: 0, NumP: caps.length, HCaps: caps })); } catch (e) { console.log('PLH greška:', e.message); }
}
const fmtS = (t) => t.toFixed(2).replace('.', ',') + ' s';
export function resultLine(r) {
  if (r.failed === 'udarac') return `${r.name}: udarac u Djeda, vožnja ne vrijedi.`;
  if (!r.time_s) return `${r.name}: ${r.distance_m} m u 90 s. Stani na kraj reda pa pokušaj opet!`;
  if (r.gap_s != null) return r.gap_s > 0 ? `${r.name}: ${fmtS(r.time_s)}, ${fmtS(r.gap_s)} ispred Djeda!` : `${r.name}: ${fmtS(r.time_s)}, Djed je bio brži ${fmtS(-r.gap_s)}.`;
  return `${r.name}: ${fmtS(r.time_s)}, Djed je bio ${r.gap_m} m iza!`;
}
function say(msg) { if (lfsConnected) { try { inSim.sendLocalMessage(msg); } catch {} } }

// ---------- stanje i SSE ----------
const clients = new Set();
function snapshot() {
  const now = Date.now();
  const target = levelTarget(cfg, round.level);
  return {
    t: now,
    lfs: { connected: lfsConnected, host: cfg.lfs.host, port: cfg.lfs.port, race: raceInProg },
    prep: { running: prep.running, ok: prep.ok, last: prep.lines.at(-1) || '' },
    local_lane: localLaneIdx,
    phase: round.phase,
    level: round.level,
    assist: resolveAssist(round.level),
    levels: cfg.levels,
    santa: round.santa.active
      ? { name: cfg.santa_name, target_m: target, real: true, distance_m: Math.round(round.santa.distance), finished: !!round.santa.finishedAt,
          waitS: round.santaHold && round.phase === 'running' && now - round.startedAt < round.santaDelayS * 1000 ? Math.ceil(round.santaDelayS - (now - round.startedAt) / 1000) : null,
          time_s: round.santa.finishedAt ? Math.round((round.santa.finishedAt - round.startedAt) / 10) / 100 : null }
      : { name: cfg.santa_name, target_m: target, real: false, pending: round.santaPending,
          waitS: round.santaPending && round.phase === 'running' ? Math.max(0, Math.ceil(round.santaDelayS - (now - round.startedAt) / 1000)) : null },
    extras: round.extras.filter(e => e.active).map(e => ({ name: e.name, distance_m: Math.round(e.distance), finished: !!e.finishedAt })),
    durationS: round.durationS,
    timeLeftS: timeLeftS(round, now),
    finishM: round.finishM,
    lanes: round.lanes.map(l => ({ name: l.name, plid: l.plid, active: l.active, distance_m: Math.round(l.distance),
      finished: !!l.finishedAt, failed: l.failed, time_s: l.finishedAt ? Math.round((l.finishedAt - round.startedAt) / 10) / 100 : null,
      santa_at_finish: l.santaAtFinish != null ? Math.round(l.santaAtFinish) : null })),
    players: [...players.values()].filter(p => includeAi || !p.ai),
    board: board.slice().sort(rankCompare).slice(0, 15),
    lastResult,
  };
}
function broadcast() {
  const data = `data: ${JSON.stringify(snapshot())}\n\n`;
  for (const res of clients) res.write(data);
}
setInterval(() => {
  const nowT = Date.now();
  // Djed puni vreću u boksu: nakon santaDelayS ga dodaj u utrku (/ai). Ako se ne javi za 6 s, ostaje virtualni Djed.
  if (round.phase === 'running' && round.santaPending) {
    if (!santaJoinSent && nowT - round.startedAt >= round.santaDelayS * 1000) { santaJoinSent = nowT; try { inSim.sendMessage(`/ai ${santaAiName}`); } catch {} }
    else if (santaJoinSent && nowT - santaJoinSent > 6000) { round.santaPending = false; console.log('[djed] AI se nije priključio, virtualni Djed'); }
  }
  // Djed stoji na startu (iza zadnjeg auta) dok puni vreću: IS_JRR ga stalno vraća na tu točku, poslije vozi sam
  if (round.phase === 'running' && round.santaHold && round.santaGrid && round.santa.plid != null && nowT - round.startedAt < round.santaDelayS * 1000) {
    try { inSim.send(new IS_JRR({ PLID: round.santa.plid, JRRAction: JRRAction.JRR_RESET_NO_REPAIR, StartPos: new ObjectInfo({ ...round.santaGrid, Flags: 0x80, Index: 0 }) })); } catch {}
  }
  const ev = tick(round, nowT);
  if (ev === 'finished') {
    applyHandicaps(false);
    const res = finalResults(round, cfg);
    lastSantaM = Math.round(round.santa.active ? santaMeters(round, cfg) : levelTarget(cfg, round.level));
    for (const r of res) board.push(r);
    saveBoard();
    lastResult = res;
    for (const r of res) say(resultLine(r));
  }
  ui.update({ phase: round.phase, timeLeftS: timeLeftS(round, Date.now()), finishM: round.finishM, lanes: round.lanes, santa: round.santa, extras: round.extras,
    santaPending: round.santaPending, results: lastResult ? lastResult.map(resultLine) : [],
    waitGreen: round.waitGreen, santaWaitS: round.phase === 'running' && (round.santaPending || !round.santaJoinLate) ? round.santaDelayS - (Date.now() - round.startedAt) / 1000 : 0,
    won: round.phase === 'finished' ? round.lanes.filter(l => l.active).map(l => laneWon(round, l, cfg)) : [] });
  if (clients.size && (round.phase !== 'idle' || Math.random() < 0.2)) broadcast();
}, 200);

// ---------- Priprema LFS-a s weba (tools/pripremi-utrku.mjs) ----------
// Single Player, staza, ciljna linija, AI Mraz/Grinch/Nikola, dijete na startnoj listi, KRENI. Pokreće je START
// (kad LFS nije u utrci ili nema auta za dijete) ili gumb "Pripremi LFS" na operaterskoj stranici.
let prep = { running: false, ok: null, lines: [] }, prepPromise = null;
function prepareLfs() {
  if (prepPromise) return prepPromise;
  prep = { running: true, ok: null, lines: ['Pripremam LFS...'] }; broadcast();
  const a = [path.join(here, 'tools', 'pripremi-utrku.mjs')];
  if (args.includes('--bez-djeteta')) a.push('--bez-djeteta');
  prepPromise = new Promise((resolve) => {
    const ch = spawn(process.execPath, a, { cwd: here });
    const onData = (d) => {
      for (const l of String(d).split(/\r?\n/).map(s => s.trim()).filter(Boolean)) { prep.lines.push(l); console.log('[priprema] ' + l); }
      if (prep.lines.length > 60) prep.lines.splice(0, prep.lines.length - 60);
      broadcast();
    };
    ch.stdout.on('data', onData); ch.stderr.on('data', onData);
    ch.on('close', (code) => {
      prep.running = false; prep.ok = code === 0; prepPromise = null;
      try { refreshPlayers(); inSim.send(new IS_TINY({ ReqI: 3, SubT: TinyType.TINY_SST })); } catch {}
      setTimeout(() => { broadcast(); resolve(prep.ok); }, 1800);   // pričekaj svjež popis igrača (NPL)
    });
  });
  return prepPromise;
}
const humanFree = (taken) => [...players.values()].find(p => !p.ai && !taken.has(p.plid));

// ---------- HTTP ----------
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
function readBody(req) {
  return new Promise((resolve) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { try { resolve(JSON.parse(b || '{}')); } catch { resolve({}); } }); });
}
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`data: ${JSON.stringify(snapshot())}\n\n`);
    clients.add(res); req.on('close', () => clients.delete(res)); return;
  }
  if (url.pathname === '/api/state') return json(res, 200, snapshot());
  if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
    const b = await readBody(req);
    switch (url.pathname) {
      case '/api/lane': {
        const ok = configureLane(round, Number(b.i), { name: b.name, plid: b.plid });
        // nadimak upisan na traku ovog laptopa: odmah joj daj auto ovog računala (igrač 1 na laptopu 1, igrač 2 na laptopu 2)
        const me = lfsConnected ? localHuman() : null;
        if (ok && me && Number(b.i) === localLaneIdx && b.name && b.plid === undefined) {
          round.lanes.forEach((l, i) => { if (i !== localLaneIdx && l.plid === me.plid) configureLane(round, i, { plid: null }); });
          configureLane(round, localLaneIdx, { plid: me.plid });
        }
        broadcast(); return json(res, ok ? 200 : 409, { ok });
      }
      case '/api/level': {
        const lv = String(b.level);
        if (!cfg.levels[lv] || round.phase === 'running' || round.phase === 'countdown') return json(res, 409, { ok: false });
        round.level = Number(lv); broadcast(); return json(res, 200, { ok: true });
      }
      case '/api/prepare': {
        if (!lfsConnected) return json(res, 409, { ok: false, error: 'LFS nije spojen (pokreni LFS s /insim=29999).' });
        if (round.phase === 'running' || round.phase === 'countdown') return json(res, 409, { ok: false, error: 'Vožnja je u tijeku.' });
        const okp = await prepareLfs();
        return json(res, okp ? 200 : 409, okp ? { ok: true } : { ok: false, error: 'Priprema LFS-a nije uspjela: ' + (prep.lines.at(-1) || '') });
      }
      case '/api/start': {
        if (round.phase === 'running' || round.phase === 'countdown') return json(res, 409, { ok: false, error: 'Vožnja je već u tijeku.' });
        // sve s weba: ako LFS nije u utrci ili nema auta za dijete, prvo složi utrku
        const named = round.lanes.filter(l => l.name);
        const needKidCar = named.some(l => l.plid == null) && !humanFree(new Set(named.map(l => l.plid)));
        if (lfsConnected && (raceInProg === 0 || needKidCar)) {
          const okp = await prepareLfs();
          if (!okp) { broadcast(); return json(res, 409, { ok: false, error: 'Priprema LFS-a nije uspjela: ' + (prep.lines.at(-1) || '') }); }
        }
        // auto kojeg više nema (nova utrka = novi PLID) se odbaci; traka s nadimkom bez auta dobije slobodni ljudski auto
        if (lfsConnected) round.lanes.forEach(l => { if (l.plid != null && !players.has(l.plid)) l.plid = null; });
        // auto ovog računala uvijek vozi "svoja" traka (lokalno-traka.txt); s drugih traka se makne
        const me = lfsConnected ? localHuman() : null;
        if (me && round.lanes[localLaneIdx]?.name) {
          round.lanes.forEach((l, i) => { if (i !== localLaneIdx && l.plid === me.plid) configureLane(round, i, { plid: null }); });
          configureLane(round, localLaneIdx, { plid: me.plid });
        }
        const used = new Set(round.lanes.map(l => l.plid).filter(p => p != null));
        round.lanes.forEach((l, i) => { if (l.name && l.plid == null) { const h = humanFree(used); if (h) { configureLane(round, i, { plid: h.plid }); used.add(h.plid); } } });
        if (lfsConnected && raceInProg === 0) return json(res, 409, { ok: false, error: 'U LFS-u utrka nije pokrenuta. Klikni "Pripremi LFS" pa ponovno START.' });
        const missing = round.lanes.filter(l => l.plid != null && l.name && lfsConnected && !players.has(l.plid));
        if (missing.length) return json(res, 409, { ok: false, error: `Auto za "${missing.map(l => l.name).join('", "')}" više nije na stazi. Ponovno odaberi auto.` });
        const canRestart = lfsConnected && cfg.race?.restart_on_start !== false;
        const late = canRestart && cfg.race?.santa_start === 'pits';
        round.santaHold = canRestart && !late && (cfg.race?.santa_start ?? 'grid') === 'grid'; round.santaGrid = null;
        round.santaJoinLate = late;
        round.santa.plid = late ? null : lfsConnected ? pickSanta(round, players.values()) : null;
        const taken = new Set([...round.lanes.filter(l => l.name).map(l => l.plid), round.santa.plid]);
        round.extras = [...players.values()].filter(p => p.ai && extraRe.test(p.name) && !taken.has(p.plid)).slice(0, 2)
          .map(p => ({ ...newLane(), name: p.name, plid: p.plid }));
        const r = startRound(round, Date.now());
        if (r.ok) {
          applyHandicaps(true); lastResult = null;
          if (lfsConnected && cfg.race?.restart_on_start !== false) {
            // restart utrke u LFS-u; naš sat kreće tek kad se auti pokrenu na zeleno (najkasnije za 25 s)
            round.waitGreen = true; round.restartAt = Date.now(); round.rstSeenAt = 0; round.countdownEndsAt = Date.now() + 25000;
            if (late) { round.santaPending = true; santaJoinAt = 0; santaJoinSent = 0; try { inSim.sendMessage(`/spec ${santaAiName}`); } catch {} }
            setTimeout(() => { try { inSim.sendMessage('/restart'); } catch {} }, late ? 400 : 0);
            setTimeout(() => { applyHandicaps(true); applyStartView(); }, 2500);
          } else { if (lfsConnected) applyStartView(); say('Pripremi se!'); }
        }
        broadcast(); return json(res, r.ok ? 200 : 409, r);
      }
      case '/api/stop': { abortRound(round); applyHandicaps(false); broadcast(); return json(res, 200, { ok: true }); }
      case '/api/new': { if (round.phase === 'finished') { abortRound(round); round.lanes.forEach(l => { l.name = ''; l.plid = null; l.distance = 0; }); lastResult = null; broadcast(); } return json(res, 200, { ok: true }); }
      case '/api/board/clear': { if (b.confirm === 'DA') { board = []; saveBoard(); broadcast(); return json(res, 200, { ok: true }); } return json(res, 400, { ok: false }); }
      case '/api/board/remove': { board = board.filter(r => r.at !== b.at); saveBoard(); broadcast(); return json(res, 200, { ok: true }); }
    }
    return json(res, 404, { ok: false });
  }
  // statičke datoteke
  let f = url.pathname === '/' ? '/display.html' : url.pathname;
  const p = path.normalize(path.join(here, 'public', f));
  if (!p.startsWith(path.join(here, 'public'))) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Nema'); }
    res.writeHead(200, { 'Content-Type': mime[path.extname(p)] || 'application/octet-stream' }); res.end(data);
  });
});
server.listen(cfg.http.port, '0.0.0.0', () => {
  console.log(`TV prikaz:   http://localhost:${cfg.http.port}/display.html`);
  console.log(`Operater:    http://localhost:${cfg.http.port}/operator.html`);
  console.log(`LFS InSim:   ${cfg.lfs.host}:${cfg.lfs.port}`);
});
connectLfs();
