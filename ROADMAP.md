# Plan razvoja (roadmap): Djed Mraz utrka

© 2026 roboZebra & Robokacija. Stanje je od 17.12.2026.

Plan je podijeljen u faze. Svaka stavka ima **kako** (prijedlog izvedbe) i **gotovo kad** (kako provjeriti). Na javnom repou svaka stavka ima svoj issue s oznakom faze.

## Faza 1: prije eventa (19.12.2026.)
| # | Stavka | Kako | Gotovo kad |
|---|---|---|---|
| 1.1 | **Težina Djeda na probi s djecom** | `config.json` → `race.santa_delay_s` (sada 17 s; manji broj = brži Djed). Mjerenje: 17 s = Djed za 85,7 s, 20 s = 88,9 s. Druga poluga: "Skill level" AI-ja u Single Player izborniku (sada BEGINNER). | Dijete koje vozi mirno (oko 80–85 s) pobijedi Djeda, a "gurač" ga pobijedi s velikom razlikom. |
| 1.2 | ✅ **Iscrtkana ciljna linija na 1500 m** (17.12.) | `tools/cilj-linija.mjs --snimi` izmjeri točku (AI "Foto" od zelenog), `--postavi` stavi iscrtkanu traku krede (AXO_CHALK_LINE2 svakih 1,6 m) i dva čunja i spremi layout `BL1_djedmraz` (kopija u `lfs-host/`). LFS ga sam učita kad se odabere Blackwood. | Gotovo, provjereno snimkom iz zraka. |
| 1.3 | **Čeka li runda Djeda nakon cilja** | Sada čeka (do 90 s) zbog razlike u sekundama. Brži red: `tick()` u `lib/round.mjs` završi rundu čim su djeca gotova, a razlika se pokaže u metrima (`gap_m`). | Odluka vlasnika. |
| 1.4 | **Obrisati probne rezultate** | Operater: "Obriši cijelu ljestvicu…", potvrdi s DA. | Ljestvica je prazna na TV-u i webu. |

## Faza 2: mod na lfs.net i multiplayer
| # | Stavka | Kako | Gotovo kad |
|---|---|---|---|
| 2.1 | **Objava moda "SANTA SLEIGH 2026"** | Najnoviji LFS Editor (0.7C je prestar: "Invalid file revision version (6)"), EXPORT for UPLOAD. Nacrt na lfs.net (Skin ID 39BABA) već ima opise, licencu i 5 snimki. Poslati na pregled. | Mod je na lfs.net barem kao "unapproved". |
| 2.2 | **Multiplayer s dva laptopa** | Host: hidden, Allow vehicle mods i Allow unapproved mods. Drugi laptop: Join specific host. Aplikacija već podržava dvije trake. | Dvoje djece vozi na istoj stazi, oba se mjere. |
| 2.3 | **Reset i rikverc na volanu** | LFS Options → Controls; zapisati u `UPUTE-rucno.md`. | Dijete se samo vrati na stazu. |

## Faza 3: izgled saonica
| # | Stavka | Kako | Gotovo kad |
|---|---|---|---|
| 3.1 | **Skin izvana** | Crvena s malo bijele i zelene, sportski "Ferrari-stil" bez marki (pravilo lfs.net 4.1), efekt snijega. Tekstura `model/sleigh_tex_2048.*` (UV iz `sleigh_uv.obj`); u Editoru Modeller → Textures. | Snimka izvana izgleda božićno. |
| 3.2 | **Skin iznutra** | Pisma djece Djedu Mrazu i porukice na unutarnjim plohama kokpita (zasebni dio teksture). | Iz kokpita se vide pisma. |
| 3.3 | **Širi kotači, niže saonice** | U `model/make_sleigh.py` kotače pomaknuti izvan skija i tijelo spustiti. U Vehicle editoru prilagoditi track width i ride height. Fizika se mora i dalje voziti stabilno. | Saonice izgledaju sportski, a vožnja je i dalje stabilna. |
| 3.4 | **Vozač: kaciga ili bez kacige** | Kaciga u Djedovim bojama s bradom, ili vozač bez kacige (Editor: driver options). | Vozač izgleda kao Djed Mraz. |
| 3.5 | **Odijelo vozača** | Custom boje, barem crveno. | Crveno odijelo u igri. |
| 3.6 | **Vreća s poklonima** | Novi objekt u `make_sleigh.py` (stražnji dio), zasebna boja. | Vreća se vidi iza vozača. |

## Faza 4: ideje za poslije (otvoreno za doprinose)
- Zvukovi i najava na TV-u ("Djed kreće!", fanfara na cilju).
- Više staza i ciljeva (npr. kratka staza za mlađu djecu).
- Ljestvica po danima ili eventima (više evenata, iste upute).
- Brzina Grincha i Nikole kao postavka u `config.json` (sada ih ograničava limiter kao i djecu).
- Engleski prijevod sučelja.

## Kako se radi
Vlasnik radi na **osobnom (privatnom) repou** i povremeno objavljuje na **javni**. Doprinosi drugih dolaze preko pull requestova na javnom repou, a vlasnik ih prenosi natrag. Detalji su u [CONTRIBUTING.md](CONTRIBUTING.md).
