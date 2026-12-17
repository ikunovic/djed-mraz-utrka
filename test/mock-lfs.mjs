// Lažni LFS (InSim TCP): simulira dva auta koja voze krug, odgovara na ISI/TINY_NPL i prima IS_PLH.
// Služi za razvoj i probu bez LFS-a: node test/mock-lfs.mjs [port]
import net from 'node:net';

const PORT = Number(process.argv[2] || 29999);
const HOLD = process.argv.includes('--hold'); // ne vozi dok se ne uključi

function str(buf, off, len, s) { buf.write(s, off, len, 'latin1'); }
function pktNPL(plid, ucid, name, reqI = 0) {
  const b = Buffer.alloc(76); b[0] = 19; b[1] = 21; b[2] = reqI; b[3] = plid; b[4] = ucid; b[5] = 0; b.writeUInt16LE(0, 6);
  str(b, 8, 24, name); str(b, 32, 8, 'TEST'); str(b, 40, 4, 'XRT'); str(b, 44, 16, 'skin'); return b;
}
function pktVER() {
  const b = Buffer.alloc(20); b[0] = 5; b[1] = 2; b[2] = 1; str(b, 4, 8, '0.7F'); str(b, 12, 6, 'S3'); b[18] = 10; return b;
}
function pktMCI(cars) {
  const b = Buffer.alloc(4 + 28 * cars.length); b[0] = b.length / 4; b[1] = 38; b[2] = 0; b[3] = cars.length;
  cars.forEach((c, i) => {
    const o = 4 + 28 * i;
    b.writeUInt16LE(0, o); b.writeUInt16LE(1, o + 2); b[o + 4] = c.plid; b[o + 5] = i + 1; b[o + 6] = 0;
    b.writeInt32LE(Math.round(c.x * 65536), o + 8); b.writeInt32LE(Math.round(c.y * 65536), o + 12); b.writeInt32LE(Math.round(c.z * 65536), o + 16);
    b.writeUInt16LE(Math.min(65535, Math.round(c.speed * 327.68)), o + 20);
    b.writeUInt16LE(0, o + 22); b.writeUInt16LE(0, o + 24); b.writeInt16LE(0, o + 26);
  });
  return b;
}

function pktMSO(ucid, text, prefix = '!') {
  const b = Buffer.alloc(8 + 128); b[0] = b.length / 4; b[1] = 11; b[2] = 0; b[3] = 0; b[4] = ucid; b[5] = 0; b[6] = 2; b[7] = 0;
  b.write(text, 8, 128, 'latin1'); return b;
}
const CMDS = []; // --cmd "!lvl 1@4" = pošalji poruku od UCID 0 nakon 4 s
process.argv.forEach((a, i, arr) => { if (a === '--cmd') { const [t, s] = arr[i + 1].split('@'); CMDS.push({ t, at: Number(s || 0) }); } });
const FREE_KMH = Number(process.env.FREE_KMH || 150);

const PLAYERS = [
  { plid: 1, ucid: 1, name: '^1Ana', phase: 0, power: 1.0 },
  { plid: 2, ucid: 2, name: '^4Ivo', phase: 1.5, power: 0.8 },
];
const R = 300; // m, polumjer kruga
const caps = new Map(); // plid -> restriction %

const server = net.createServer((sock) => {
  console.log('mock: klijent spojen');
  let buf = Buffer.alloc(0);
  const people = [];
  let t = 0;
  sock.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    while (buf.length >= 4 && buf.length >= buf[0] * 4) {
      const size = buf[0] * 4; const p = buf.subarray(0, size); buf = buf.subarray(size);
      const type = p[1];
      if (type === 1) { sock.write(pktVER()); for (const pl of PLAYERS) sock.write(pktNPL(pl.plid, pl.ucid, pl.name)); }
      else if (type === 3 && p[3] === 8) { for (const pl of PLAYERS) sock.write(pktNPL(pl.plid, pl.ucid, pl.name, p[2])); } // TINY_NPL=8
      else if (type === 14) { console.log('mock: MTC', p.subarray(8).toString('latin1').replace(/\0.*$/, '')); }
      else if (type === 66) { // IS_PLH
        const n = p[3];
        for (let i = 0; i < n; i++) { const o = 4 + i * 4; caps.set(p[o], p[o + 3]); }
        console.log('mock: PLH', [...caps.entries()].map(([k, v]) => `PLID ${k}: intake ${v}%`).join(', '));
      }
    }
  });
  const timer = setInterval(() => {
    t += 0.1;
    const cars = PLAYERS.map((pl) => {
      const restr = caps.get(pl.plid) || 0;                                   // %
      const target = FREE_KMH * pl.power * (1 - restr / 70) * (0.92 + 0.08 * Math.sin(t / 2 + pl.phase)); // km/h, grubi model motora
      pl.kmh = (pl.kmh ?? 0) + (target - (pl.kmh ?? 0)) * 0.06;
      const speed = pl.kmh / 3.6;                                              // m/s
      pl.theta = (pl.theta ?? pl.phase) + speed * 0.1 / R;
      return { plid: pl.plid, x: R * Math.cos(pl.theta), y: R * Math.sin(pl.theta), z: 0, speed, kmh: pl.kmh };
    });
    for (const c of CMDS) if (!c.done && t >= c.at) { c.done = true; sock.write(pktMSO(0, c.t)); console.log('mock: poslano', c.t); }
    if (Math.round(t * 10) % 20 === 0) console.log('mock: brzine km/h', cars.map(c => c.kmh.toFixed(0)).join(' / '), ' ogr.', PLAYERS.map(p => caps.get(p.plid) ?? 0).join(' / '), '%');
    sock.write(pktMCI(cars));
  }, 100);
  sock.on('close', () => { clearInterval(timer); console.log('mock: klijent otišao'); });
  sock.on('error', () => {});
});
server.listen(PORT, '127.0.0.1', () => console.log(`mock LFS InSim na 127.0.0.1:${PORT}`));
