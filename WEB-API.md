# Web API javne ljestvice (v2)

Kako stanica (laptop s LFS-om) razgovara s webom. Kod: `web/ericsson/api.php` i `web/ericsson/index.html`.
Na stagingu: repo `ikunovic/robokacija`, grana `claude/robokacija-landing-handoff-7uh4ci`, mapa `apps/ericsson/`.

## Adrese

| Što | Adresa |
|---|---|
| Ljestvica za mobitel (QR) | https://staging.robokacija.hr/apps/ericsson/ |
| API | https://staging.robokacija.hr/apps/ericsson/api.php |
| Provjera da je gore | https://staging.robokacija.hr/apps/ericsson/api.php?ping |
| Lokalno, operater | http://localhost:8080/operator.html (samo na stanici) |
| Lokalno, TV | http://localhost:8080/display.html (samo na stanici) |
| Lokalno, stanje (JSON) | http://localhost:8080/api/state, uživo: http://localhost:8080/events (SSE) |

## Tko šalje, tko čita

```
LFS --InSim--> server.mjs (stanica) --HTTPS POST + ključ--> api.php --MySQL--> tablica ericsson_board
                                                                     <--GET-- index.html (mobiteli, svake 2-10 s)
```

- **Piše samo stanica.** Svaki POST nosi `key`. Na webu je samo njegov sha256 (`KEY_SHA256` u `api.php`).
  Ključ je na stanici u `lokalno-web-kljuc.txt` (nije u gitu). Krivi ključ: `403`.
- **Čitaju svi** (GET), bez ključa. Stranica je `noindex`.
- Šalju se samo **nadimak, metri, vrijeme i je li dijete stiglo prije Djeda**. Ništa drugo.

## Pozivi

### `GET api.php?ping`
Bez baze. `{"ok":true,"api":"ericsson","version":2,"time":"..."}`.

### `GET api.php`
```json
{ "ok": true, "version": 2,
  "board": [ { "name": "Ana", "distance_m": 1500, "time_s": 58.22, "failed": null, "beat_santa": true, "at": "..." } ],
  "finish_m": 1500, "santa_m": 1111, "updated": "2026-12-19 10:42:00",
  "live": null }
```
- `board`: najbolja vožnja po nadimku, najviše 60. Poredak: prvo vrijeme (`time_s`), tko ga nema po metrima.
- `failed`: `null`, `"udarac"` ili `"vrijeme"` (nije stigao u 90 s).
- `live`: stanje runde koja upravo traje, ili `null`. Starije od 15 s se ne vraća (stanica se ugasila ili nema interneta).

### `POST api.php` (ljestvica)
`{"key":"...","board":[...],"finish_m":1500,"santa_m":1111}`. Zamijeni **cijelu** ljestvicu.
Stanica ga šalje nakon svake runde, a ako nema interneta, ponavlja svakih 30 s.
Prazna `board` = brisanje (operater: "Obriši cijelu ljestvicu", pa sljedeća runda).

### `POST api.php` (uživo, od v2)
`{"key":"...","live":{"phase":"running","time_left_s":41,"finish_m":1500,"kids":[{"name":"Ana","distance_m":1012,"finished":false,"failed":null,"time_s":null}],"santa_m":655,"santa_wait_s":null}}`
- Stanica ga šalje svake 2 s dok runda traje (`countdown` ili `running`), a na kraju `{"live":null}`.
- `kids`: najviše 4. `santa_wait_s`: koliko još Djed "puni vreću" na startu, inače `null`.
- Isključi s `"web": { "live": false }` u `config.json`.

## Baza
Tablica `ericsson_board` (sama se napravi): redak `id=1` ljestvica, `id=2` uživo. Pristup bazi je u `db-config.php`
na serveru (izvan repoa). Deploy kopira mapu `apps/`, pa podaci namjerno nisu u datoteci.

## Kako dodati novog klijenta (npr. drugu stanicu ili ekran)
- **Samo čita:** `GET api.php` svakih 2-10 s, prikaži `board` i `live`. Ključ ne treba.
- **Piše:** treba ključ stanice. Od v3 svaki POST nosi `station` (1 ili 2, iz `lokalno-traka.txt`), pa svaka stanica
  zamjenjuje samo svoju ljestvicu, a GET ih spaja (najbolja vožnja po nadimku). `lives` = vožnje uživo svih stanica.

## Upravljanje s weba (v3)
Stranica https://staging.robokacija.hr/apps/ericsson/operator.html (bilo koji uređaj). Prijava: lozinka operatera
(`OP_SHA256` u `api.php`; prazno = isti ključ kao stanica).
- Operater: `POST {op, stations:1}` → stanje obje stanice (`online` ako se laptop javio u zadnjih 8 s).
  `POST {op, cmd:{station, action:"name"|"start"|"stop"|"new"|"prepare"|"level", name?, level?}}` → red naredbi (zadnjih 20).
- Laptop: `POST {key, station, poll:{ack, state}}` svake 1,5 s → spremi stanje, vrati naredbe s `seq > ack`.
  `ack:-1` (laptop tek upaljen) ne vraća stare naredbe. Isključi s `"web": { "remote": false }`.
- Retci tablice: 1/2 stari (v2), 10+N ljestvica, 20+N uživo, 30+N naredbe, 40+N stanje laptopa N.
- Lokalni test bez staginga: PHP + SQLite (`ERICSSON_DB_CONFIG` → datoteka s `$DB_DSN = "sqlite:..."`), `php -S`, server s
  `--web-url http://127.0.0.1:8090/apps/ericsson/api.php --web-key-file <testni ključ>`.

## Na produkciju
Staging ide na `prijava.robokacija.hr` samo kroz `promote.php` (vidi CLAUDE.md u `ikunovic/robokacija`).
Tada promijeni `web.url` u `config.json` i QR kod (`qr/`).

## Dodano 18.12.2026. (objavljeno na staging)
- **Uparivanje laptopa:** operater `{op, pair:1}` → kod od 6 brojeva (10 min, jednom, najviše 5 pokušaja); laptop `{pair:"123456"}` (bez `key`) → `{ok, key}`. Alat: `node tools/upari.mjs <kod>` zapiše `lokalno-web-kljuc.txt`.
- **Red čekanja po stanici:** operater `{op, queue:{station, action, name?, idx?}}`, `action` = `add` (više imena odvojenih zarezom) | `remove` | `up` | `clear` | `take` (to dijete ide na stazu = naredba `name` laptopu). `{op, stations:1}` vraća i `queue` za svaku stanicu. Javni GET vraća `queues` (prvih 5 nadimaka po stanici), a zaslon (`index.html`) pokazuje "⏭ Sljedeći na redu".
- Na operater stranici "Sljedeće dijete" sam upiše prvog iz reda na stazu.
