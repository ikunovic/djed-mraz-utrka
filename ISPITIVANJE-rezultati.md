# Ispitivanje s pravim LFS-om: rezultati (16.12.2026., Ivanovo Windows računalo)

Ispitao lokalni AI (Claude) na Ivanovom računalu: LFS 0.8C17, licenca S3, Node v23, GTX 1650 Ti. Svi testovi u **Single Playeru** s AI vozačima ("Rudolf", "Vilenjak") koji glume djecu. Multiplayer host s dva laptopa **nije** ispitan (vidi "Otvoreno").

## Sažetak
| # | Provjera (HANDOFF t. 3) | Rezultat |
|---|---|---|
| 1 | InSim veza, NPL/MCI paketi | ✅ radi, **ali tek s admin lozinkom** (popravljeno, vidi B1) |
| 2 | Jedinica brzine MCI (32768 = 100 m/s) | ✅ točna: brzina iz pomaka položaja / brzina iz paketa = 0,98 (n ≈ 1500 uzoraka) |
| 3 | IS_PLH (ograničenje motora) | ✅ LFS ga prima i primjenjuje (provjereno povratnim TINY_PLH), ❗ ali **50 % nije dovoljno za 60/90 km/h** (vidi B3) |
| 4 | Prefiks `!` kao MSO_PREFIX, UCID domaćina 0 | ✅ `!lvl 1`, `!limit`, `!status`, `!lvl off` rade |
| 5 | Poruke igraču / svima | ✅ "Razina: Mlađi (do 60 km/h)" stiže u chat |
| 6 | Pogled pri startu (IS_SCC) | ✅ na razini 1 kamera prešla na pogled iza auta (samo na računalu s aplikacijom) |
| 7 | Točnost metara | ✅ 30 s runde: 1028 m i 894 m pri ≈123 km/h (XF GTI, krug 1:37 na 3,3 km) – u skladu; duljina kruga: vidi dolje |
| 8 | Reset / rikverc tipke | ⏳ nije provjereno (treba volan na laptopu; tipke su u binarnoj datoteci igrača) |
| – | Runda, TV prikaz, operater, ljestvica | ✅ rade s pravim LFS-om |

## Što je promijenjeno (popravci)
- **B1 Admin lozinka (server.mjs, limiter.mjs):** LFS odmah prekida InSim vezu ako je u `cfg.txt` postavljena admin lozinka hosta (`Game Admin`), a program je ne pošalje. `server.mjs` je uopće nije slao. Sada oba čitaju lozinku redom: `--lfs-admin` / `--admin`, varijabla `LFS_ADMIN`, `config.json`/`limiter-config.json`, pa **`lokalno-admin.txt`** (jedan redak, u `.gitignore`, ne ide u repo). Ako veza pukne odmah nakon spajanja, konzola sada piše da je vjerojatno kriva lozinka.
- **B2 Zastarjeli popis igrača (server.mjs):** nakon povratka u izbornik / nove utrke / restarta aplikacija je i dalje nudila stare aute (koji više ne postoje), pa bi runda mjerila 0 m. Sada se popis osvježava na početku/kraju utrke i svakih 15 s dok se ne vozi; START odbija traku čiji auto više nije na stazi ("Ponovno odaberi auto").
- **Novo za probe:** `--include-ai` (server i limiter: AI vozači se mogu odabrati / ograničiti), `--debug` (limiter ispisuje svaki poslani IS_PLH).
- **Novi alati:** `tools/lfs-cmd.mjs` (stanje LFS-a i slanje naredbi preko InSima), `tools/mci-provjera.mjs` (jedinica brzine, metri po krugu), `tools/plh-provjera.mjs` (koji handicap LFS stvarno drži), `tools/krug-vremena.mjs` (vrijeme i max brzina po krugu).
- **`dan-D.bat`:** jednim dvoklikom pokrene LFS s `/insim=29999` (ako već ne radi), limiter, aplikaciju (`--no-handicap`), TV prikaz u Edge kiosku (cijeli ekran) i operatera; ispiše IP za tablet. Mapa LFS-a: `D:\LFS` ili `lokalno-lfs-mapa.txt`.
- `lfs-host/ericsson-host.txt`: primjer naredbene datoteke za host (vidi "Otvoreno" – ne pokreće host iz naredbenog retka).

