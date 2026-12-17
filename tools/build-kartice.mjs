// Gradi printane kartice (A4) iz assist.json: node tools/build-kartice.mjs  ->  kartice/*.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICONS } from '../public/icons.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const A = JSON.parse(fs.readFileSync(path.join(root, 'assist.json'), 'utf8'));
const C = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const dur = C.round.duration_s;
const vars = { ...A.controls, duration: dur }; vars.duration_hint = A.duration_hint.replace('{duration}', dur);
const fill = (t) => t.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const esc = (s) => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const CSS = `@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{margin:0;font-family:"Segoe UI",Arial,sans-serif;color:#10213f}
.pg{page-break-after:always;height:190mm;display:flex;flex-direction:column}.pg:last-child{page-break-after:auto}
h1{margin:0 0 3mm;font-size:30pt;color:#b3131b}h1 small{display:block;font-size:13pt;color:#4a5b7d;font-weight:400}
.grid{display:grid;gap:4mm;flex:1}.g2{grid-template-columns:1fr 1fr}.g1{grid-template-columns:1fr}
.s{display:flex;gap:5mm;align-items:center;border:1.2mm solid #dbe4f5;border-radius:5mm;padding:3mm 5mm;background:#f6f9ff}
.s .ic{flex:0 0 22mm;height:22mm;color:#c1121f}.c .ic{flex-basis:14mm;height:14mm}
.s b{display:block;font-size:19pt;color:#10213f}.s span.t{display:block;font-size:14pt;line-height:1.25;color:#2a3a5c}
.n{display:inline-block;width:9mm;height:9mm;border-radius:50%;background:#c1121f;color:#fff;text-align:center;line-height:9mm;font-weight:700;margin-right:3mm;font-size:14pt}
.foot{margin-top:3mm;font-size:10pt;color:#6c7a99}
.strip{display:flex;gap:2mm;margin:3mm 0}.strip div{flex:1;border:1mm solid #c1121f;border-radius:3mm;text-align:center;padding:3mm;font-weight:700;font-size:16pt}
.strip .r{background:#fff1f1}.strip .nn{background:#f1f1f1;border-color:#999}
ul{margin:0;padding-left:6mm}li{margin-bottom:2mm;font-size:13pt}h2{font-size:18pt;margin:4mm 0 2mm}
`;
const page = (title, body) => `<!doctype html><html lang="hr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style></head><body>${body}</body></html>`;
function stepCards(p, compact) {
  return p.steps.map((x, i) => `<div class="s ${compact ? 'c' : ''}"><div class="ic">${ICONS[x.icon] || ''}</div><div><b><span class="n">${i + 1}</span>${esc(x.title)}</b><span class="t">${esc(fill(x.text))}</span></div></div>`).join('');
}
function profileDoc(key) {
  const p = A.profiles[key]; const detailed = key === 'mladi';
  return page(`Kartica: ${p.label}`, `<div class="pg"><h1>Utrka s Djedom Mrazom<small>${esc(p.label)} · ${dur} sekundi · pogled: ${p.start_view === 'cockpit' ? 'iz auta' : 'izvana, iza auta'}</small></h1>
  <div class="grid ${detailed ? 'g2' : 'g1'}">${stepCards(p, !detailed)}</div>
  <div class="foot">roboZebra · Robokacija · ENT Dječji dan 2026.</div></div>`);
}
function educatorDoc() {
  const strip = ['R', 'N', '1', '2', '3', '4', '5'].map(g => `<div class="${g === 'R' ? 'r' : g === 'N' ? 'nn' : ''}">${g}</div>`).join('');
  return page('Edukator: upute za stanicu', `<div class="pg"><h1>Edukator: stanica "Utrka s Djedom Mrazom"<small>Prije događanja i tijekom njega</small></h1>
  <div class="grid g2" style="align-content:start">
  <div><h2>Prije početka (30 min)</h2><ul>
   <li>Postavi LFS na oba laptopa, oba na isti host (InSim 29999). Pokreni aplikaciju (<b>pokreni.bat</b>) i ograničenje (<b>pokreni-ogranicenje.bat</b>).</li>
   <li>Postavi <b>produžetke za pedale</b> (isprintane) i pomakni sjedalo; za mlađe naslon bliže i jastuk.</li>
   <li>Mlađi: automatski mjenjač i pogled izvana. Stariji: ručni mjenjač i pogled iz auta.</li>
   <li>Provjeri tipke: GAS, KOČNICA, RIKVERC, RESET (velika tipka). Sve oznake neka budu zalijepljene i vidljive.</li>
   <li>Isprintane kartice (mlađi / stariji) stoje uz zaslon.</li>
   <li>Probna vožnja: jedan krug, ograničenje (!lvl 1/2/3) i rikverc.</li></ul></div>
  <div><h2>Mjenjač (ručni, za starije)</h2><div class="strip">${strip}</div>
   <ul><li>Viši stupanj: ${esc(A.controls.gear_up)}.</li><li>Niži stupanj: ${esc(A.controls.gear_down)}.</li><li>Rikverc: stani, ${esc(A.controls.reverse)}, pa gas.</li><li>Ne mijenjaj stupanj kod punog gasa; lagano otpusti.</li></ul>
   <h2>Reset i problemi</h2><ul><li>Zapeo: ${esc(A.controls.reset)} (ili Shift+R u LFS-u, provjeri u Options &gt; Controls).</li><li>Auto se ne ograničava: u chatu <b>!status</b>.</li><li>Promjena težine: <b>!lvl 1</b> (mlađi), <b>2</b>, <b>3</b> (stariji).</li></ul></div></div>
  <div class="foot">Ne zaboravi: nadzor uz stanicu cijelo vrijeme, mijenjaj dijete na kraju runde ("Sljedeće dijete" u operateru).</div></div>`);
}
fs.mkdirSync(path.join(root, 'kartice'), { recursive: true });
for (const k of Object.keys(A.profiles)) fs.writeFileSync(path.join(root, 'kartice', `kartica-${k}.html`), profileDoc(k));
fs.writeFileSync(path.join(root, 'kartice', 'edukator.html'), educatorDoc());
console.log('kartice/ gotovo:', fs.readdirSync(path.join(root, 'kartice')).join(', '));
