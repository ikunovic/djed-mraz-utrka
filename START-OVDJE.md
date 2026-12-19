# START OVDJE: preuzimanje projekta (za čovjeka ili AI)

> **Stanje 19.12.2026. (vrijedi ispred starijeg teksta ispod):** nema granice brzine, svi ljudski auti stalno na 50 % snage; Djed kreće u isto vrijeme kao svi (zadnji na startu); težina mijenja samo jačinu Djedovog auta. Update laptopa: [UPDATE-LAPTOPA.md](UPDATE-LAPTOPA.md).


© 2026 roboZebra & Robokacija. Sva prava pridržana.

Ovo je sve što treba da netko drugi nastavi raditi na igri "Utrka s Djedom Mrazom" (Live for Speed). Stanje je od 17.12.2026., a event je 19.12.2026.

## 1. Što je igra
- **Saonice:** dijete vozi saonice Djeda Mraza (vlastiti LFS mod) na stazi Blackwood GP.
- **Protivnici:** Djed Mraz (AI "Mraz") je glavni protivnik. Grinch i Nikola (AI) voze uz dijete kao mini utrka.
- **Cilj:** 1500 m, tko prvi stigne. Vrijeme se mjeri na stotinke, s ograničenjem od 90 s. Udarac u Djeda poništava vožnju.
- **Gdje se prikazuje:**
  - unutar igre (InSim gumbi)
  - TV prikaz (`public/display.html`)
  - operaterska stranica (`public/operator.html`)
  - javna ljestvica na mobitelu (`web/ericsson/`, QR kod u `qr/`)

## 2. Redoslijed čitanja
1. `README.md`: pravila i kratki pregled.
2. `UPUTE-rucno.md`: kako operater vodi stanicu korak po korak.
3. `PRIRUCNIK-postavljanje.md`: instalacija, lozinke, upravljanje LFS-om bez miša, mod, web, podešavanje i zamke. **Najvažnija datoteka za AI.**
4. `ROADMAP.md`: plan po fazama (prije eventa, mod i multiplayer, izgled saonica, ideje), s "kako" i "gotovo kad". `TODO.md` je radna bilješka.
5. `CONTRIBUTING.md`: tok rada osobni → javni repo i pull requestovi.
6. `ISPITIVANJE-rezultati.md`: dnevnik testova i mjerenja (što je provjereno, a što nije).

Starije datoteke (`HANDOFF-lokalni-ai.md`, `PROMPT-za-lokalnog-ai.md`, `NAPOMENE-real-test.md`, `kartice/`) opisuju ranije faze, kad je cilj bio virtualni Djed i najviše metara u 90 s. Za povijest su korisne, ali **pravila u README-u imaju prednost**.

## 3. Karta datoteka

| Mapa / datoteka | Što je |
|---|---|
| `server.mjs` | glavna aplikacija: InSim veza, runda, Djed na startu (IS_JRR), udarac (IS_CON), HTTP, SSE i slanje na web |
| `lib/round.mjs` | logika runde bez LFS-a (testirana): metri, cilj, vrijeme, razlika do Djeda, poredak |
| `lib/lfs-ui.mjs` | gumbi unutar igre i poruke ("Hajmo djedice…") |
| `limiter.mjs` | ograničenje brzine po razini, preskače AI-jeve "Mraz" i "Santa" |
| `config.json` | **sve postavke** (`race.*`: cilj, kašnjenje Djeda, udarac, imena AI-jeva, web URL) |
| `public/` | TV, operater, QR |
| `web/ericsson/` | PHP i MySQL javna ljestvica (na stagingu je u repou `ikunovic/robokacija` pod `apps/ericsson/`) |
| `WEB-API.md` | kako stanica razgovara s webom: adrese, GET/POST, `?ping`, utrka uživo (`live`), kako dodati klijenta |
| `POSTAVI-LAPTOP.md`, `postavi-laptop.bat` | **novi laptop od nule** (samo u Robokacijinom repou `rbkBrainShared`): instalacija, mod, ciljna linija, ključevi, prečac |
| `tools/provjera.mjs` | provjera laptopa: Node, paketi, LFS, mod, layout, ključevi, web, InSim, aplikacija (OK / FALI / PAZI) |
| `lfs-mod/` | mod saonica za `LFS\mods\vehicles` i izvorne datoteke za LFS Editor (samo u `rbkBrainShared`) |
| `tools/objavi-javno.ps1`, `tools/objavi-shared.ps1` | objava s Ivanovog repoa u javni repo, odnosno u `Robokacija/rbkBrainShared` |
| `model/` | model saonica (`make_sleigh.py` ga generira), tekstura, postavke za LFS Editor, snimke za lfs.net |
| `tools/` | `lfs-cmd.mjs` (InSim naredbe), `lfs-klik.ps1` (klik i tipke u LFS prozoru), `foto.mjs` (snimke), `jrr-test.mjs` i `aic-test.mjs` (pokusi s držanjem AI-ja) |
| `test/run-tests.mjs` | `npm test` |
| `TEST.bat`, `dan-D.bat` | pokretanje jednim klikom (proba, event) |
| `slike/` | snimke sučelja, TV-a, mobitela, LFS-a i Editora |

## 4. Brzi start (na novom računalu)
1. Instaliraj LFS (najnoviji, licenca S3) i Node.js 20+. U ovoj mapi pokreni `npm install`.
2. Admin lozinku LFS-a upiši u `lokalno-admin.txt` (jedan redak, **ne ide u git**).
3. Pokreni `TEST.bat`. U LFS-u: Single Player, SANTA SLEIGH, Blackwood, AI-jevi **Mraz**, **Grinch** i **Nikola**, zatim join race i GO.
4. Na operaterskoj stranici upiši nadimak, odaberi auto i klikni START.

## 5. Što nije u repozitoriju (namjerno)
- **Lozinke i ključevi:** `lokalno-admin.txt`, `lokalno-web-kljuc.txt`. U `web/ericsson/api.php` umjesto hasha ključa stoji `ZAMIJENI_SHA256_KLJUCA`: upiši sha256 svog ključa.
- **Rezultati djece** (`data/`), samo nadimci, ostaju lokalno.
- **Arhiva moda (`.7z`)** se izvozi iz LFS Editora. Mod se dijeli samo preko lfs.net.
- **LFS i LFS Editor** su vlasništvo Live for Speed.

## 6. Otvoreno stanje (17.12.2026.)
- **Mod "SANTA SLEIGH 2026" na lfs.net** (Skin ID 39BABA) je spremljen kao nacrt. Treba izvesti arhivu iz **najnovijeg** LFS Editora (0.7C je prestar) i poslati na pregled. Dok mod nije objavljen, multiplayer sa saonicama ne radi, pa se vozi Single Player na svakom laptopu.
- **Težina:** `race.santa_delay_s` = 17 s, pa Djed stiže oko 86 s (izmjereno: 20 s čekanja = 88,9 s). Treba potvrditi na probi s djecom.
- **TODO:** iscrtkana ciljna linija na 1500 m, izgled saonica (skin iznutra i izvana, širi kotači, niže saonice, kaciga, odijelo).

## 7. Pravila rada (obavezno)
- **Djeca:** samo nadimci, nikad puna imena ni kontakti.
- **Lozinke:** nikad u git, chat ni dokumente. Upisuje ih samo vlasnik.
- **AI i LFS:** LFS ignorira obični sintetički miš. Koristi InSim naredbe i `tools/lfs-klik.ps1` (detalji u PRIRUCNIK, poglavlje 5).