## B3: ograničenje brzine – važno za odluku
LFS prima IS_PLH, ali "intake restriction" ima **najviše 50 %**. Izmjereno s razinom 1 (limit 60 km/h), regulator na 50 %:
- XF GTI: na dugoj ravnini Blackwooda AI i dalje dođe do **≈130 km/h**.
- UF 1000 (najsporiji auto): **≈118 km/h**.
Regulator radi kako je zamišljen (u zavojima drži oko 50–70 km/h), ali "tvrdi" limit 60/90 km/h **nije moguć samo preko IS_PLH**. Prijedlozi (Ivan bira):
1. **Mlađi: UF 1000 + automatski mjenjač + stalnih 50 %** (`base_restriction_pct: 50` za razinu 1) i +100–200 kg (`extra_mass_kg`) da sporije ubrzava. Djeca rijetko voze punim gasom pa će u praksi biti sporije nego AI.
2. **Staza s kratkim ravninama** (zavojita konfiguracija ili autocross layout) – brzina prirodno ostaje niska.
3. Kraći prijenos u postavkama auta (setup, Final drive) – nije ispitano, treba GUI.
4. (Ne preporučujem) prisilni reset auta pri prekoračenju (IS_JRR): djeci bi bilo zbunjujuće.

## Mjerenja
- 30 s runda, XF GTI, bez ograničenja: Rudolf 1028 m, Vilenjak 894 m → za 90 s dobar vozač ≈ 3 km. Ciljevi u `config.json` (900 / 1400 / 1900 m) su razumni za djecu uz ograničenje; namjestiti nakon probe s djetetom.
- 30 s runda, UF 1000, razina 1: 497 m (drugi AI se zabio, 3 m – vidi napomenu o layoutu).
- Duljina kruga Blackwood GP (zbrajanjem pomaka kao u aplikaciji): **3314 m**, službeno 3,3 km → odstupanje ispod 1 %. Metri su točni.

## Napomene za dan događanja
- **Očisti autocross layout:** u ovom LFS-u je bio učitan "BL1_monster" (čunjevi/gume na stazi); AI su zapinjali. U LFS chatu: `/axclear`.
- U LFS-u **miš iz vanjskog programa ne radi, tipkovnica radi**; preko InSima naredbe bez parametra rade (`/ready`, `/restart`, `/spec`, `/entry`, `/sp`), a naredbe s parametrom (`/car UF1`, `/ai Ime`) su se ponekad razdvojile – sigurnije ih je tipkati u chat (T).
- Pogled pri startu (IS_SCC) mijenja kameru samo na računalu na kojem radi aplikacija; drugi laptop: LFS Options, View.
- Kad netko ode u garažu/gledatelje, LFS briše njegov handicap; limiter ga ponovno postavi kad auto opet uđe (NPL).

## Otvoreno (treba Ivan / Jakov)
1. **Multiplayer host s dva laptopa nije ispitan.** Pokretanje hosta iz naredbenog retka (`LFS.exe /cfg=...` s `/dedicated=no` ili `yes`) na ovom računalu nije pokrenulo host (ostaje na izborniku; `/insim=29999` se ipak otvori). Ručno: LFS, Multiplayer, Start new host, pa u chatu `/insim 29999` (ili pokreni `dan-D.bat`, koji LFS pokrene s otvorenim InSimom). Drugi laptop: Multiplayer, Join (LAN). Na hostu probati `npm start` i limiter s pravim gostom (UCID gosta ≠ 0).
2. **Odluka o ograničenju (B3):** UF 1000 + 50 % za mlađe? Druga staza?
3. **Tipke** reset (Shift+R?) i rikverc na volanu: provjeriti na laptopima 05 i 11, zapisati u `assist.json`, pa `node tools/build-kartice.mjs`.
4. Admin lozinka hosta na laptopu 05: upisati u `lokalno-admin.txt` (ne u repo).

## Dopuna 16.12. kasno (po Ivanovoj uputi: "pusti detalje")
- Cilj je privremeno **isti za sve razine: 1400 m** (`config.json`), tuniramo kasnije.
- Autocross layout očišćen (`/axclear`), staza Blackwood GP bez prepreka.
- **Saonice u LFS:** OBJ datoteke iz `model/lfs/` (+ `sleigh_uv.obj`, `sleigh_tex_2048.jpg`) kopirane u `C:\LFS_EDITOR\data\obj`. LFS Editor 0.7C je instaliran, ali **zaključan** ("Unlock editors" traži prijavu na lfs.net, to mora Ivan sam). Uz to, klikovi mišem iz vanjskog programa ne prolaze ni u LFS-u ni u Editoru, pa izradu moda (Modeller, OBJ uvoz, kotači, fizika) treba napraviti netko za računalom po `model/editor-postavke.md`. Za korištenje u igri mod treba učitati na lfs.net (WIP).
- **Zaobilazni put za miš:** `tools/lfs-klik.ps1` šalje klik kao Windows poruku (PostMessage) izravno LFS/Editor prozoru, a koordinate zadaješ kao udio prozora. Provjereno u LFS Editoru: klik prolazi. Primjer: `powershell -ExecutionPolicy Bypass -File tools\lfs-klik.ps1 -Title "LFS Editor" -X 0.9 -Y 0.5 -Method post`.
- Editor traži otključavanje (korisničko ime i lozinka za lfs.net): to upisuje Ivan sam, AI ne unosi lozinke.

