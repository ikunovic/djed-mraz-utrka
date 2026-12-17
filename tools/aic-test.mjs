// Proba: zadrži AI auto (PLID) na startu N sekundi preko IS_AIC (kočnica + ručna), zatim pusti.
//   node tools/aic-test.mjs --admin X --plid 3 --hold 15
import { InSim } from 'node-insim';
import { PacketType, IS_MST, IS_AIC, AIInputVal, AICInput, InSimFlags } from 'node-insim/packets';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a[i + 1]; };
const plid = Number(opt('--plid', 3)), hold = Number(opt('--hold', 15)), admin = opt('--admin', '');
const inSim = new InSim(); const t0 = Date.now(); let green = 0, held = false; const sp = {};
inSim.connect({ Host: '127.0.0.1', Port: 29999, IName: 'aic-test', Admin: admin, Flags: InSimFlags.ISF_MCI, Interval: 200 });
inSim.on('connect', () => { if (!a.includes('--norestart')) inSim.send(new IS_MST({ Msg: '/restart' })); });
const ctl = (inputs) => inSim.send(new IS_AIC({ PLID: plid, Inputs: inputs.map(i => new AIInputVal(i)) }));
inSim.on(PacketType.ISP_MCI, (p) => {
  for (const c of p.Info) sp[c.PLID] = Math.round(c.Speed / 327.68 * 3.6);
  const now = Date.now();
  if (now - t0 > 3000 && !green && Object.entries(sp).some(([k, v]) => Number(k) !== plid && v > 3)) {
    green = now; held = hold > 0; if (!held) return; console.log('ZELENO, držim Djeda', hold, 's');
    ctl([{ Input: AICInput.CS_BRAKE, Value: 65535, Time: hold * 100 }, { Input: AICInput.CS_HANDBRAKE, Value: 65535, Time: hold * 100 }]);
  }
  if (held && now - green > hold * 1000) { held = false; console.log('PUŠTAM');  }
});
setInterval(() => console.log(((Date.now() - (green || t0)) / 1000).toFixed(0).padStart(3), green ? 'g' : '-', JSON.stringify(sp)), 2000);
setTimeout(() => process.exit(0), (hold + 30) * 1000);
