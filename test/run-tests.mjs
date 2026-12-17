import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, configureLane, startRound, tick, feedPosition, finalResults, stripColors, mciToMeters, abortRound, pickSanta, failLane, rankCompare } from '../lib/round.mjs';
const cfg = { round: { duration_s: 10, countdown_s: 2 }, levels: { '2': { target_m: 100 } } };

test('ne može start bez nadimka i auta', () => {
  const r = createRound(cfg);
  assert.equal(startRound(r, 0).ok, false);
});
test('odbrojavanje -> vožnja -> kraj i zbroj metara', () => {
  const r = createRound(cfg);
  configureLane(r, 0, { name: 'Ana', plid: 1 });
  assert.equal(startRound(r, 1000).ok, true);
  assert.equal(r.phase, 'countdown');
  feedPosition(r, 1, { x: 0, y: 0, z: 0 });               // u odbrojavanju se ne broji
  tick(r, 3000); assert.equal(r.phase, 'running');
  feedPosition(r, 1, { x: 0, y: 0, z: 0 });
  feedPosition(r, 1, { x: 3, y: 4, z: 0 });               // 5 m
  feedPosition(r, 1, { x: 3, y: 4 + 2, z: 0 });           // 2 m
  feedPosition(r, 1, { x: 3, y: 4 + 500, z: 0 });         // teleport, ignorira se
  assert.equal(Math.round(r.lanes[0].distance), 7);
  assert.equal(tick(r, 3000 + 10000), 'finished');
  const res = finalResults(r, { ...cfg });
  assert.equal(res[0].name, 'Ana'); assert.equal(res[0].beat_santa, false);
});
test('dvije trake neovisno, neaktivne se ne broje', () => {
  const r = createRound(cfg);
  configureLane(r, 0, { name: 'A', plid: 1 }); configureLane(r, 1, { name: 'B', plid: 2 });
  startRound(r, 0); tick(r, 2000);
  feedPosition(r, 1, { x: 0, y: 0, z: 0 }); feedPosition(r, 1, { x: 10, y: 0, z: 0 });
  feedPosition(r, 2, { x: 0, y: 0, z: 0 }); feedPosition(r, 2, { x: 20, y: 0, z: 0 });
  feedPosition(r, 9, { x: 0, y: 0, z: 0 }); feedPosition(r, 9, { x: 5, y: 0, z: 0 });
  assert.deepEqual(r.lanes.map(l => Math.round(l.distance)), [10, 20]);
});
test('pobjeda nad Djedom kad je cilj dosegnut', () => {
  const r = createRound(cfg);
  configureLane(r, 0, { name: 'A', plid: 1 });
  startRound(r, 0); tick(r, 2000);
  for (let i = 0; i <= 12; i++) feedPosition(r, 1, { x: i * 10, y: 0, z: 0 }); // 120 m
  r.level = 2; tick(r, 20000);
  assert.equal(finalResults(r, cfg)[0].beat_santa, true);
});
test('prekid vraća u idle', () => {
  const r = createRound(cfg);
  configureLane(r, 0, { name: 'A', plid: 1 }); startRound(r, 0); abortRound(r);
  assert.equal(r.phase, 'idle');
});
test('pomoćne funkcije', () => {
  assert.equal(stripColors('^1Ana^7 ^^x'), 'Ana ^x');
  assert.deepEqual(mciToMeters({ X: 65536 * 3, Y: -65536, Z: 0 }), { x: 3, y: -1, z: 0 });
});

test('Djed Mraz kao AI auto: bira slobodnog bota i pobjeda se mjeri prema njegovim metrima', () => {
  const r = createRound({ round: { duration_s: 10, countdown_s: 1 } });
  configureLane(r, 0, { name: 'A', plid: 1 });
  r.santa.plid = pickSanta(r, [{ plid: 1, name: 'AI 1', ai: true }, { plid: 2, name: 'AI 2', ai: true }, { plid: 3, name: 'Ivo', ai: false }]);
  assert.equal(r.santa.plid, 2);
  startRound(r, 0); tick(r, 1000);
  for (const x of [0, 10, 20]) feedPosition(r, 1, { x, y: 0, z: 0 });
  for (const x of [0, 30]) feedPosition(r, 2, { x, y: 0, z: 0 });
  const cfg = { levels: { 2: { target_m: 5 } } };
  assert.equal(finalResults(r, cfg)[0].beat_santa, false);
  for (const x of [35, 50]) feedPosition(r, 1, { x, y: 0, z: 0 });
  assert.equal(finalResults(r, cfg)[0].beat_santa, true);
});

