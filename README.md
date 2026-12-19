# 🎅🛷 Djed Mraz utrka (Live for Speed)

> **Stanje 19.12.2026. (vrijedi ispred starijeg teksta ispod):** nema granice brzine, svi ljudski auti stalno na 50 % snage; Djed kreće u isto vrijeme kao svi (zadnji na startu); težina mijenja samo jačinu Djedovog auta. Update laptopa: [UPDATE-LAPTOPA.md](UPDATE-LAPTOPA.md).


**© 2026 roboZebra & Robokacija. Sva prava pridržana** (vidi [LICENSE](LICENSE)).

Stanica "Utrka s Djedom Mrazom" za božićni event: dijete vozi saonice Djeda Mraza u Live for Speedu i utrkuje se s **Djedom Mrazom (AI)**, uz **Grincha** i **Nikolu** (AI) u mini utrci.

## Pravila (od 17.12.2026.)
- Cilj **1500 m**, tko prvi; vrijeme na **stotinke**; najviše **90 s** (tko ne stigne, upisuju se samo metri).
- Djed (AI "Mraz") prvih 17 s stoji iza svih na startu ("puni vreću"), zatim vozi sam.
- Udarac u Djeda jačom silom = vožnja ne vrijedi.
- Sučelje unutar igre (InSim gumbi), TV prikaz, operaterska stranica, javna ljestvica s QR kodom.

**Preuzimaš projekt? Kreni od [START-OVDJE.md](START-OVDJE.md).** Plan: [ROADMAP.md](ROADMAP.md) · Želiš pomoći: [CONTRIBUTING.md](CONTRIBUTING.md)

## Kako se razvija
- Vlasnik (roboZebra & Robokacija) radi na **osobnom, privatnom repou** i povremeno objavljuje ovdje skriptom `tools/objavi-javno.ps1` (skriva tajne, provjerava, commit i push).
- **Svi mogu doprinijeti:** fork, izmjena, pull request na ovom repou. Prihvaćene promjene vlasnik prenese u osobni repo, pa ih sljedeća objava ne prebriše.
- Plan je u [ROADMAP.md](ROADMAP.md), a svaka stavka ima svoj issue (oznake `faza-1` … `faza-4`). Slobodno uzmi jednu.
- Licenca: nekomercijalna upotreba i doprinosi su dopušteni uz navod autorstva; za komercijalnu treba dopuštenje ([LICENSE](LICENSE)).

Upute: [UPUTE-rucno.md](UPUTE-rucno.md) (operater), [PRIRUCNIK-postavljanje.md](PRIRUCNIK-postavljanje.md) (postavljanje). Lozinke i ključevi nisu u repozitoriju (`lokalno-*.txt`).

## Starija dokumentacija (prije 17.12.)
## Što radi
- Spaja se na LFS preko InSim sučelja (port 29999, IS_MCI svakih 100 ms) i zbraja prijeđene metre u 90 s za do **2 auta istovremeno** (dva laptopa u multiplayeru, 05 i 11).
- **Djed Mraz** na TV-u "vozi" konstantnom brzinom do cilja za odabranu težinu. Tko dosegne cilj, pobijedio je Djeda (konfeti).
- **3 težine** (mlađi / srednja / stariji): cilj u metrima i ograničenje motora (IS_PLH, "intake restriction" u %). Vrijednosti su procjena u `config.json`, treba ih namjestiti na probnoj vožnji.
- Ljestvica se sprema lokalno u `data/rezultati.json` (samo nadimci, bez prezimena i kontakata).
- Teleport/reset auta (skok > 40 m između dva uzorka) se ne računa kao vožnja.

## Pokretanje (laptop uz TV)
1. Node.js 20+ (`node -v`). U ovoj mapi: `npm install`.
2. Pokreni LFS i domaćina (host) s uključenim InSimom na portu **29999** (u postavkama hosta: InSim port). Oba laptopa se spoje na isti host.
3. `npm start`. Otvori:
   - TV: `http://localhost:8080/display.html` (F11 za cijeli ekran)
   - Operater (tablet/mobitel, isti Wi-Fi): `http://IP-LAPTOPA:8080/operator.html`
4. Operater: odaberi težinu, upiši nadimak, odaberi auto (igrač iz LFS-a), **START**. Nakon vožnje "Sljedeće dijete".

Pomoćne opcije: `npm start -- --lfs-host 192.168.1.20 --duration 90 --countdown 3 --port 8080`.

## Probni rad bez LFS-a
`npm run mock` (lažni LFS s dva auta) pa u drugom prozoru `npm start`. `npm test` pokreće testove logike. Kartice: `node tools/build-kartice.mjs`, PDF: `node tools/render-kartice.cjs` (Playwright). Napomene za real test s djecom: `NAPOMENE-real-test.md`.

## Što još treba provjeriti uživo (nisam mogao bez LFS-a)
- Da host prihvaća InSim vezu s računala i da `IS_PLH` stvarno ograničava motor u LFS-u (u probi je paket poslan i primljen, ali učinak u igri nije viđen).
- Težine i ciljeve (`target_m`): probna vožnja odraslog i djeteta, pa podesiti.
- Auto na startu: nakon svake runde ručno vratiti auto na start (Shift+R u LFS-u) prije sljedećeg START-a.
- Božićni izgled: skin na postojećem autu ili model iz Vehicle Mods (S3). Službeni unos "SANTA SLEIGH" na lfs.net je nedovršen i nije objavljen; pogledati u igri: izbor auta, Vehicle Mods, pretraga "sleigh/santa/sled".
- Mali TV: promijeni veličinu prozora preglednika, prikaz je u postocima ekrana.

## Datoteke
`server.mjs` (InSim + HTTP + SSE), `lib/round.mjs` (logika runde), `public/display.html`, `public/operator.html`, `test/` (mock LFS, testovi).
