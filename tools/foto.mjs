// Snimke vozila za prijavu moda: ugrađene kamere (TV uz stazu, helikopter, iza auta, kokpit) i niz snimki (IS_SSH).
//   node tools/foto.mjs [--admin LOZINKA] [--plid N] [--tv 20]
// Snimke idu u LFS mapu data/shots (foto_*.jpg); najbolje se biraju ručno.
import { InSim } from 'node-insim';
import { PacketType, IS_SSH, IS_SCC, InSimFlags } from 'node-insim/packets';
import fs from 'node:fs';

const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const admin = arg('--admin') ?? (fs.existsSync('lokalno-admin.txt') ? fs.readFileSync('lokalno-admin.txt', 'utf8').split(/\r?\n/)[0].trim() : '');
const wantPlid = arg('--plid') ? Number(arg('--plid')) : null;
const tvShots = Number(arg('--tv') ?? 20);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const inSim = new InSim();
let car = null;
inSim.on(PacketType.ISP_MCI, (p) => { for (const c of p.Info) if (wantPlid == null || c.PLID === wantPlid) { car = c; break; } });
const shot = async (name) => { inSim.send(new IS_SSH({ ReqI: 1, Name: name })); await sleep(700); };
const view = async (cam) => { inSim.send(new IS_SCC({ ViewPLID: car.PLID, InGameCam: cam })); await sleep(1500); };   // 0 iza, 1 heli, 2 TV, 3 kokpit

inSim.on('connect', async () => {
  for (let i = 0; i < 30 && !car; i++) await sleep(200);
  if (!car) { console.log('nema auta na stazi'); process.exit(1); }
  await view(3); await shot('foto_interior');
  await view(0); await shot('foto_follow');
  await view(1); await shot('foto_heli');
  await view(2);
  for (let i = 0; i < tvShots; i++) { await shot(`foto_tv_${String(i).padStart(2, '0')}`); await sleep(800); }
  await view(0);
  console.log('gotovo');
  process.exit(0);
});
inSim.on('error', (e) => { console.log('greška', e.message); process.exit(1); });
inSim.connect({ Host: '127.0.0.1', Port: 29999, IName: 'foto', Admin: admin, Flags: InSimFlags.ISF_MCI, Interval: 200, ReqI: 1 });
