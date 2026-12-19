# Djed Mraz utrka (LFS) — sažetak postavljanja

> **Stanje 19.12.2026. (vrijedi ispred starijeg teksta ispod):** nema granice brzine, svi ljudski auti stalno na 50 % snage; Djed kreće u isto vrijeme kao svi (zadnji na startu); težina mijenja samo jačinu Djedovog auta. Update laptopa: [UPDATE-LAPTOPA.md](UPDATE-LAPTOPA.md).


Sažetak za ponovno postavljanje bez novog istraživanja, za AI i za tehniku. Stanje je od 17.12.2026., provjereno na Ivanovom laptopu (Windows 11).
Kod: osobni (privatni) repo `ikunovic/Digital-brain-rbk`, grana `claude/robokacija-digital-brain-m2g3mx`, mapa `projekti/djed-mraz-utrka/` (izvor istine). Javna kopija: `ikunovic/djed-mraz-utrka`, osvježava se s `tools/objavi-javno.ps1`.

## 1. Što je to
- Stanica na eventu: dijete vozi saonice Djeda Mraza u Live for Speedu (LFS). Djeda vozi AI.
- **Pravila (od 17.12.):**
  - Cilj je **1500 m**, pobjeđuje **tko prvi** stigne.
  - Vrijeme se mjeri na **stotinke**.
  - Limit je **90 s**. Tko ne stigne, nema vremena, ali se zapiše koliko je metara odvezao.
  - **Udarac u Djeda** brzinom od 3 m/s (oko 11 km/h) ili više poništava vožnju.
  - **Djed je pravi AI "Mraz"**: prvih `santa_delay_s` (17 s) stoji na startu iza zadnjeg auta: `IS_JRR` (JRR_RESET_NO_REPAIR s točkom, Flags 0x80) ga svakih 200 ms vraća na tu točku, a poslije vozi sam. Tako stiže oko 86 s (izmjereno: 20 s čekanja = 88,9 s), a dijete koje vozi mirno (oko 82 s) ga pobijedi. Dodir s Djedom dok stoji se ne računa. IS_AIC kočenje ne valja: AI poslije više ne vozi sam. Rezervni način `santa_start: "pits"`: `/spec Mraz` pa `/ai Mraz` iz boksa.
  - **Grinch i Nikola** (AI) voze od starta kao mini utrka, za prikaz.
  - Na kraju se piše razlika do Djeda u sekundama (runda čeka Djeda do cilja, najviše 90 s).
- **Prikazi:**
  - **TV** (`display.html`): metri uživo, Djed na traci, ljestvica, QR kod.
  - **Operater** (`operator.html`): nadimak, auto, razina, START.
  - **U samoj igri** (InSim gumbi): vrijeme, cilj, metri, usporedba s Djedom, poruke ("Hajmo djedice, požuri…" u zadnjih 10 s) i rezultat.
  - **Javna ljestvica:** https://staging.robokacija.hr/apps/ericsson/, uz QR plakat u `qr/`.

## 2. Što mora biti instalirano

| Stvar | Tko | Napomena |
|---|---|---|
| Live for Speed **0.8D** (ili najnoviji) u `D:\LFS` | user | Svi laptopi na **istoj** verziji. Ažurira se iz samog LFS-a. |
| Licenca **S3**, prijava u LFS (račun `robokacijaopen`) | **user** | Lozinku upisuje samo user. |
| Node.js 20+ | AI ili user | `node -v` |
| `npm install` u mapi projekta | AI | povlači `node-insim` |
| LFS Editor (`C:\LFS_EDITOR`) | user preuzme, **user otključa** | Otključavanje traži lfs.net prijavu (Unlock editors). **0.7C je prestar za upload moda.** Za lfs.net treba najnoviji Editor. |
| 7-Zip (`C:\Program Files\7-Zip`) | samo za provjeru arhive | Editor ima svoj `7zr.exe` |
| Python + `segno`, `Pillow` | AI | samo za QR plakat (`pip install segno pillow`) |
| Git + `gh` (prijavljen) | user jednom | za push na GitHub i staging |

## 3. Lozinke i ključevi (nigdje u gitu ni na Driveu)