## 17.12. — saonice i Djed Mraz kao AI auto
- Mod "SANTA SLEIGH" radi u Single Playeru (LFS 0.8C17). Fizika prolazi nakon kolizijskog mesha u LOD2/LOD3. Vozač podignut (Driver UP 0,268 m).
- Djed Mraz je pravi AI auto: aplikacija uzima slobodnog bota (prednost ime s "Mraz"/"Santa"), TV i ljestvica mjere prema njegovim metrima. Bez bota ostaje virtualni Djed s ciljem iz config.json. Provjereno rundom: Djed 876 m, AI vozač 883 m.
- Upozorenje o brzini u Single Playeru ide kao lokalna poruka (prije: "IS_MTC only for multiplayer hosts").
- Pokretanje: `TEST.bat` (prečac "Djed Mraz TEST" na radnoj površini). U LFS-u treba dodati AI vozača za Djeda.
- Multiplayer (17.12.): LFS ažuriran na 0.8C18 (drugi laptop mora na istu verziju). Klik mišem usred LFS izbornika skripta ne pogađa (LFS skalira pomake), pa host pokreće čovjek. Prema dokumentaciji mod se online dijeli preko lfs.net; radi li lokalni test mod na hostu nije provjereno.
- LFS 0.8D (17.12.): saonice se učitavaju i voze, aplikacija i InSim rade; runda Djed (AI "Mraz") 710 m, AI vozač 717 m. Ako je LFS pokrenut bez /insim, u chatu upisati /insim 29999.

## 17.12.2026. jutro: prava runda + javna ljestvica + mod
- **Prava runda protiv AI Djeda (SP, BL1, saonice):** "Proba" (AI) 2403 m, Djed Mraz (AI "Mraz") 2415 m u 90 s, Djed pobijedio za 12 m. Metri rastu glatko, TV i operater prikazuju točno.
- **Zamka:** ljudski auto ostavljen na stazi blokira AI vozače (svi su stali). Prije runde svoj auto prebaci u gledatelje (`/spec` ili Shift+S).
- **Javna ljestvica:** https://staging.robokacija.hr/apps/ericsson/ (repo `ikunovic/robokacija`, grana staginga). `server.mjs` nakon svake runde šalje ljestvicu (najbolja vožnja po nadimku) na `apps/ericsson/api.php`; bez interneta ponavlja svakih 30 s. Ključ samo u `lokalno-web-kljuc.txt` (nije u gitu); `--no-web` isključuje slanje. Provjereno: rezultat se pojavi za ~2 s.
- **QR kod:** `qr/ljestvica-qr.svg|png`, plakat za ispis `qr/ljestvica-plakat-A4.pdf`; mali QR i u kutu TV prikaza.
- **Mod na lfs.net:** prijava SANTA SLEIGH 2026 (Skin ID 39BABA) ispunjena i spremljena kao nacrt, ali NIJE poslana: lfs.net odbija .veh iz Editora 0.7C ("Invalid file revision version (6)"). Treba najnoviji LFS Editor pa ponovni izvoz.
- Stari probni rezultati spremljeni u `data/rezultati-proba-16-12.json`; `data/rezultati.json` sad ima samo probnu rundu (obrisati prije eventa: operater → obriši ljestvicu).

## 17.12.2026. prijepodne: nova pravila i sučelje u igri
- Cilj 1500 m tko prvi (stotinke), limit 90 s, udarac u Djeda >= 3 m/s poništava (IS_CON), START = `/restart` + sat kreće kad se auti pokrenu na zeleno (provjereno: čekao ~6 s svjetla).
- Hendikep AI-a (50 % snage + 200 kg) gotovo ne usporava Djeda (zavoji ga ograničavaju); zato `santa_delay_s` 20 s ("puni vreću").
- Završna runda: Vilenjak (AI) 58,49 s, Ericsson (Ivan) 64,70 s, oba prije Djeda (Djed 1111 m kad su oba stigla). Web ljestvica prikazuje stotinke.
- Limiter je s `--include-ai` prepisivao Djedov hendikep: sada preskače AI s imenom Mraz/Santa.
- Sažetak i ručne upute: `PRIRUCNIK-postavljanje.md`, `UPUTE-rucno.md`, slike u `slike/`; sve i u Google Drive mapi "Djed Mraz utrka – LFS (Ericsson 19.12.2026.)".
