# Predaja posla: Djed Mraz utrka (za lokalnog AI na Ivanovom Windows računalu)

Rok: **događanje 19.12.2026. (Ericsson, Zagreb, 10–14 h)**. Do tada treba sve ugraditi u pravi Live for Speed (LFS) i isprobati. Ivan ima S3 licencu. Ovaj dokument je cijela predaja: što je gotovo, što nije provjereno, što treba napraviti i kako javiti rezultate.

## 1. Što je ovo
Stanica "Utrka s Djedom Mrazom": dijete vozi LFS 90 sekundi, aplikacija mjeri prijeđene metre i prikazuje TV prikaz s Djedom Mrazom (pobijedi ga ako dosegneš cilj) i ljestvicom. Dva simulatora (laptopi 05 i 11) u istom multiplayeru: mlađi i stariji. Sav kod je u mapi `projekti/djed-mraz-utrka/` (repo `ikunovic/Digital-brain-rbk`, privatan, grana `claude/robokacija-digital-brain-m2g3mx`).

Pravila: tekstovi za ljude na hrvatskom; **djeca samo nadimci** (nikakvih prezimena ni kontakata); ništa se ne šalje van; u repo nikad lozinke. Zapisuj što radiš, jasno i kratko.

## 2. Arhitektura
```
LFS host (laptop 05)  --InSim TCP 29999-->  server.mjs  (runda, metri, TV, operater)   :8080
                                      \-->  limiter.mjs (ograničenje brzine po razini, chat naredbe)
LFS klijent (laptop 11) se spaja na isti host (multiplayer).
```
- `server.mjs`: spaja se na LFS (node-insim), čita položaj auta (IS_MCI), zbraja metre u 90 s za do 2 auta, poslužuje `/display.html` (TV) i `/operator.html` (tablet/mobitel), ljestvica u `data/rezultati.json`.
- `limiter.mjs` + `lib/limiter.mjs`: povratna veza koja drži brzinu ispod limita razine (60/90/130 km/h) preko IS_PLH ("intake restriction" 0–50 %). Naredbe u LFS chatu (samo domaćin): `!lvl 1|2|3|off`, `!limit 70`, `!status`, `!help`. Konfiguracija: `limiter-config.json`.
- `assist.json` + `public/icons.js`: asistent u vožnji (mlađi detaljno, srednji kratko, stariji minimalno), tekstovi tipki. `tools/build-kartice.mjs` generira printane kartice (`kartice/*.pdf`).
- Model saonica (odgođeno, nije prioritet): `model/` (OBJ, UV, tekstura, `editor-postavke.md`).
- Probni rad bez LFS-a: `npm run mock` (lažni LFS), `npm test` (14 testova prolazi).

Detaljne upute: `README.md`, `UPUTE-ogranicenje-voznje.md`, `NAPOMENE-real-test.md`.

## 3. Što je provjereno, a što NIJE
Provjereno samo na lažnom LFS-u (`test/mock-lfs.mjs`, koji sam pisao po InSim specifikaciji): metri se zbrajaju, runde rade, TV i operater rade, limiter konvergira prema 60/90/130 km/h u simulaciji, testovi prolaze.

**Nikad provjereno s pravim LFS-om** (to je tvoj posao):
1. Spaja li se `node-insim` na pravi LFS host i primaju li se NPL/MCI paketi (imena igrača, položaj).
2. Mjerna jedinica `Speed` u MCI: pretpostavka je 32768 = 100 m/s (`kmhFromMci`). Usporedi s brzinomjerom u igri.
3. Radi li **IS_PLH** (handicap: ograničenje motora i masa) na hostu: je li potrebna **admin lozinka** (`lfs.admin_password`) i smiju li se postavljati za sve igrače; vidi li se učinak u igri (auto sporije ubrzava)?
4. Je li **prefiks "!"** u chatu primljen kao `MSO_PREFIX` (UserType 2) i je li UCID domaćina 0.
5. Radi li slanje poruka igraču (`sendMessageToPlayer`, "Polako! Limit je X km/h").
6. **Pogled pri startu** (IS_SCC): djeluje li i na koje računalo (samo lokalno).
7. Jesu li metri točni (vozi poznatu udaljenost, usporedi s brojem u aplikaciji; teleport reset se ne smije brojati).
8. Reset auta na start (Shift+R? provjeri u LFS Options, Controls) i rikverc tipka; preslikaj ih na velike tipke.
9. Model saonica (opcionalno, tek na kraju): uvoz u LFS Editor (`model/README.md`).