| Što | Gdje živi | Tko upisuje |
|---|---|---|
| LFS / lfs.net račun | samo user (preglednik i LFS) | **user** |
| **Admin lozinka hosta / InSim** | `lokalno-admin.txt` u mapi projekta, **jedan redak** (gitignore) | **user**: `Read-Host "Admin lozinka hosta" \| Set-Content -Encoding ascii lokalno-admin.txt`. U Single Playeru vrijedi `Game Admin` iz `D:\LFS\cfg.txt`. |
| Ključ za javnu ljestvicu | `lokalno-web-kljuc.txt` (gitignore). U `apps/ericsson/api.php` je samo njegov sha256. | AI ga generira. **Na drugom laptopu kopiraj istu datoteku** ručno (USB), ne preko gita ni chata. |
| Skin ID moda | `39BABA` (SANTA SLEIGH 2026) | nije tajna |

AI **ne smije** upisivati lozinke, tražiti ih po mailu ni čitati terminal u kojem ih user upisuje. To vrijedi i kad user kaže "slobodno".

## 4. Pokretanje (jedan klik)
- `TEST.bat` (ili prečac **"Djed Mraz TEST"** na radnoj površini) pokreće:
  - LFS s `/insim=29999`, ako već ne radi
  - prozor `node limiter.mjs --include-ai`
  - prozor `node server.mjs --include-ai --no-handicap`
  - operatersku stranicu i TV prikaz
- `dan-D.bat` radi isto za event, a TV ide preko cijelog ekrana.
- Ako je LFS pokrenut ručno, u LFS chatu upiši `/insim 29999`.
- Zastavice za `server.mjs`:
  - `--no-web`: ne šalje na staging
  - `--include-ai`: AI se smije odabrati kao "dijete", samo za probu
  - `--no-handicap`: ograničenje brzine radi `limiter.mjs`

## 5. Kako AI upravlja LFS-om bez miša (zaobilazni put)
- **LFS ignorira obični sintetički miš.** Radi sljedeće:
  - **InSim naredbe** (`tools/lfs-cmd.mjs --admin X "/naredba"`) za `/sp`, `/track BL1`, `/axclear`, `/restart`, `/exit` itd.
  - **Tipkanje u chat:** `tools/lfs-klik.ps1 -Title "Live for Speed" -Key 0x54` otvara chat (T), zatim `-Text "/ai Mraz"` i `-Key enter`.
  - **Klik u LFS Editoru:** `lfs-klik.ps1 -Title "LFS Editor" -X 0.5 -Y 0.5 -Method post` šalje PostMessage. Koordinate su udjeli klijentskog prozora. Editor drži **maksimiziran**.
  - **Klik u LFS 0.8:** `-Method rel` pogađa pouzdano samo kutove (npr. GO: `-X 0.93 -Y 0.95`). Za gumbe usred izbornika pitaj usera da klikne.
  - **Kamera i snimke:** `tools/foto.mjs` koristi ugrađene kamere (`IS_SCC`) i `IS_SSH`. Slobodna kamera (`IS_CPP` + Shift+U) se teško usmjerava, a nakon nje treba Esc.
  - **Pauza** u Single Playeru: tipka **P**, jer `SMALL_TMS` ne radi.
- **Stvari koje mora user:**
  - prijava na lfs.net i otključavanje Editora
  - upis lozinki
  - "Start new host" s lozinkama
  - prihvaćanje uvjeta i objava moda

## 6. Model saonica
- **Izvor modela:** `model/make_sleigh.py` (vlastiti, bez tuđih modela), uvezen preko Modeller → OBJ.
- **Vozilo:** "SANTA SLEIGH" (lokalni test) i **"SANTA SLEIGH 2026"** (za lfs.net), u `C:\LFS_EDITOR\data\veh\`.
  - međuosovinski razmak 1,93 m, 596 ccm, oko 590 kg, pogon na prednje kotače, H mjenjač
  - vozač podignut 0,27 m
- **Lokalni test mod:** `D:\LFS\mods\vehicles\SANTA SLEIGH`. Radi **samo u Single Playeru**, a na hostu se ne vidi.
- **Mod na lfs.net:**
  - Prijava je **SANTA SLEIGH 2026**, Skin ID **39BABA**, Custom pristup, OPEN pregled, WIP.
  - Spremljena je kao **nacrt** sa 5 snimki, opisima, licencom (vlastiti rad, LFS licenca, bez izvedenica) i IP izjavom (izmišljeno vozilo).
  - Upload arhive je odbijen: "Invalid file revision version (6)", jer je Editor 0.7C prestar.
  - Što treba: najnoviji Editor, EXPORT for UPLOAD, odabrati arhivu i poslati na pregled.
  - Prvi mod pregledavaju volonteri bez zadanog roka. Dok ne bude objavljen (i "unapproved" je dovoljno uz "Allow unapproved mods" na hostu), **multiplayer sa saonicama ne radi**.
  - Ime "SANTA SLEIGH" je zauzeto.
- **Rezerva:** svaki laptop vozi svoj Single Player sa saonicama i svojim AI Djedom.

## 7. Javna ljestvica (staging Robokacije)
- **Repo i URL:** repo `ikunovic/robokacija`, grana `claude/robokacija-landing-handoff-7uh4ci`, URL `https://staging.robokacija.hr/apps/ericsson/`.
- **Deploy:** webhook pokreće `staging-deploy.php`, koji kopira mapu `apps`. Promjena je vidljiva za oko 1 minutu.
- **Datoteke:**
  - `apps/ericsson/api.php`: GET vraća ljestvicu. POST `{key, board, finish_m, santa_m}` zamjenjuje ljestvicu u MySQL tablici `ericsson_board`.
  - `apps/ericsson/index.html`: mobilna stranica, osvježava se svakih 10 s.