test('Utrka do cilja: dijete stigne prije Djeda = pobjeda, s vremenom; runda traje dok sva djeca ne završe ili istekne vrijeme', () => {
  const r = createRound({ round: { duration_s: 90, countdown_s: 1 }, race: { finish_m: 100 } });
  configureLane(r, 0, { name: 'A', plid: 1 }); configureLane(r, 1, { name: 'B', plid: 3 }); r.santa.plid = 2;
  startRound(r, 0); tick(r, 1000);
  for (let i = 0; i <= 11; i++) feedPosition(r, 1, { x: i * 10, y: 0, z: 0 }, 1000 + i * 1000);   // A na cilju u 11 s
  assert.equal(r.lanes[0].finishedAt, 11000); assert.equal(Math.round(r.lanes[0].distance), 100);
  assert.equal(tick(r, 12000), null);                                    // B još vozi
  for (let i = 0; i <= 11; i++) feedPosition(r, 2, { x: i * 10, y: 0, z: 0 }, 2000 + i * 1000);   // Djed u 12 s
  assert.equal(tick(r, 13000), null);                                    // Djed na cilju, ali B još vozi
  assert.equal(tick(r, 91000), 'finished');                              // isteklo 90 s
  const res = finalResults(r, {});
  assert.equal(res[0].beat_santa, true); assert.equal(res[0].time_s, 10); assert.equal(res[0].finished, true);
  assert.equal(res[1].beat_santa, false); assert.equal(res[1].time_s, null); assert.equal(res[1].failed, 'vrijeme');
});

test('Udarac u Djeda: traka pada i ne broji metre dalje', () => {
  const r = createRound({ round: { duration_s: 90, countdown_s: 1 }, race: { finish_m: 100 } });
  configureLane(r, 0, { name: 'A', plid: 1 }); r.santa.plid = 2;
  startRound(r, 0); tick(r, 1000);
  feedPosition(r, 1, { x: 0, y: 0, z: 0 }); feedPosition(r, 1, { x: 20, y: 0, z: 0 });
  assert.ok(failLane(r, 1, 'udarac'));
  feedPosition(r, 1, { x: 40, y: 0, z: 0 });
  assert.equal(Math.round(r.lanes[0].distance), 20);
  assert.equal(tick(r, 2000), 'finished');                                // nema više djece u vožnji
  const res = finalResults(r, {});
  assert.equal(res[0].beat_santa, false); assert.equal(res[0].failed, 'udarac');
});

test('Ljestvica: pobjednici po vremenu, ostali po metrima', () => {
  const rows = [{ distance_m: 900, time_s: null }, { distance_m: 1500, time_s: 70 }, { distance_m: 1500, time_s: 62 }, { distance_m: 1200, time_s: null }];
  assert.deepEqual(rows.sort(rankCompare).map(r => r.time_s ?? r.distance_m), [62, 70, 1200, 900]);
});

// Razlika do Djeda
{
  const { santaGap } = await import('../lib/round.mjs');
  const r = { finishM: 1500, santa: { active: true, distance: 1100, finishedAt: null } };
  const l = { finishedAt: 60000, failed: null };
  assert.deepEqual(santaGap(r, l), { gap_s: null, gap_m: 400 });
  r.santa.finishedAt = 72345;
  assert.deepEqual(santaGap(r, l), { gap_s: 12.35, gap_m: null });
  assert.deepEqual(santaGap(r, { finishedAt: null, failed: 'vrijeme' }), { gap_s: null, gap_m: null });
  console.log('ok razlika do Djeda');
}
