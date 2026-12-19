# Objava na staging: Ericsson "Utrka s Djedom Mrazom", API v3 + web operater

Za: Claude agent koji ima pravo pisanja u `ikunovic/robokacija` (Ivanov laptop / glavni brain). Napisao: Claude s laptopa 1 stanice, 17.12.2026.
Event: **19.12.2026.** Cilj: operater upravlja oba laptopa (Igrač 1, Igrač 2) s web stranice na stagingu, s bilo kojeg uređaja.

> Objavi samo na **staging**. Ne diraj `main` / produkciju (`promote.php`) bez Ivanova odobrenja.

## 1. Što se objavljuje (3 datoteke)
| Izvor (rbkBrainShared, grana `stanica/djed-mraz-laptop2`) | Cilj (ikunovic/robokacija, grana `claude/robokacija-landing-handoff-7uh4ci`) | Što |
|---|---|---|
| `projekti/djed-mraz-utrka/web/ericsson/api.php` | `apps/ericsson/api.php` | API v3 (zamjena) |
| `projekti/djed-mraz-utrka/web/ericsson/index.html` | `apps/ericsson/index.html` | javna ljestvica: vožnje uživo obje stanice (zamjena) |
| `projekti/djed-mraz-utrka/web/ericsson/operator.html` | `apps/ericsson/operator.html` | **nova** web stranica operatera |

Izvor: https://github.com/Robokacija/rbkBrainShared/tree/stanica/djed-mraz-laptop2/projekti/djed-mraz-utrka/web/ericsson
Nakon objave: https://staging.robokacija.hr/apps/ericsson/operator.html

## 2. Što je novo u API-ju (v3), ukratko
- **Dvije stanice:** svaki POST laptopa nosi `station` (1 ili 2). Svaka stanica zamjenjuje samo svoju ljestvicu (redak `10+N`), uživo `20+N`. GET spaja ljestvice (najbolja vožnja po nadimku, bez obzira na velika/mala slova) i vraća `lives` (sve vožnje uživo) uz stari `live`.
- **Upravljanje s weba (relej):** laptop je iza routera, pa ga web ne može zvati.
  - Laptop: `POST {key, station, poll:{ack, state}}` svake 1,5 s → spremi stanje (`40+N`), vrati naredbe s `seq > ack` (`30+N`, zadnjih 20). `ack:-1` = laptop tek upaljen, stare naredbe se ne vraćaju.
  - Operater: `POST {op, stations:1}` → stanje obje stanice (`online` = javio se u zadnjih 8 s). `POST {op, cmd:{station, action, name?, level?}}`, `action` ∈ `name | start | stop | new | prepare | level`.
- **Lozinka operatera:** `OP_SHA256` (prazno = isti ključ kao stanica, sha256 u `KEY_SHA256`). Kriva lozinka: 403 + 0,4 s čekanja.
- **Kompatibilno s v2:** POST bez `station` piše u stare retke 1/2, GET ih i dalje uključuje. Tablica `ericsson_board` ista, samo novi `id`-ovi (TINYINT do 42).
- Sprema se i dalje samo nadimak (najviše 16 znakova, očišćen), metri, vrijeme, je li dijete prestiglo Djeda, i stanje laptopa (LFS spojen, faza, nadimak, metri, razina). Nema imena, kontakata ni tajni.
- Za lokalni test: `ERICSSON_DB_CONFIG` (druga config datoteka) i `$DB_DSN` (SQLite). Na stagingu se to ne koristi: bez tih varijabli ponaša se kao prije (`db-config.php`, MySQL).

## 3. Koraci
1. Kloniraj web repo s dugim putevima (inače "Filename too long" na Windowsu):
   `git -c core.longpaths=true clone --branch claude/robokacija-landing-handoff-7uh4ci https://github.com/ikunovic/robokacija.git`
   Pročitaj njegov `CLAUDE.md` (deploy pravila, `STATUS.md`).
