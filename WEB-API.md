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
- **Piše:** treba ključ stanice. Pazi: POST ljestvice **zamjenjuje** sve, pa dvije stanice ne smiju slati svaka svoju
  ljestvicu. Za dvije stanice treba prvo dodati polje `station` i spajati na serveru (nije napravljeno).

## Na produkciju
Staging ide na `prijava.robokacija.hr` samo kroz `promote.php` (vidi CLAUDE.md u `ikunovic/robokacija`).
Tada promijeni `web.url` u `config.json` i QR kod (`qr/`).
