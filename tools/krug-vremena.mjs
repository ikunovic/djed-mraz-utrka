// Provjera učinka ograničenja (IS_PLH): vrijeme kruga i najveća brzina u krugu po igraču.
//   node tools/krug-vremena.mjs [--admin LOZINKA] [--sec 300]
import { InSim } from 'node-insim';
import { PacketType, InSimFlags } from 'node-insim/packets';
import { kmhFromMci } from '../lib/limiter.mjs';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const vmax = new Map(), names = new Map();
const inSim = new InSim();
inSim.connect({ Host: opt('--host', '127.0.0.1'), Port: Number(opt('--port', 29999)), IName: 'krug-vremena',
  Admin: opt('--admin', process.env.LFS_ADMIN || ''), Flags: InSimFlags.ISF_MCI, Interval: 100, ReqI: 1 });
const t0 = Date.now(), ts = () => ((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s';
inSim.on(PacketType.ISP_MCI, (p) => { for (const c of p.Info) vmax.set(c.PLID, Math.max(vmax.get(c.PLID) || 0, kmhFromMci(c.Speed))); });
inSim.on(PacketType.ISP_NPL, (p) => names.set(p.PLID, p.PName));
inSim.on(PacketType.ISP_LAP, (p) => {
  console.log(`${ts()}  PLID ${p.PLID} ${names.get(p.PLID) || ''}: krug ${(p.LTime / 1000).toFixed(2)} s, max ${Math.round(vmax.get(p.PLID) || 0)} km/h`);
  vmax.set(p.PLID, 0);
});
inSim.on(PacketType.ISP_MSO, (p) => { if (/Razina|limit/i.test(p.Msg)) console.log(`${ts()}  [${p.Msg.replace(/\^./g, '')}]`); });
setTimeout(() => process.exit(0), Number(opt('--sec', 300)) * 1000);
