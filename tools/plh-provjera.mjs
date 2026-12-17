// Pita LFS koji handicap (masa, ograničenje motora) trenutno stvarno vrijedi za svakog igrača (TINY_PLH).
//   node tools/plh-provjera.mjs [--admin LOZINKA]
import { InSim } from 'node-insim';
import { PacketType, IS_TINY, TinyType } from 'node-insim/packets';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const inSim = new InSim();
inSim.connect({ Host: opt('--host', '127.0.0.1'), Port: Number(opt('--port', 29999)), IName: 'plh-provjera',
  Admin: opt('--admin', process.env.LFS_ADMIN || ''), ReqI: 1 });
inSim.on('connect', () => inSim.send(new IS_TINY({ ReqI: 7, SubT: TinyType.TINY_PLH })));
inSim.on(PacketType.ISP_PLH, (p) => { for (const h of p.HCaps) console.log(`PLID ${h.PLID}: masa +${h.H_Mass} kg, ograničenje motora ${h.H_TRes} %`); if (!p.NumP) console.log('nema handicapa'); process.exit(0); });
setTimeout(() => { console.log('LFS nije odgovorio na TINY_PLH'); process.exit(1); }, 3000);
