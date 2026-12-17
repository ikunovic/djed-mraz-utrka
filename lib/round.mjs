// Logika runde: bez ovisnosti o LFS-u, pa se može testirati.
// Faze: idle -> countdown -> running -> finished

export const MAX_STEP_M = 40; // veći skok između dva uzorka = teleport/reset auta, ne računa se

export function createRound(cfg) {
  return {
    phase: 'idle',
    level: 2,
    durationS: cfg.round.duration_s,
    countdownS: cfg.round.countdown_s,
    startedAt: 0,          // ms, početak trke (nakon odbrojavanja)
    countdownEndsAt: 0,
    lanes: [newLane(), newLane()],
    santa: newLane(),      // AI auto Djeda Mraza (plid = null -> virtualni Djed s ciljem iz configa)
    // Utrka do cilja: tko prvi odveze finishM metara. 0 = stari način (najviše metara u durationS).
    finishM: cfg.race?.finish_m ?? 0,
    virtualSantaS: cfg.race?.virtual_santa_s ?? 75,   // bez AI Djeda: za koliko sekundi "stiže" na cilj
    santaDelayS: cfg.race?.santa_delay_s ?? 0,       // "Djed puni vreću": Djedovi metri se broje tek nakon ovoliko sekundi
    waitGreen: false,      // čeka zeleno svjetlo u LFS-u (restart na START): vrijeme kreće kad se auti pokrenu
    santaPending: false,   // Djed (pravi AI) čeka u boksu i priključuje se utrci nakon santaDelayS
    extras: [],            // ostali AI likovi u mini utrci (Grinch, Nikola): samo za prikaz, ne ulaze na ljestvicu
  };
}

export function newLane() {
  return { name: '', plid: null, distance: 0, last: null, active: false, finishedAt: null, failed: null, santaAtFinish: null };
}

export function configureLane(round, i, { name, plid }) {
  const lane = round.lanes[i];
  if (!lane || round.phase === 'countdown' || round.phase === 'running') return false;
  if (name !== undefined) lane.name = String(name).slice(0, 20);
  if (plid !== undefined) lane.plid = plid === null || plid === '' ? null : Number(plid);
  return true;
}

export function activeLanes(round) {
  return round.lanes.filter(l => l.plid != null && l.name);
}

export function startRound(round, now) {
  if (round.phase === 'countdown' || round.phase === 'running') return { ok: false, error: 'Runda je već u tijeku.' };
  const act = activeLanes(round);
  if (act.length === 0) return { ok: false, error: 'Upiši nadimak i odaberi auto barem u jednoj traci.' };
  for (const l of round.lanes) { l.distance = 0; l.last = null; l.finishedAt = null; l.failed = null; l.santaAtFinish = null; l.active = act.includes(l); }
  for (const e of round.extras) { e.distance = 0; e.last = null; e.finishedAt = null; e.active = e.plid != null; }
  const s = round.santa;
  s.distance = 0; s.last = null; s.finishedAt = null; s.active = s.plid != null;
  round.phase = 'countdown';
  round.countdownEndsAt = now + round.countdownS * 1000;
  round.startedAt = 0;
  return { ok: true };
}

export function abortRound(round) {
  round.phase = 'idle';
  for (const l of [...round.lanes, round.santa, ...round.extras]) { l.last = null; l.active = false; }
  round.santaPending = false;
}

// Pozovi stalno (npr. svakih 200 ms). Vraća 'finished' kad runda završi.
export function tick(round, now) {
  if (round.phase === 'countdown' && now >= round.countdownEndsAt) {
    round.phase = 'running';
    round.startedAt = now;
    for (const l of [...round.lanes, round.santa, ...round.extras]) l.last = null;
  }
  if (round.phase === 'running' && round.finishM) {
    const s = round.santa;
    if (!s.active && !round.santaPending && !s.finishedAt && now - round.startedAt >= (round.virtualSantaS + round.santaDelayS) * 1000) s.finishedAt = now;
    const kids = round.lanes.filter(l => l.active);
    // Djed ne prekida rundu. Kad su sva djeca gotova, čekamo još Djeda do cilja (za razliku u sekundama), najdulje do isteka vremena.
    const santaDone = !!s.finishedAt || (!s.active && !round.santaPending) || kids.every(l => l.failed);
    if (kids.every(l => l.finishedAt || l.failed) && santaDone) { round.phase = 'finished'; return 'finished'; }
  }
  if (round.phase === 'running' && now - round.startedAt >= round.durationS * 1000) {
    round.phase = 'finished';
    return 'finished';
  }
  return null;
}

