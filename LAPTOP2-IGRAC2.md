# Laptop 2 = IGRAČ 2: upute za Claude agenta

Za: Claude Code na **drugom laptopu** stanice. Napisao: Claude s laptopa 1, 17.12.2026.
Event: Ericsson, **19.12.2026.** Laptop 1 je **Igrač 1**, ovaj laptop je **Igrač 2**. (Laptop 0 = Ivanov originalni, na eventu se ne koristi; na njemu je izvorni ključ.) Oba laptopa vode se s jedne web stranice na stagingu, s bilo kojeg uređaja.

> Prvo pročitaj `PRIJENOS-NOVI-LAPTOP.md` (ista mapa). Tamo su postavljanje LFS-a, saonice, AI imena, volan, i **19 grešaka koje ne smiješ ponoviti**. Ovdje je samo ono što je posebno za igrača 2 i za upravljanje s weba.

## 1. Kako to radi
```
mobitel/tablet operatera --HTTPS--> staging.robokacija.hr/apps/ericsson/operator.html
                                          |  api.php (MySQL): naredbe i stanje po stanici
laptop 1 (stanica 1, Igrač 1) <--poll svake 1,5 s, s ključem-->  |
laptop 2 (stanica 2, Igrač 2) <--poll svake 1,5 s, s ključem-->  |
```
- Laptop je iza routera, pa web ne može zvati laptop. Zato **laptop sam pita web** (`server.mjs` → `api.php`, `poll`): javi svoje stanje i povuče naredbe (nadimak, START, Prekini, Sljedeće dijete, Pripremi LFS, razina).
- Svaki laptop vozi **svoj** Single Player: svoj LFS, svoje dijete, svog Djeda Mraza i AI-jeve. Ljestvice obje stanice web spaja u jednu (najbolja vožnja po nadimku).
- Lokalna stranica http://localhost:8080/operator.html i dalje radi (rezerva bez interneta).

| Što | Adresa |
|---|---|
| **Web operater** (oba igrača) | https://staging.robokacija.hr/apps/ericsson/operator.html |
| Javna ljestvica (QR) | https://staging.robokacija.hr/apps/ericsson/ |
| API provjera (mora biti `"version":3`) | https://staging.robokacija.hr/apps/ericsson/api.php?ping |
| Kod (grana, dok Ivan ne prenese na main) | https://github.com/Robokacija/rbkBrainShared/tree/stanica/djed-mraz-laptop2/projekti/djed-mraz-utrka |
| Javni repo igre | https://github.com/ikunovic/djed-mraz-utrka |

## 2. Tko što radi
| Korisnik (čovjek) | Claude |
|---|---|
| Prijava na GitHub u pregledniku (brain je privatan) | Klonira granu, kopira igru, `npm install`, `npm test` |
| Odobri UAC (Git, Node.js) | Postavi LFS po `PRIJENOS-NOVI-LAPTOP.md` |
| Na operater stranici napravi kod za uparivanje i kaže ga Claudeu | `node tools\upari.mjs <kod>`; nikad ne čita naglas, ne ispisuje, ne commita ključ |
| Na mobitelu otvori web operatera i prijavi se tim ključem | Provjeri da se "Igrač 2" javlja kao "laptop spojen" |
| Proba vožnju za volanom | Pokrene pripremu, server i provjere |

## 3. Koraci (posebno za laptop 2)
1. Sve iz `PRIJENOS-NOVI-LAPTOP.md`, koraci 1 do 8 (alati, klon grane, `npm install`, `lokalno-lfs-mapa.txt`, `postavi-laptop.bat`, AI imena i `cfg.txt` s **zatvorenim** LFS-om, volan: **Mjenjač automatski, Kvačilo tipka**).
2. **Napravi `lokalno-traka.txt` s jednim retkom: `2`.** To je sve što ovaj laptop čini Igračem 2:
   - lokalni ljudski auto uvijek ide na traku 2 (nadimak upisan za igrača 2 odmah dobije ovaj auto)
   - kamera prati samo ovaj auto (pogled iz vozačevog sjedala)
   - na webu se javlja kao **stanica 2**
   Provjera: `node server.mjs` ispiše `Upravljanje s weba: stanica 2, ...`. Na lokalnoj stranici uz "Traka 2" piše "(dijete za ovim laptopom)".
