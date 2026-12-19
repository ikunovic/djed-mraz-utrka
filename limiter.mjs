// Samostalno serversko ograničenje vožnje za Live for Speed (InSim). Pokreni uz LFS domaćina (host).
//   node limiter.mjs [--config limiter-config.json] [--host 127.0.0.1] [--port 29999]
// Naredbe u LFS chatu (samo domaćin/admin): !lvl 1|2|3|off   !limit 70   !status   !help
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './lib/insim-compat.mjs';
import { InSim } from 'node-insim';
import { PacketType, IS_PLH, IS_TINY, TinyType, PlayerHCap, PlayerHCapFlags, InSimFlags, StateFlags } from 'node-insim/packets';
import { Limiter, kmhFromMci } from './lib/limiter.mjs';
import { stripColors } from './lib/round.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const cfgPath = arg('--config') || path.join(here, 'limiter-config.json');
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
if (arg('--host')) cfg.lfs.host = arg('--host');
if (arg('--port')) cfg.lfs.port = Number(arg('--port'));
const readLocalAdmin = () => { try { return fs.readFileSync(path.join(here, 'lokalno-admin.txt'), 'utf8').trim(); } catch { return ''; } };   // lokalno, nije u gitu
cfg.lfs.admin_password = arg('--admin') ?? process.env.LFS_ADMIN ?? (cfg.lfs.admin_password || readLocalAdmin());
if (arg('--level')) cfg.default_level = arg('--level');
const includeAi = args.includes('--include-ai');            // test: ograniči i AI vozače
const debug = args.includes('--debug');                     // ispisuje svaki poslani IS_PLH

const lim = new Limiter(cfg);
const inSim = new InSim();
const prefix = cfg.commands.prefix || '!';
let connected = false, lastMci = 0;
const fmt = (t, o = {}) => t.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
const log = (...a) => console.log(new Date().toLocaleTimeString('hr'), ...a);

function connect() {
  inSim.connect({
    Host: cfg.lfs.host, Port: cfg.lfs.port, IName: 'Ogranicenje voznje',
    Flags: InSimFlags.ISF_MCI, Interval: 100, Prefix: prefix, Admin: cfg.lfs.admin_password || '', ReqI: 1,
  });
}
function applyPending() {
  const list = lim.pending(); if (!list.length) return;
  const caps = list.map(x => new PlayerHCap({
    PLID: x.plid,
    Flags: PlayerHCapFlags.MASS | PlayerHCapFlags.INTAKE_RESTRICTION | PlayerHCapFlags.SILENT,
    H_Mass: x.mass, H_TRes: x.restriction,
  }));
  if (debug) log('PLH ->', list.map(x => `${x.plid}:${x.restriction}%`).join(' '));
  try { inSim.send(new IS_PLH({ ReqI: 0, NumP: caps.length, HCaps: caps })); } catch (e) { log('PLH greška:', e.message); }
}
// IS_MTC (poruka jednom vozaču) radi samo na multiplayer hostu; u Single Playeru ide lokalna poruka.
let multiplayer = false;
const bots = new Set();
const say = (m) => { try { inSim.sendLocalMessage(m); } catch {} };
const sayAll = (m) => { try { inSim.sendMessage(m); } catch {} };

inSim.on('connect', () => {
  connected = true; log(`spojeno na LFS ${cfg.lfs.host}:${cfg.lfs.port}, razina ${lim.level}`);
  inSim.send(new IS_TINY({ ReqI: 2, SubT: TinyType.TINY_NPL }));
  inSim.send(new IS_TINY({ ReqI: 3, SubT: TinyType.TINY_SST }));
});
inSim.on(PacketType.ISP_STA, (p) => { multiplayer = !!(p.Flags & StateFlags.ISS_MULTI); });
inSim.on('disconnect', () => { connected = false; lim.players.clear(); log('veza prekinuta, ponovno za 3 s'); setTimeout(connect, 3000); });
inSim.on('error', (e) => log('LFS greška:', e.message));
inSim.on(PacketType.ISP_NPL, (p) => {
  if ((p.PType & 2) && !includeAi) return;      // botove ne ograničavamo (osim --include-ai)
  if ((p.PType & 2) && /mraz|santa/i.test(stripColors(p.PName))) { lim.removePlayer(p.PLID); return; }   // Djeda vozi AI s vlastitim hendikepom (server.mjs, config race.santa_*)
  if (p.PType & 2) bots.add(p.PLID); else bots.delete(p.PLID);
  lim.addPlayer(p.PLID, stripColors(p.PName)); lim.forceResend(); applyPending();
  log('igrač', p.PLID, stripColors(p.PName));
});
inSim.on(PacketType.ISP_PLL, (p) => { lim.removePlayer(p.PLID); });
inSim.on(PacketType.ISP_MCI, (p) => {
  const now = Date.now(), dt = lastMci ? (now - lastMci) / 1000 : 0.1; lastMci = now;
  for (const c of p.Info) {
    const r = lim.update(c.PLID, kmhFromMci(c.Speed), now, dt);
    if (r.warn && !bots.has(c.PLID)) {
      const msg = fmt(cfg.messages.warn, { max: lim.maxKmh() });
      if (multiplayer) { try { inSim.sendMessageToPlayer(c.PLID, msg); } catch {} } else say(msg);
    }
  }
  applyPending();
});
inSim.on(PacketType.ISP_MSO, (p) => {
  if (p.UserType !== 2) return;                 // MSO_PREFIX: poruka koja počinje našim prefiksom
  if (!cfg.commands.admin_ucids.includes(p.UCID)) return;
  const text = p.Msg.slice(p.TextStart).trim();
  const [cmd, ...rest] = text.slice(prefix.length).trim().split(/\s+/);
  switch ((cmd || '').toLowerCase()) {
    case 'lvl': case 'level': {
      if (lim.setLevel(rest[0])) { lim.forceResend(); applyPending(); sayAll(fmt(cfg.messages.level, { label: lim.levelDef().label })); log('razina ->', lim.level); }
      else say('Razine: 1, 2, 3, off'); break;
    }
    case 'limit': if (lim.setLimit(rest[0])) { sayAll(`Ručni limit: ${lim.maxKmh()} km/h`); log('limit ->', lim.maxKmh()); } else say('Primjer: !limit 70'); break;
    case 'status': { const s = lim.status(); say(`${s.label}, limit ${s.max_kmh ?? 'nema'} km/h`); for (const q of s.players) say(`${q.name}: ${q.kmh} km/h, ogr. ${q.restriction}%`); break; }
    case 'help': default: say('!lvl 1|2|3|off  !limit <km/h>  !status');
  }
});
connect();
log('Ogranicenje voznje pokrenuto (Ctrl+C za kraj)');
