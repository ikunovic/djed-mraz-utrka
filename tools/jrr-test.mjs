// Proba: Djed (AI "Mraz") stoji na svom startnom mjestu N sekundi tako da ga IS_JRR stalno vraća na tu točku.
//   node tools/jrr-test.mjs --admin X --hold 12
import { InSim } from 'node-insim';
import { PacketType, IS_MST, IS_JRR, JRRAction, ObjectInfo, IS_TINY, TinyType, InSimFlags } from 'node-insim/packets';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a[i + 1]; };
const hold = Number(opt('--hold', 12)), admin = opt('--admin', ''), every = Number(opt('--every', 250));
const strip = (s) => String(s || '').replace(/\^[0-9LGCJEHTBSKV8]/g, '');
const inSim = new InSim(); let santa = null, grid = null, green = 0, rst = 0; const sp = {};
inSim.connect({ Host: '127.0.0.1', Port: 29999, IName: 'jrr-test', Admin: admin, Flags: InSimFlags.ISF_MCI, Interval: 100 });
inSim.on('connect', () => { inSim.send(new IS_TINY({ ReqI: 2, SubT: TinyType.TINY_NPL })); setTimeout(() => { rst = Date.now(); inSim.send(new IS_MST({ Msg: '/restart' })); }, 800); });
inSim.on(PacketType.ISP_NPL, (p) => { if (/mraz/i.test(strip(p.PName))) { santa = p.PLID; console.log('Djed PLID', santa); } });
const place = () => inSim.send(new IS_JRR({ PLID: santa, JRRAction: JRRAction.JRR_RESET_NO_REPAIR, StartPos: new ObjectInfo({ ...grid, Flags: 0x80, Index: 0 }) }));
inSim.on(PacketType.ISP_MCI, (p) => {
  const now = Date.now();
  for (const c of p.Info) {
    sp[c.PLID] = Math.round(c.Speed / 327.68 * 3.6);
    if (c.PLID === santa && rst && now - rst > 4000 && !green && !grid)
      grid = { X: Math.round(c.X / 4096), Y: Math.round(c.Y / 4096), Zbyte: Math.min(240, Math.round(c.Z / 16384) + 1), Heading: ((c.Heading >> 8) + 128) & 255 };
  }
  if (grid && !green && Object.entries(sp).some(([k, v]) => Number(k) !== santa && v > 3)) { green = now; console.log('ZELENO, Djed stoji', hold, 's na', JSON.stringify(grid)); }
});
setInterval(() => { if (green && Date.now() - green < hold * 1000) place(); }, every);
setInterval(() => console.log(((Date.now() - (green || rst)) / 1000).toFixed(0).padStart(3), green ? 'g' : '-', 'Djed', sp[santa], JSON.stringify(sp)), 2000);
setTimeout(() => process.exit(0), (hold + 45) * 1000);
