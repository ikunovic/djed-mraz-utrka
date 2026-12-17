Zalijepi ovo lokalnom AI-ju (npr. Claude Code na Windowsu) u mapi `projekti/djed-mraz-utrka` (nakon što povučeš repo ili raspakiraš zip):

---
Ti si lokalni asistent na Ivanovom Windows računalu (ima Live for Speed S3). Prvo pročitaj `HANDOFF-lokalni-ai.md` u ovoj mapi, pa `README.md` i `UPUTE-ogranicenje-voznje.md`. Zadatak: ugraditi i testirati aplikaciju "Djed Mraz utrka" s pravim LFS-om do događanja 19.12.2026.

Radi ovim redom: (1) `npm install` i `npm test` (14 testova mora proći); (2) pokreni LFS host s InSim portom 29999, pokreni `npm start` i `npm run limiter`, spoji se i vozi; (3) provjeri točke 1–8 iz odjeljka "Što NIJE provjereno" i popravi što ne radi (bez promjene javnih konfiguracija bez razloga); (4) podesi težine i ciljeve vožnjom, postavi tipke (automatski/ručni mjenjač, rikverc, reset) i zapiši ih u `assist.json`, pa ponovno izgradi kartice (`node tools/build-kartice.mjs`); (5) napravi `dan-D.bat` koji pokreće sve; (6) model saonica tek ako ostane vremena (`model/README.md`).

Pravila: tekstovi za ljude na hrvatskom, djeca samo nadimci, nikakve lozinke u repou, ništa se ne šalje van računala. Na kraju napiši `ISPITIVANJE-rezultati.md` (što je radilo, što nije, što si promijenio, stvarne vrijednosti), spremi u git i kratko javi Ivanu. Ako nešto nije jasno, ne pogađaj: zapiši pitanje i pitaj Ivana.
---