## 4. Zadaci, redom prioriteta
**A. Pokrenuti (Windows, 15–30 min)**
1. Instaliraj Node.js 20+ (`node -v`), kloniraj/povuci repo ili raspakiraj `djed-mraz-utrka.zip`, u mapi `projekti/djed-mraz-utrka`: `npm install`, `npm test` (mora biti 14 pass).
2. Pokreni LFS (S3), Multiplayer, Start new host, **InSim port 29999**. Spoji drugi laptop ili drugi LFS ako možeš.
3. `npm start` (otvori `http://localhost:8080/display.html` i `/operator.html`), u operateru odaberi igrače (traka 1/2), težinu, START. Ako ne vidiš igrače: log na konzoli i `LFS greška`.

**B. Popraviti što ne radi** (točke 1–7 iznad). Za svaku zapiši: što si očekivao, što se dogodilo, kako si popravio. Ako je IS_PLH nedostupan ili preslab, predloži zamjenu (npr. veće ograničenje, masa, ili poruka igraču), ali ne mijenjaj javni oblik `config.json` i `assist.json` bez razloga.
- Ako se metri ne zbrajaju: ispiši sirove CompCar vrijednosti (X, Y, Z, Speed) i provjeri mjerilo (65536 po metru) i `MAX_STEP_M = 40` u `lib/round.mjs`.
- Ako limiter oscilira: podesi `control` u `limiter-config.json` (blaže `max_up_step_pct`, veći `up_gain`).

**C. Podesiti za djecu**
1. Težine i ciljevi: `config.json` (`target_m`, `intake_restriction_pct`) i `limiter-config.json` (`max_kmh`). Probna vožnja odraslog i djeteta: cilj da dobar mlađi dođe do cilja "Djeda" rijetko, a stariji uz trud.
2. Postavi u LFS Options, Controls: **automatski mjenjač za mlađe, ručni za starije; rikverc i reset na lagane velike tipke**; zapiši stvarne tipke u `assist.json` (`controls`), pa `node tools/build-kartice.mjs` i `node tools/render-kartice.cjs` (Playwright; ili otvori HTML i ispiši u PDF).
3. Pogled: mlađi izvana (iza auta), stariji iz auta (LFS Options, View).

**D. Ugrađivanje i dan događanja**
1. Dva programa istovremeno: `npm start -- --no-handicap` (aplikacija) + `pokreni-ogranicenje.bat` (limiter). Provjeri da se ne tuku (limiter jedini šalje PLH).
2. Windows Firewall: dopusti Node.js na privatnoj mreži (tablet-operater spaja na `http://IP-LAPTOPA:8080/operator.html`).
3. Napravi **jednu .bat datoteku "dan-D.bat"** koja pokrene oboje i otvori TV prikaz na cijelom ekranu.
4. Rezervni plan: ako InSim ne radi ni nakon 30 min, naprave se runde ručno uz štopericu i ljestvicu (operater: ručni unos nije implementiran; predloži minimalnu izmjenu ako treba).

**E. Model (samo ako ostane vremena)**: `model/README.md` i `model/editor-postavke.md`. Cilj: LFS mod "SANTA SLEIGH 2026" s teksturom `sleigh_tex_2048.jpg`. Ako ne uspije do 18.12., ostaje plan B: skin na postojećem autu (crveno-zlatno, ENT, roboZebra, Robokacija).

## 5. Kako javiti rezultate
Napiši `projekti/djed-mraz-utrka/ISPITIVANJE-rezultati.md` (datum, što je radilo, što nije, izmjene, stvarne vrijednosti) i spremi izmjene u git (commit na istu granu, poruka na hrvatskom). Ivanu javi kratko: što radi, što ne, što još treba od njega. Ažuriraj i `STATUS.md` (redak "Ericsson 19.12. — aplikacija za simulator vožnje").

## 6. Poznata ograničenja
- LFS nema tvrdi limit brzine: limiter regulira povratnom vezom (nekoliko km/h oscilacije su normalne).
- `start_view` (IS_SCC) djeluje samo na računalu s InSim vezom.
- Livreja se u LFS Modelleru mora ručno mapirati (OBJ uvoz ne prenosi UV); put preko Blendera i `lfs-sre-tools` je neprobani.
- Aplikacija ne šalje ništa van računala; rezultati su lokalni.

## 7. Kontakt / pitanja
Ivan Kunović (vlasnik). Ako nešto ne znaš, ne pogađaj: zapiši pitanje u `ISPITIVANJE-rezultati.md` i postavi ga Ivanu.