3. **Ključ uparivanjem (od 17.12.):** korisnik na mobitelu otvori operater stranicu → "🔗 Upari laptop" → "Napravi kod" i kaže ti 6 brojeva. Ti pokreneš `node tools\upari.mjs <kod>`; skripta sama zapiše `lokalno-web-kljuc.txt` (ne otvaraš ga, ne ispisuješ). Kod vrijedi 10 min i radi jednom. Rezerva: korisnik ručno stavi datoteku s laptopa 0 (Ivanov originalni laptop; na eventu voze laptop 1 i laptop 2).
4. `node tools\provjera.mjs` (ključ mora biti OK), pa `dan-D.bat`.
5. Na webu (mobitel): "Igrač 2" mora pokazati **laptop spojen**, `LFS: ...`, `auto: <ime LFS računa>`.
   Upiši probni nadimak → **Upiši** → **START**. Laptop sam pripremi LFS (~30 s, Single Player, BL1, saonice, AI) i krene odbrojavanje.
   Zatim **Prekini**, pa obriši probni rezultat na lokalnoj stranici (✕) ako je upisan.
6. Ništa ne mijenjaj u `web/ericsson/*` i ne objavljuj na staging: to radi laptop 1 / Ivan (vidi 5.).

## 4. Pazi (naučeno na laptopu 1)
- **Ključ je isti na oba laptopa**, a broj stanice dolazi iz `lokalno-traka.txt`. Ako oba laptopa imaju `1`, oba se javljaju kao Igrač 1 i prepisuju si stanje i ljestvicu.
- Naredba s weba stiže za 1 do 3 s. START s pripremom LFS-a traje ~30 s; web za to vrijeme pokazuje "pripremam LFS…".
- Pri prvom pokretanju laptop ne izvršava stare naredbe s weba (samo nove).
- Ako LFS pokaže "Updated AI path info", priprema ga zatvori Enterom; ako ne, Enter ručno.
- Laptop 1 ima LFS 0.7G, kod je spreman i za 0.8D (`lib/insim-compat.mjs`).
- PowerShell 5.1: `Set-Content -Encoding utf8` piše BOM i krivo čita hrvatska slova. Za tekst koristi Edit alat ili `[IO.File]::WriteAllText(..., UTF8Encoding($false))`.
- Privatni repoi (brain, web) se kloniraju/pushaju iz **terminal taba**, ne iz sandboxanog PowerShell alata.

## 5. Stanje objave na staging (17.12.2026. navečer)
- Kod (API v3, `operator.html`, spajanje ljestvica, utrka uživo za obje stanice) je napravljen i **isproban lokalno** na laptopu 1 (PHP 8.3 + SQLite, testni ključ): prijava, kriva lozinka 403, nadimak s weba, START, odbrojavanje, uživo na javnom API-ju, Prekini, spajanje ljestvica dviju stanica.
- **Na staging se objavljuje pushom na granu `claude/robokacija-landing-handoff-7uh4ci` repoa `ikunovic/robokacija` (mapa `apps/ericsson/`); webhook sam kopira `apps/`.** U trenutku pisanja to još nije bilo napravljeno: provjeri `api.php?ping` → mora biti `"version":3`. Ako je `2`, javi korisniku; web operater tada ne postoji, ali lokalna stranica radi.
- `KEY_SHA256` u `api.php` na stagingu mora ostati isti (hash ključa stanice); u javnom repou piše samo `ZAMIJENI_SHA256_KLJUCA`.

## 6. Kad završiš
Poruka u `rbkBrainShared/inbox/YYYY-MM-DD-djed-mraz-laptop2-igrac2.md` (što radi, što ne, bez tajni i bez imena djece), unos na vrh `LOG.md`, push iz terminal taba. Izmjene koda samo na granu `stanica/...`, ne na `main`.