2. **Zapamti postojeći hash ključa** iz trenutnog `apps/ericsson/api.php` (redak `const KEY_SHA256 = '...';`, 64 hex znaka). Ne ispisuj ga u chat ni u dokumente.
3. Kopiraj 3 datoteke iz izvora (tablica u 1.) u `apps/ericsson/`.
4. U novom `apps/ericsson/api.php` zamijeni `'ZAMIJENI_SHA256_KLJUCA'` **istim hashom iz koraka 2.** (Ako ostane placeholder, laptopi dobivaju 403 i web operater ne radi.) `OP_SHA256` ostavi `''` osim ako Ivan ne odluči posebnu lozinku operatera (tada sha256 te lozinke; lozinka ide u password manager).
5. Provjera prije commita:
   - `php -l apps/ericsson/api.php` (ako ima PHP-a)
   - `git diff --stat` = samo te 3 datoteke
   - `git grep -n "ZAMIJENI_SHA256" apps/ericsson` mora biti prazno
6. Commit (npr. `Ericsson: API v3, web operater za dvije stanice`) i push na `claude/robokacija-landing-handoff-7uh4ci`. Webhook (`staging-deploy.php`, `cp -R apps ...`) kopira cijelu mapu `apps/`, pa i novu `operator.html`. Nije potrebno dirati copy liste.
7. Ažuriraj `STATUS.md` tog repoa po njegovom `CLAUDE.md`.

## 4. Provjera nakon objave
| Provjera | Očekivano |
|---|---|
| https://staging.robokacija.hr/apps/ericsson/api.php?ping | `"version":3` (ako je još 2, deploy nije prošao; vidi "one-deploy-lag" u CLAUDE.md web repoa) |
| https://staging.robokacija.hr/apps/ericsson/api.php | `ok:true`, polja `board`, `live`, `lives` |
| https://staging.robokacija.hr/apps/ericsson/ | ljestvica se učita kao prije |
| https://staging.robokacija.hr/apps/ericsson/operator.html | traži lozinku; s ključem stanice pokaže kartice Igrač 1 i Igrač 2 |
| Kriva lozinka na operator.html | "Kriva lozinka." |
| Laptop s ključem (`lokalno-web-kljuc.txt`) i novim `server.mjs` | kartica tog igrača: "laptop spojen", `LFS: ...`, `auto: ...` |

## 5. Ako nešto pođe po zlu
`git revert <commit>` i push na istu granu: vraća v2 (javna ljestvica radi kao prije). Laptopi s novim `server.mjs` tada samo ne vide naredbe s weba; lokalna stranica `http://localhost:8080/operator.html` radi bez weba.

## 6. Što je već isprobano (laptop 1, lokalno)
PHP 8.3 + SQLite, testni ključ, pravi LFS 0.7G:
- `php -l` bez grešaka; `?ping` vraća v3
- prijava ključem radi, kriva lozinka dobije 403
- nadimak "Marta" s weba stigao je na traku 1 i odmah dobio lokalni auto
- START s weba: laptop je pokrenuo odbrojavanje i vožnju; `lives` na javnom API-ju pokazuje vožnju
- Prekini s weba radi
- dvije stanice šalju ljestvice, GET ih spaja (duplikat nadimka zadrži bolju vožnju)
- `npm test` 18/18

**Nije isprobano na pravom stagingu** (MySQL, PHP verzija servera, webhook), jer laptop 1 nema pravo pisanja ni ključ.

## 7. Što još treba za event (nije dio objave)
- `lokalno-web-kljuc.txt` na **oba** laptopa (isti ključ; Ivan, USB ili password manager).
- `lokalno-traka.txt`: laptop 1 = `1`, laptop 2 = `2` (upute za laptop 2: `projekti/djed-mraz-utrka/LAPTOP2-IGRAC2.md`).
- Novi kod laptopa (`server.mjs` itd.) je na istoj grani rbkBrainShared; Ivan ga prenosi u `ikunovic/djed-mraz-utrka` i `main` braina.
- Stabilan internet na eventu (naredba s weba stiže za 1 do 3 s).
