// Jednostavne ikone (64x64, linije) za asistenta u vožnji i printane kartice. Boja preko currentColor.
const s = (b) => `<svg viewBox="0 0 64 64" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
export const ICONS = {
  seat: s('<path d="M20 8v26h26M20 34l-4 18M46 34l4 18M20 34h24"/><path d="M20 8c-4 0-6 3-6 6v14"/>'),
  wheel: s('<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="5"/><path d="M32 37v17M27 30L12 26M37 30l15-4"/>'),
  gas: s('<path d="M24 8h16l4 40H20z"/><path d="M26 18h12M26 28h12M26 38h12"/><path d="M32 54v4M32 58l-4-4M32 58l4-4" transform="translate(0 -4)"/>'),
  brake: s('<rect x="14" y="14" width="36" height="28" rx="4"/><path d="M20 22h24M20 30h24"/><path d="M32 48v10M26 52l6 6 6-6"/>'),
  gear: s('<circle cx="32" cy="14" r="7"/><path d="M32 21v30M20 51h24"/><path d="M50 22l-5-6-5 6M50 42l-5 6-5-6" transform="translate(-4 0)"/>'),
  reverse: s('<path d="M44 44H26a12 12 0 0 1 0-24h14"/><path d="M34 12l-8 8 8 8"/><path d="M44 36v16M44 36l8 8M44 44l8 8" transform="translate(-8 0)" opacity="0"/>'),
  reset: s('<path d="M52 32a20 20 0 1 1-6-14"/><path d="M46 8v10h10"/>'),
  goal: s('<path d="M16 56V8M16 10h30l-6 9 6 9H16"/>'),
  eye: s('<path d="M4 32s10-16 28-16 28 16 28 16-10 16-28 16S4 32 4 32z"/><circle cx="32" cy="32" r="8"/>'),
  extender: s('<rect x="14" y="30" width="36" height="20" rx="3"/><path d="M20 30V14h24v16M26 22h12"/>'),
  santa: s('<path d="M14 38a18 18 0 0 1 36 0"/><path d="M14 38h36M20 38c0 8 5 14 12 14s12-6 12-14"/><path d="M14 38C16 22 28 10 44 8l6 8"/><circle cx="52" cy="14" r="4"/>'),
};
