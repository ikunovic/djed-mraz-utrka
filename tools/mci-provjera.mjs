// Provjera s pravim LFS-om: jedinica brzine (MCI Speed) i točnost metara.
// Uspoređuje brzinu iz paketa (kmhFromMci) s brzinom izračunatom iz pomaka položaja,
// i zbraja metre po krugu (usporedi s duljinom staze, npr. Blackwood GP = 3,3 km).
//   node tools/mci-provjera.mjs [--host 127.0.0.1] [--port 29999] [--admin LOZINKA] [--sec 120]
import { InSim } from 'node-insim';
import { PacketType, InSimFlags } from 'node-insim/packets';
import { mciToMeters } from '../lib/round.mjs';
import { kmhFromMci } from '../lib/limiter.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const sec = Number(opt('--sec', 120));
const cars = new Map(); // plid -> {last, t, laps:[], lapDist, lap, samples:[]}
const inSim = new InSim();
inSim.connect({ Host: opt('--host', '127.0.0.1'), Port: Number(opt('--port', 29999)), IName: 'mci-provjera',
  Admin: opt('--admin', process.env.LFS_ADMIN || ''), Flags: InSimFlags.ISF_MCI, Interval: 100, ReqI: 1 });
inSim.on('connect', () => console.log(`spojeno, mjerim ${sec} s...`));
inSim.on(PacketType.ISP_MCI, (p) => {
  const now = Date.now();
  for (const c of p.Info) {
    const pos = mciToMeters(c);
    let s = cars.get(c.PLID);
    if (!s) { s = { last: pos, t: now, lap: c.Lap, lapDist: 0, laps: [], ratio: [] }; cars.set(c.PLID, s); continue; }
    const dt = (now - s.t) / 1000;
    const d = Math.hypot(pos.x - s.last.x, pos.y - s.last.y);
    if (d < 40) s.lapDist += d;
    const kmhPkt = kmhFromMci(c.Speed);
    if (dt > 0.05 && kmhPkt > 30 && d < 40) s.ratio.push((d / dt * 3.6) / kmhPkt);
    if (c.Lap !== s.lap) { s.laps.push(Math.round(s.lapDist)); s.lapDist = 0; s.lap = c.Lap; console.log(`PLID ${c.PLID}: krug gotov, ${s.laps.at(-1)} m (brzina sada ${kmhPkt.toFixed(0)} km/h)`); }
    s.last = pos; s.t = now;
  }
});
setTimeout(() => {
  for (const [plid, s] of cars) {
    const r = s.ratio.slice().sort((a, b) => a - b); const med = r[Math.floor(r.length / 2)];
    console.log(`PLID ${plid}: omjer (brzina iz položaja / brzina iz paketa) medijan ${med?.toFixed(3)} (n=${r.length}); krugovi: ${s.laps.slice(1).join(', ') || '-'} m (prvi krug je djelomičan)`);
  }
  process.exit(0);
}, sec * 1000);
