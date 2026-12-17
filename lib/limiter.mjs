// Regulator ograničenja vožnje: nema "tvrdog" limita brzine u LFS-u, pa se brzina drži povratnom vezom:
// ako auto prelazi dopuštenu brzinu, podiže se "intake restriction" (IS_PLH, 0-50 %), a kad padne, spušta se natrag.
export const MAX_RESTRICTION = 50;

export class Limiter {
  constructor(cfg) {
    this.cfg = cfg;
    this.level = String(cfg.default_level ?? '2');
    this.override_kmh = null;         // ručni limit (!limit 70) ima prednost
    this.players = new Map();         // plid -> {r, v, lastWarn, over_s}
    this.exempt = new Set((cfg.exempt_names || []).map(n => n.toLowerCase()));
  }
  levelDef() { return this.cfg.levels[this.level] || this.cfg.levels['off']; }
  maxKmh() { return this.override_kmh ?? this.levelDef().max_kmh ?? null; }
  baseR() { return this.levelDef().base_restriction_pct ?? 0; }
  setLevel(l) {
    const k = String(l).toLowerCase();
    if (!this.cfg.levels[k]) return false;
    this.level = k; this.override_kmh = null;
    for (const p of this.players.values()) p.r = this.baseR();
    return true;
  }
  setLimit(kmh) { const n = Number(kmh); if (!(n >= 10 && n <= 400)) return false; this.override_kmh = n; return true; }
  addPlayer(plid, name) { this.players.set(plid, { name, r: this.baseR(), v: 0, lastWarn: 0, over_s: 0, sent: -1 }); }
  removePlayer(plid) { this.players.delete(plid); }

  // jedan uzorak brzine (km/h). dt = vrijeme od prošlog uzorka u sekundama. Vraća {warn, hard}.
  update(plid, kmh, now, dt = 0.1) {
    const p = this.players.get(plid); if (!p) return {};
    p.v = kmh;
    const max = this.maxKmh();
    const exempt = this.exempt.has((p.name || '').toLowerCase());
    if (!max || exempt) { p.r = exempt ? 0 : this.baseR(); p.over_s = 0; return {}; }
    const c = this.cfg.control, tol = c.tolerance_kmh ?? 2;
    let out = {};
    if (kmh > max + tol) {
      const over = kmh - max;
      p.r = Math.min(MAX_RESTRICTION, p.r + Math.min(c.max_up_step_pct, Math.max(1, over / c.up_gain)));
      p.over_s += dt;
      if (now - p.lastWarn > c.warn_every_s * 1000) { p.lastWarn = now; out.warn = true; }
      if (p.over_s > c.hard_after_s) out.hard = true;
    } else {
      p.over_s = 0;
      if (kmh < max - (c.hysteresis_kmh ?? 5)) p.r = Math.max(this.baseR(), p.r - c.down_step_pct);
    }
    return out;
  }
  // što treba poslati LFS-u: samo igrači kojima se promijenila vrijednost (zaokružena na cijeli %)
  pending() {
    const out = [];
    for (const [plid, p] of this.players) {
      const r = Math.round(p.r);
      if (r !== p.sent) { out.push({ plid, restriction: r, mass: this.levelDef().extra_mass_kg || 0 }); p.sent = r; }
    }
    return out;
  }
  forceResend() { for (const p of this.players.values()) p.sent = -1; }
  status() {
    const lv = this.levelDef();
    return { level: this.level, label: lv.label, max_kmh: this.maxKmh(), players: [...this.players].map(([plid, p]) => ({ plid, name: p.name, kmh: Math.round(p.v), restriction: Math.round(p.r) })) };
  }
}
export const kmhFromMci = (speed) => speed * 100 / 32768 * 3.6;   // MCI Speed: 32768 = 100 m/s