export function timeLeftS(round, now) {
  if (round.phase === 'countdown') return Math.max(0, (round.countdownEndsAt - now) / 1000);
  if (round.phase === 'running') return Math.max(0, round.durationS - (now - round.startedAt) / 1000);
  return round.phase === 'finished' ? 0 : round.durationS;
}

// pos: {x,y,z} u metrima (MCI: 65536 = 1 m)
export function feedPosition(round, plid, pos, now = Date.now()) {
  if (round.phase !== 'running') return;
  const lane = [...round.lanes, round.santa, ...round.extras].find(l => l.active && l.plid === plid);
  if (!lane || lane.failed || lane.finishedAt) return;
  if (lane === round.santa && !round.santaJoinLate && now - round.startedAt < round.santaDelayS * 1000) { lane.last = pos; return; }
  if (lane.last) {
    const d = Math.hypot(pos.x - lane.last.x, pos.y - lane.last.y, pos.z - lane.last.z);
    if (d <= MAX_STEP_M) lane.distance += d;
  }
  lane.last = pos;
  if (round.finishM && lane.distance >= round.finishM) {
    lane.distance = round.finishM; lane.finishedAt = now;
    if (round.lanes.includes(lane)) lane.santaAtFinish = round.santa.finishedAt ? round.finishM : round.santa.distance;
  }
}

// Udarac u Djeda jačom silom: traka je diskvalificirana (kao u igrici za autoškolu).
export function failLane(round, plid, reason) {
  if (round.phase !== 'running') return null;
  const lane = round.lanes.find(l => l.active && l.plid === plid && !l.failed && !l.finishedAt);
  if (!lane) return null;
  lane.failed = reason;
  return lane;
}

// Je li dijete pobijedilo Djeda? (utrka do cilja: stiglo prije njega i nije diskvalificirano)
export function laneWon(round, lane, cfg) {
  if (lane.failed) return false;
  if (!round.finishM) return lane.distance >= santaMeters(round, cfg);
  return !!lane.finishedAt && (!round.santa.finishedAt || lane.finishedAt < round.santa.finishedAt);
}

// Poredak ljestvice: pobjednici po vremenu, ostali po metrima.
export function rankCompare(a, b) {
  const ta = a.time_s ?? Infinity, tb = b.time_s ?? Infinity;
  if (ta !== tb) return ta - tb;
  return b.distance_m - a.distance_m;
}

export function mciToMeters(c) {
  return { x: c.X / 65536, y: c.Y / 65536, z: c.Z / 65536 };
}

export function stripColors(s) { return String(s || '').replace(/\^[0-9LGCJEHTBKS]/g, '').replace(/\^\^/g, '^'); }

export function levelTarget(cfg, level) { return cfg.levels[String(level)]?.target_m ?? 1400; }

// Slobodan AI auto za Djeda Mraza: prednost ima ime s "Mraz"/"Santa", inače prvi AI koji nije u traci.
export function pickSanta(round, players) {
  const taken = new Set(activeLanes(round).map(l => l.plid));
  const bots = [...players].filter(p => p.ai && !taken.has(p.plid)).sort((a, b) => a.plid - b.plid);
  return (bots.find(p => /mraz|santa/i.test(p.name)) || bots[0])?.plid ?? null;
}

// Koliko metara treba prestići: stvarni put Djeda Mraza, a bez njega cilj razine.
export function santaMeters(round, cfg) {
  return round.santa.active ? round.santa.distance : levelTarget(cfg, round.level);
}

// Razlika do Djeda: u sekundama ako su oboje stigli (pozitivno = dijete ispred), inače u metrima.
export function santaGap(round, l) {
  const s = round.santa;
  if (!round.finishM || l.failed || !l.finishedAt) return { gap_s: null, gap_m: null };
  if (s.finishedAt) return { gap_s: Math.round((s.finishedAt - l.finishedAt) / 10) / 100, gap_m: null };
  return { gap_s: null, gap_m: Math.round(round.finishM - (s.active ? s.distance : 0)) };
}

// Rezultati po traci za spremanje na ljestvicu
export function finalResults(round, cfg) {
  return round.lanes.filter(l => l.active).map(l => ({
    name: l.name,
    level: round.level,
    distance_m: Math.round(l.distance),
    beat_santa: laneWon(round, l, cfg),
    time_s: l.finishedAt && !l.failed ? Math.round((l.finishedAt - round.startedAt) / 10) / 100 : null,   // na stotinke
    finished: !!l.finishedAt && !l.failed,
    failed: l.failed || (round.finishM && !l.finishedAt ? 'vrijeme' : null),
    ...santaGap(round, l),
    at: new Date().toISOString(),
  }));
}
