// Starije verzije LFS-a (npr. 0.7G, InSim 9) šalju neke pakete (IS_REO na startu utrke) kraće nego što ih
// node-insim (InSim 10) očekuje. node-insim to baca kao odbijeni promise iz asinkronog handlePacket, pa bi se
// Node srušio. Takav paket preskačemo (aplikacija ga ne koristi); sve ostale greške ruše program kao i prije.
const seen = new Set();
process.on('unhandledRejection', (e) => {
  const msg = String(e?.message || e);
  if (e?.name === 'InSimError' && /^Unpacked no data using/.test(msg)) {
    const type = (e.stack || '').match(/at (IS_[A-Z]+)\.unpack/)?.[1] || 'paket';
    if (!seen.has(type)) { seen.add(type); console.log(`[insim] preskačem ${type}: drugačiji oblik u ovoj verziji LFS-a (ažuriraj LFS na 0.8D)`); }
    return;
  }
  console.error(e);
  process.exit(1);
});