- **Slanje:** `server.mjs` nakon svake runde šalje cijelu ljestvicu (najbolji rezultat po nadimku). Ako nema interneta, ponavlja svakih 30 s.
- **Brisanje ljestvice:** na operaterskoj stranici obriši ljestvicu, i sljedeće slanje je obriše i na webu.

## 8. Podešavanje (`config.json` → `race`)
- `finish_m` 1500
- `santa_delay_s` 20 (veće = lakše za djecu)
- `santa_intake_pct` 50 i `santa_mass_kg` 200: malo utječu, jer AI-a ograničavaju zavoji
- `crash_ms` 3
- `restart_on_start` true: START šalje `/restart`, a sat kreće kad se auti pokrenu na zeleno
- `round.duration_s` 90

**Izmjereno:**
- AI bez hendikepa stiže na 1500 m za oko 59 s, s hendikepom 50 % za oko 60–65 s vožnje.
- Ivan je vozio oko 66 km/h prosječno, što je oko 82 s do 1500 m.
- Uz čekanje od 20 s Djed stiže za oko 85 s.

## 8a. Ciljna linija na stazi
- Layout `BL1_djedmraz` (kopija `lfs-host/BL1_djedmraz.lyt`; na drugom laptopu kopiraj u `D:\LFS\data\layout\`): iscrtkana traka krede preko ceste na 1500 m i čunj sa svake strane. LFS ga sam učita kad se odabere Blackwood (pamti zadnji layout).
- Nova linija (druga staza ili cilj): `node tools/cilj-linija.mjs --admin X --snimi`, pa `--postavi` (opcije `--pomak`, `--sirina`, `--razmak`, `--kreda 4 --dva-reda` za punu dvostruku liniju).
- ⚠️ **Ne šalji `/axload` odmah prije `/restart` usred utrke:** LFS 0.8D se srušio (17.12.). Layout učitavaj samo u izborniku ili ga pusti da se učita sam.
- AXO_CHALK_LINE je ~6 m dug i leži poprijeko (spaja se u punu crtu); AXO_CHALK_LINE2 je ~4 m uzduž ceste (u razmacima daje iscrtkanu traku).

## 9. Zamke (riješene, ali pazi)
- **START dok LFS nije u utrci** (izbornik Single Playera, nije kliknut GO) davao je lažni rezultat "0 m"; sada START javi grešku "Klikni GO".
- **Ljudski auto na stazi blokira AI.** Prije runde ga prebaci u gledatelje (Shift+S ili `/spec`).
- **`limiter.mjs --include-ai` je prepisivao Djedov hendikep.** Sada preskače AI s imenom "Mraz" ili "Santa". **AI za Djeda mora se zvati "Mraz"** (`/ai Mraz`).
- **`IS_MTC` radi samo na hostu.** U Single Playeru limiter šalje lokalnu poruku.
- **Git Bash i `find` u .bat datotekama:** koristi `%SystemRoot%\System32\find.exe`. U Git Bashu za `/naredbe` postavi `MSYS_NO_PATHCONV=1`.
- **Admin lozinka:** ako InSim odmah prekida vezu, lozinka u `lokalno-admin.txt` je kriva, ili datoteka ima više od jednog retka.
- **Imena voditelja na hostu:** "Host password" pušta goste, a InSim treba "Admin password".
- **Prikaz hrvatskih slova:** Windows konzola krivo prikazuje č i ć, ali podaci su ispravni (provjeri s `python -X utf8`).

## 10. Testovi
`npm test` daje 18 prolaza: logika runde, cilj, udarac, poredak, AI Djed, limiter.
