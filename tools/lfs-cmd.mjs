// Pomoćni alat: spoji se na LFS InSim, ispiši verziju i stanje, pošalji naredbe (npr. "/ai", "/car XFG").
//   node tools/lfs-cmd.mjs [--host 127.0.0.1] [--port 29999] [--wait 3] "/naredba 1" "/naredba 2" ...
import { InSim } from 'node-insim';
import { PacketType, IS_TINY, IS_MST, TinyType, InSimFlags } from 'node-insim/packets';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const host = opt('--host', '127.0.0.1'), port = Number(opt('--port', 29999)), wait = Number(opt('--wait', 3));
const admin = opt('--admin', '');
const cmds = args;
const strip = (s) => String(s || '').replace(/\^[0-9LGCJEHTBSKV8]/g, '');

const inSim = new InSim();
inSim.connect({ Host: host, Port: port, IName: 'lfs-cmd', Admin: admin, ReqI: 1 });
inSim.on('connect', async () => {
  inSim.send(new IS_TINY({ ReqI: 2, SubT: TinyType.TINY_SST }));
  inSim.send(new IS_TINY({ ReqI: 3, SubT: TinyType.TINY_NCN }));
  inSim.send(new IS_TINY({ ReqI: 4, SubT: TinyType.TINY_NPL }));
  for (const c of cmds) { console.log('>', c); inSim.send(new IS_MST({ Msg: c })); await new Promise(r => setTimeout(r, 400)); }
  setTimeout(() => { inSim.disconnect(); process.exit(0); }, wait * 1000);
});
inSim.on(PacketType.ISP_VER, (p) => console.log('VER', p.Product, p.Version, 'InSim', p.InSimVer));
inSim.on(PacketType.ISP_STA, (p) => console.log('STA track', p.Track, 'conns', p.NumConns, 'players', p.NumP, 'flags', p.Flags.toString(16), 'raceInProg', p.RaceInProg));
inSim.on(PacketType.ISP_NCN, (p) => console.log('NCN', p.UCID, strip(p.UName), strip(p.PName), 'admin', p.Admin));
inSim.on(PacketType.ISP_NPL, (p) => console.log('NPL', p.PLID, strip(p.PName), p.CName, 'ai', !!(p.PType & 2)));
inSim.on(PacketType.ISP_MSO, (p) => console.log('MSO', strip(p.Msg)));
inSim.on('disconnect', () => console.log('veza prekinuta (kriva admin lozinka?)'));
inSim.on('error', (e) => { console.log('greška:', e.message); process.exit(1); });
