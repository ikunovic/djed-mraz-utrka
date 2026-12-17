// Sučelje unutar LFS-a (InSim gumbi): odbrojavanje, vrijeme, metri uživo, usporedba s Djedom, poruke.
// Mreža gumba u LFS-u je 200 × 200; gumb se šalje samo kad mu se tekst promijeni.
import { IS_BTN, IS_BFN, ButtonStyle, ButtonFunction } from 'node-insim/packets';

const C = { white: '^7', yellow: '^3', green: '^2', red: '^1', blue: '^4', cyan: '^6' };
const ID = { time: 1, goal: 2, lane0: 3, lane1: 4, santa: 5, msg: 6, big: 7, ex0: 8, ex1: 9, res0: 10, res1: 11 };
const LAYOUT = {
  [ID.time]:  { L: 85, T: 6,  W: 30, H: 14, style: ButtonStyle.ISB_DARK },
  [ID.goal]:  { L: 75, T: 20, W: 50, H: 6,  style: ButtonStyle.ISB_DARK },
  [ID.lane0]: { L: 40, T: 27, W: 40, H: 9,  style: ButtonStyle.ISB_DARK },
  [ID.lane1]: { L: 40, T: 37, W: 40, H: 9,  style: ButtonStyle.ISB_DARK },
  [ID.santa]: { L: 120, T: 27, W: 40, H: 9, style: ButtonStyle.ISB_DARK },
  [ID.ex0]:   { L: 120, T: 37, W: 40, H: 8, style: ButtonStyle.ISB_DARK },
  [ID.ex1]:   { L: 120, T: 45, W: 40, H: 8, style: ButtonStyle.ISB_DARK },
  [ID.msg]:   { L: 30, T: 55, W: 140, H: 9, style: 0 },
  [ID.big]:   { L: 35, T: 66, W: 130, H: 18, style: ButtonStyle.ISB_DARK },
  [ID.res0]:  { L: 35, T: 85, W: 130, H: 9, style: ButtonStyle.ISB_DARK },
  [ID.res1]:  { L: 35, T: 94, W: 130, H: 9, style: ButtonStyle.ISB_DARK },
};

const fmtTime = (s) => { s = Math.ceil(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const LAST_10 = ['Hajmo djedice, požuri, djeca te trebaju!', 'Još malo! Djed je za petama!', 'Gas do kraja, stižemo!'];

export function createLfsUi(send, ucid = 255) {
  const shown = new Map();          // ClickID -> tekst
  function put(id, text) {
    if (text == null || text === '') { if (shown.has(id)) { send(new IS_BFN({ SubT: ButtonFunction.BFN_DEL_BTN, UCID: ucid, ClickID: id, ClickMax: id })); shown.delete(id); } return; }
    if (shown.get(id) === text) return;
    const b = LAYOUT[id];
    send(new IS_BTN({ ReqI: 1, UCID: ucid, ClickID: id, BStyle: b.style, L: b.L, T: b.T, W: b.W, H: b.H, Text: text }));
    shown.set(id, text);
  }
  function clear() {
    if (!shown.size) return;
    send(new IS_BFN({ SubT: ButtonFunction.BFN_CLEAR, UCID: ucid }));
    shown.clear();
  }
  let resultUntil = 0;

  // st: { phase, timeLeftS, finishM, lanes:[{name,distance,finishedAt,failed,active}], santa:{active,distance,finishedAt}, won:[bool] }
  function update(st, now = Date.now()) {
    if (st.phase === 'idle') { if (now > resultUntil) clear(); return; }
    if (st.phase === 'countdown') {
      clear();
      put(ID.big, st.waitGreen ? `${C.yellow}Pripremi se! Kreni na zeleno svjetlo` : `${C.yellow}${Math.ceil(st.timeLeftS)}`);
      put(ID.goal, st.finishM ? `${C.white}Cilj: ${st.finishM} m prije Djeda!` : `${C.white}Prestigni Djeda Mraza!`);
      return;
    }
    const lanes = st.lanes.filter(l => l.active);
    const santaM = Math.round(st.santa.distance);
    lanes.forEach((l, i) => {
      const m = Math.round(l.distance);
      const col = l.failed ? C.red : l.finishedAt ? C.green : m > santaM ? C.green : C.white;
      const tail = l.failed ? ' UDARAC' : l.finishedAt ? ' CILJ!' : ' m';
      put(i === 0 ? ID.lane0 : ID.lane1, `${col}${l.name}  ${m}${tail}`);
    });
    put(ID.santa, st.santa.active ? `${C.red}Djed Mraz  ${santaM}${st.santa.finishedAt ? ' CILJ!' : ' m'}` : st.santaPending ? `${C.red}Djed Mraz  u boksu` : null);
    const ex = (st.extras || []).filter(e => e.active);
    [ID.ex0, ID.ex1].forEach((id, i) => put(id, ex[i] ? `${C.cyan}${ex[i].name}  ${Math.round(ex[i].distance)}${ex[i].finishedAt ? ' CILJ!' : ' m'}` : null));

    if (st.phase === 'running') {
      put(ID.big, null);
      const left = st.timeLeftS;
      put(ID.time, `${left <= 10 ? C.red : C.yellow}${fmtTime(left)}`);
      put(ID.goal, st.finishM ? `${C.white}Cilj: ${st.finishM} m` : `${C.white}Vozi što dalje!`);
      let msg = '';
      const lead = lanes.filter(l => !l.failed).sort((a, b) => b.distance - a.distance)[0];
      const moved = lanes.some(l => l.distance > 5);
      const allDone = lanes.length && lanes.every(l => l.finishedAt || l.failed);
      if (allDone) msg = `${C.yellow}Čekamo Djeda Mraza na cilju...`;
      else if (st.santaWaitS > 0) msg = `${C.yellow}Djed puni vreću s poklonima... kreće za ${Math.ceil(st.santaWaitS)} s!`;
      else if (left <= 10) msg = `${C.yellow}${LAST_10[Math.floor(left / 4) % LAST_10.length]}`;
      else if (!moved) msg = `${C.green}KRENI!`;
      else if (lead && st.santa.active) {
        const d = Math.round(lead.distance - st.santa.distance);
        if (st.finishM && st.finishM - santaM < 200 && d < 0) msg = `${C.red}Djed je blizu cilja! Požuri!`;
        else msg = d >= 0 ? `${C.green}${lead.name} je ispred Djeda ${d} m!` : `${C.cyan}Djed je ispred ${-d} m. Hajde, stigni ga!`;
      }
      put(ID.msg, msg);
      return;
    }
    if (st.phase === 'finished') {
      put(ID.time, `${C.white}0:00`);
      put(ID.msg, null);
      const anyFail = lanes.some(l => l.failed);
      const anyWin = st.won.some(Boolean);
      put(ID.big, anyWin ? `${C.green}Pobjeda! Stigli ste prije Djeda!`
        : anyFail && lanes.every(l => l.failed) ? `${C.red}Udarac u Djeda! Vožnja ne vrijedi.`
        : `${C.yellow}Djed je stigao prvi. Stani na kraj reda pa pokušaj opet!`);
      (st.results || []).slice(0, 2).forEach((t, i) => put(i ? ID.res1 : ID.res0, `${C.white}${t}`));
      resultUntil = now + 12000;
    }
  }
  return { update, clear };
}
