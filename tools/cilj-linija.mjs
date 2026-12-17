// Iscrtkana ciljna linija na finish_m (1500 m) za Djed Mraz utrku.
//   node tools/cilj-linija.mjs --admin X --snimi     : restart, prati AI "Foto" od zelenog i zapamti točku na 1500 m (lfs-host/cilj-1500.json)
//   node tools/cilj-linija.mjs --admin X --postavi   : postavi crtice krede preko ceste na toj točki (+ čunjeve uz rub) i spremi layout
//   Zadano: kraći komadi krede (AXO_CHALK_LINE2, ~4 m uzduž ceste) svakih 1,6 m = iscrtkana traka preko ceste.
//   AXO_CHALK_LINE (--kreda 4) je ~6 m dug i leži poprijeko pa se spaja u punu crtu (s --dva-reda daje dvostruku liniju).
//   --ime Foto (čiji se put mjeri)  --sirina 10.5 (m)  --pomak -1.8 (m, pomak od puta auta prema sredini ceste)  --razmak 1.6 (m)  --layout djedmraz
import fs from 'node:fs';
import { InSim } from 'node-insim';
import { PacketType, IS_MST, IS_AXM, PMOAction, ObjectInfo, IS_TINY, TinyType, InSimFlags } from 'node-insim/packets';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a[i + 1]; };
const admin = opt('--admin', ''), who = opt('--ime', 'Foto'), width = Number(opt('--sirina', 10.5)), shift = Number(opt('--pomak', -1.8)), step = Number(opt('--razmak', 1.6)), kreda = Number(opt('--kreda', 5)), dva = a.includes('--dva-reda'), layout = opt('--layout', 'djedmraz');
const cfg = JSON.parse(fs.readFileSync(new URL('../config.json', import.meta.url)));
const FM = cfg.race?.finish_m ?? 1500, file = new URL('../lfs-host/cilj-1500.json', import.meta.url);
const strip = (s) => String(s || '').replace(/\^[0-9LGCJEHTBSKV8]/g, '');
const inSim = new InSim();
inSim.connect({ Host: '127.0.0.1', Port: 29999, IName: 'cilj-linija', Admin: admin, Flags: InSimFlags.ISF_MCI, Interval: 100 });
inSim.on('error', (e) => { console.log('greška', e.message); process.exit(1); });

if (a.includes('--snimi')) {
  let plid = null, rst = 0, green = 0, last = null, dist = 0;
  inSim.on('connect', () => { inSim.send(new IS_TINY({ ReqI: 2, SubT: TinyType.TINY_NPL })); setTimeout(() => { rst = Date.now(); inSim.send(new IS_MST({ Msg: '/restart' })); }, 800); });
  inSim.on(PacketType.ISP_NPL, (p) => { if (strip(p.PName).toLowerCase() === who.toLowerCase()) plid = p.PLID; });
  inSim.on(PacketType.ISP_MCI, (p) => {
    const c = p.Info.find(x => x.PLID === plid); if (!c || !rst || Date.now() - rst < 3000) return;
    const pos = { x: c.X / 65536, y: c.Y / 65536, z: c.Z / 65536 };
    if (!green) { if (c.Speed / 327.68 > 1) { green = Date.now(); console.log('zeleno'); } else { last = pos; return; } }
    const d = Math.hypot(pos.x - last.x, pos.y - last.y, pos.z - last.z); if (d <= 40) dist += d; last = pos;
    if (dist >= FM) {
      const out = { finish_m: FM, x: pos.x, y: pos.y, z: pos.z, heading: c.Heading, measured_by: who, s: (Date.now() - green) / 1000 };
      fs.writeFileSync(file, JSON.stringify(out, null, 2)); console.log('točka na', FM, 'm:', out); process.exit(0);
    }
  });
  setTimeout(() => { console.log('isteklo, izmjereno', Math.round(dist), 'm'); process.exit(1); }, 150000);
}

if (a.includes('--postavi')) {
  const P = JSON.parse(fs.readFileSync(file));
  const h = P.heading / 32768 * Math.PI, fx = -Math.sin(h), fy = Math.cos(h);   // smjer vožnje
  const rx = fy, ry = -fx;                                                      // okomito (preko ceste)
  const hb = ((P.heading >> 8) + 128) & 255;                                   // heading objekta = smjer vožnje
  const obj = (dx, idx, head, fwd = 0) => new ObjectInfo({ X: Math.round((P.x + rx * (dx + shift) + fx * fwd) * 16), Y: Math.round((P.y + ry * (dx + shift) + fy * fwd) * 16),
    Zbyte: Math.min(240, Math.round(P.z * 4) + 4), Flags: 0, Index: idx, Heading: head });
  const list = [];
  for (let dx = -width / 2; dx <= width / 2 + 0.01; dx += step) list.push(obj(dx, kreda, hb));   // crtice krede (AXO_CHALK_LINE) preko ceste: s istim headingom kao auto leže poprijeko
  if (dva) for (let dx = -width / 2 + step / 2; dx <= width / 2; dx += step) list.push(obj(dx, kreda, hb, 0.8));   // drugi red pomaknut za pola crtice (šahovski cilj)
  list.push(obj(-width / 2 - 1.5, 20, hb), obj(width / 2 + 1.5, 20, hb));                              // čunjevi uz rub
  inSim.on('connect', () => {
    inSim.send(new IS_AXM({ NumO: 0, PMOAction: PMOAction.PMO_CLEAR_ALL, Info: [] }));   // layout je samo naš: počisti staru liniju
    setTimeout(() => inSim.send(new IS_AXM({ NumO: list.length, PMOAction: PMOAction.PMO_ADD_OBJECTS, Info: list })), 300);
    setTimeout(() => inSim.send(new IS_MST({ Msg: `/axsave ${layout}` })), 800);
    setTimeout(() => { console.log('postavljeno', list.length, 'objekata, layout', layout); process.exit(0); }, 2000);
  });
}
