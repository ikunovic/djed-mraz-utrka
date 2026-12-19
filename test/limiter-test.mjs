import test from 'node:test';
import assert from 'node:assert/strict';
import { Limiter, kmhFromMci, MAX_RESTRICTION } from '../lib/limiter.mjs';
import fs from 'node:fs';
// regulator se testira na vlastitoj postavci s granicama 60/90/130 (prava limiter-config.json od 19.12. nema granicu brzine)
const cfg = JSON.parse(fs.readFileSync(new URL('./limiter-config-regulator.json', import.meta.url), 'utf8'));
const live = JSON.parse(fs.readFileSync(new URL('../limiter-config.json', import.meta.url), 'utf8'));
test('prava postavka: nema granice brzine, ljudi stalno na 50 %', () => {
  for (const k of ['1', '2', '3']) { assert.equal(live.levels[k].max_kmh, null); assert.equal(live.levels[k].base_restriction_pct, 50); }
  const L = new Limiter(live); L.addPlayer(1, 'Dijete'); L.update(1, 140, 0); assert.equal(L.pending()[0].restriction, 50);
});

// grubi model: brzina teži prema FREE*(1 - r/70)
function simulate(lim, plid, seconds, free = 150) {
  let v = 0, t = 0; const hist = [];
  while (t < seconds) {
    const r = lim.players.get(plid).r;
    v += (free * (1 - r / 70) - v) * 0.06;
    lim.update(plid, v, t * 1000, 0.1); t += 0.1; hist.push(v);
  }
  return { v, hist };
}
test('brzina konvergira prema limitu razine', () => {
  for (const [lvl, max] of [['1', 60], ['2', 90], ['3', 130]]) {
    const lim = new Limiter(cfg); lim.setLevel(lvl); lim.addPlayer(1, 'Ana');
    const { hist } = simulate(lim, 1, 60);
    const last = hist.slice(-100); const avg = last.reduce((a, b) => a + b) / last.length;
    assert.ok(Math.abs(avg - max) < 8, `razina ${lvl}: prosjek ${avg.toFixed(1)} nije blizu ${max}`);
    assert.ok(Math.max(...last) < max + 12);
  }
});
test('razina off ne ograničava (samo baza 0)', () => {
  const lim = new Limiter(cfg); lim.setLevel('off'); lim.addPlayer(1, 'Ana');
  const { v } = simulate(lim, 1, 30); assert.ok(v > 140); assert.equal(Math.round(lim.players.get(1).r), 0);
});
test('ograničenje restrikcije je 50 %', () => {
  const lim = new Limiter(cfg); lim.setLevel('1'); lim.addPlayer(1, 'Ana');
  for (let i = 0; i < 500; i++) lim.update(1, 300, i * 100, 0.1);
  assert.equal(lim.players.get(1).r, MAX_RESTRICTION);
});
test('promjena razine resetira na bazu i traži ponovno slanje', () => {
  const lim = new Limiter(cfg); lim.addPlayer(1, 'Ana'); lim.pending();
  lim.setLevel('3'); assert.equal(lim.players.get(1).r, 0); lim.forceResend();
  assert.equal(lim.pending().length, 1);
});
test('ručni limit ima prednost, nevaljan se odbija', () => {
  const lim = new Limiter(cfg); assert.equal(lim.setLimit('5'), false); assert.equal(lim.setLimit('70'), true); assert.equal(lim.maxKmh(), 70);
  lim.setLevel('1'); assert.equal(lim.maxKmh(), 60);
});
test('izuzeti igrač nije ograničen', () => {
  const lim = new Limiter({ ...cfg, exempt_names: ['Ivan'] }); lim.addPlayer(2, 'ivan');
  lim.update(2, 200, 0); assert.equal(lim.players.get(2).r, 0);
});
test('pending šalje samo promjene', () => {
  const lim = new Limiter(cfg); lim.addPlayer(1, 'A'); assert.equal(lim.pending().length, 1); assert.equal(lim.pending().length, 0);
});
test('MCI brzina u km/h', () => { assert.ok(Math.abs(kmhFromMci(32768) - 360) < 0.01); });
