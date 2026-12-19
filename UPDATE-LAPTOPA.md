# Update laptopa stanice (točni koraci) — zadnje: 19.12.2026.

Radi na laptopu 1 (stanica 1) i laptopu 2 (stanica 2). Traje ~3 min. Između dvije vožnje, nikad usred runde.

## Koraci
1. Zatvori prozore **"Djed Mraz utrka - server"** i **"Ogranicenje voznje"** (X) i zatvori **LFS**.
2. U mapi `rbkBrainShared` (PowerShell ili Git Bash):
   ```
   git fetch
   git checkout main
   git pull
   ```
   Ako `git checkout main` javi lokalne izmjene: ništa ne briši, javi Ivanu točnu poruku.
3. U `projekti\djed-mraz-utrka` dvoklik **`postavi-laptop.bat`** (kopira novi mod saonica s volanom u LFS).
4. Jednom po laptopu dvoklik **`autostart-ukljuci.bat`** (od sada se stanica sama pokrene pri prijavi u Windows).
5. Provjeri lokalne datoteke (nisu u gitu, ostaju nakon pulla):
   - `lokalno-traka.txt` = `1` na laptopu 1, `2` na laptopu 2
   - `lokalno-web-kljuc.txt` postoji
   - **pravi laptopi NEMAJU `lokalno-test.txt`** (to ima samo testni laptop 0)
6. Dvoklik na prečac **"Djed Mraz utrka"** (`dan-D.bat`). U prozoru servera mora pisati `LFS: spojeno` i `[web] upravljanje s weba spojeno (stanica N)`.
7. `node tools\provjera.mjs` → sve OK. Probna vožnja: u kokpitu se vidi zlatni volan.

## Što je novo u ovom updateu (19.12.)
- **Nema granice brzine.** Staro "Ograničenje vožnje" gušilo je motor na 90 km/h, što se osjećalo kao proklizavanje kvačila.
  Sada su svi ljudski auti stalno na **50 % snage** (intake restriction), na svim težinama.
- **Djed kreće u isto vrijeme kao svi**, samo je zadnji na startu. Nema više čekanja 17 s.
- **Težina mijenja samo Djeda** (jačinu njegovog auta): Lakša = Djed 45 % prigušen, Srednja 30 %, Teža 15 %. Grinch i Nikola su na 50 % kao djeca.
- Novi model saonica (volan, vozač na sjedalu, veća pisma).
- Autostart + aplikacija i ograničenje se sami ponovno pokrenu ako se sruše.
- Zaštita: testni laptop 0 ne smeta pravoj stanici (vidi `POSTAVI-LAPTOP.md`).
