# Prijenos: "Utrka s Djedom Mrazom" (LFS) na sljedeći laptop

Za: Claude Code na sljedećem laptopu stanice. Napisao: Claude na drugom laptopu, 17.12.2026.
Event: Ericsson, **19.12.2026.** Cilj: laptop na kojem operater sve vodi s web stranice (START), bez diranja LFS-a.

> **Claude, pročitaj cijelo prije prve naredbe.** Odjeljak "Greške koje sam radio" ti štedi sate.

---

## 1. Linkovi
| Što | Gdje |
|---|---|
| Igra (javni repo) | https://github.com/ikunovic/djed-mraz-utrka |
| Dijeljeni brain (privatni, treba prijava) | https://github.com/Robokacija/rbkBrainShared |
| Igra + mod saonica + upute u brainu | https://github.com/Robokacija/rbkBrainShared/tree/main/projekti/djed-mraz-utrka |
| **Moje izmjene (koristi ovu granu!)** | https://github.com/Robokacija/rbkBrainShared/tree/stanica/djed-mraz-laptop2/projekti/djed-mraz-utrka |
| Upute za laptop | `projekti/djed-mraz-utrka/POSTAVI-LAPTOP.md` u brainu |
| Wiki projekta | https://github.com/Robokacija/rbkBrainShared/blob/main/wiki/projekti/ericsson-2026-djed-mraz-lfs.md |
| Odgovor glavnog braina o saonicama | https://github.com/Robokacija/rbkBrainShared/blob/main/inbox/2026-12-17-odgovor-djed-mraz-saonice.md |
| Web ljestvica (staging) | https://staging.robokacija.hr/apps/ericsson/ |
| Web API (provjera) | https://staging.robokacija.hr/apps/ericsson/api.php?ping |
| Operaterska stranica (lokalno) | http://localhost:8080/operator.html (tablet: http://IP-LAPTOPA:8080/operator.html) |
| LFS download | https://www.lfs.net/downloads |

Staging **admin stranica za igru ne postoji**: sve se vodi s lokalne operaterske stranice. Web je samo ljestvica + API s ključem.

## 2. Tko što radi
| Korisnik (čovjek) | Claude |
|---|---|
| Odobri UAC kod instalacije Gita i Node.js | Instalira Git i Node.js (`winget`) |
| **Prijava na GitHub** u pregledniku (Git Credential Manager), jer je brain privatan | Klonira repoe, kopira datoteke |
| Prijava u LFS (lfs.net račun, licenca S3), ako LFS nije instaliran | Postavi LFS: mod, layout, `cfg.txt`, AI imena |
| Dobije od Ivana **`lokalno-web-kljuc.txt`** (USB / password manager) i stavi u mapu igre | Nikad ne upisuje, ne čita naglas ni ne commita ključ i lozinke |
| Eventualno `lokalno-admin.txt` (admin lozinka hosta, samo za multiplayer) | |
| Odobri Claudeu computer-use za LFS (ako treba gledati zaslon) | Klikove radi skriptom `tools/lfs-klik.ps1` |
| Proba vožnju za volanom | Pokrene pripremu, server, provjere |

Privatnost (pravilo brainа): djeca samo nadimak/inicijali, nikad puno ime; ključevi i lozinke nikad u git, chat ni dokumente.

## 3. Redoslijed (ono što je na kraju radilo)
1. **Alati:** `winget install Git.Git` i `winget install OpenJS.NodeJS.LTS` (čeka UAC). U PowerShellu poslije toga dodaj na Path ručno ako nova sesija ne vidi: `$env:Path = "$env:ProgramFiles\nodejs;$env:ProgramFiles\Git\cmd;" + $env:Path`.
2. **Kloniraj** (dugi putevi!):
   `git -c core.longpaths=true clone https://github.com/Robokacija/rbkBrainShared.git`
   pa `git -C rbkBrainShared switch stanica/djed-mraz-laptop2` (dok Ivan ne prenese izmjene na `main`).
   Igra je u `rbkBrainShared\projekti\djed-mraz-utrka`. Ili javni repo + kopiraj datoteke s grane.
3. `npm install` u mapi igre, `npm test` (mora 18/18).
4. **Gdje je LFS:** pronađi `LFS.exe` (kod mene `C:\LFS`, kod Ivana `D:\LFS`). Upiši putanju u `lokalno-lfs-mapa.txt` (jedan redak). Provjeri verziju u `LFS\deb.log` (0.7G radi; 0.8D je ono na čemu je Ivan testirao).
5. `postavi-laptop.bat` (kopira layout `BL1_djedmraz.lyt`, OBJ-e i mod u `LFS\mods\vehicles\SANTA SLEIGH`, napravi praznu `dds`).
6. **S ZATVORENIM LFS-om:**
   - `node tools\ai-imena.mjs` (upiše Mraz, Grinch, Nikola u `LFS\data\misc\drv.nam`, kopija `.bak`)
   - u `LFS\cfg.txt`: `Selected Car SANTA SLEIGH` i `Mod Filters 00003fff 0f 03 0 0` (prije kopija `cfg.txt`)
7. Pokreni LFS s InSimom: `LFS.exe /insim=29999` (ili u LFS-u `/insim 29999`).
8. `node tools\provjera.mjs` (sve OK osim ključa/admina dok ih nema).
9. `dan-D.bat` (server + limiter), otvori operatersku stranicu, upiši nadimak u traku, **START**. START sam pripremi LFS (Single Player, BL1, ciljna linija, AI, dijete na listu, KRENI) ~30 s.
   Ručno: `PRIPREMI-UTRKU.bat` ili `node tools\pripremi-utrku.mjs [--bez-djeteta]`. Kraj ispisa mora biti `SVE SPREMNO.`
10. Prvi put s novim autom LFS pokaže "Updated AI path info" s OK: skripta ga zatvori Enterom; ako ne, Enter ručno.

## 4. Greške koje sam radio (ne ponavljaj)
1. **"LFS" = Live for Speed, ne Git LFS.**
2. **Krivi repo za brain:** nije `ikunovic/Digital-brain-rbk` ni `phdDigitalBrain`, nego **`Robokacija/rbkBrainShared`**.
3. **Sandboxani PowerShell alat ne vidi GitHub prijavu** (Git Credential Manager). Privatne repoe kloniraj/pushaj iz **terminal taba** (`run_in_terminal`), ne iz PowerShell alata. Prvi pokušaj prijave je bio otkazan; ponovi ga, korisnik se prijavi u pregledniku.
4. **"Filename too long"** kod kloniranja: uvijek `-c core.longpaths=true`.
5. **CRLF:** zamjene preko PowerShell `.Replace()` su tiho promašile na CRLF datotekama. Koristi Edit alat.
6. **`Set-Content` s pozicijskim argumentima** je pisao krivo: uvijek `-Path`/`-Value`, i `-Encoding utf8` ili `[IO.File]::WriteAllLines`.
7. **LFS bez InSima:** ako je LFS pokrenut bez `/insim=29999`, ništa ne radi. Upiši `/insim 29999` u chat LFS-a.
8. **`/sp` radi samo s uvodnog ekrana**; `/axload` samo u izborniku; **`/restart` ne pokreće utrku u Single Playeru** (treba klik KRENI).
9. **Nakon svježeg starta LFS-a SP izbornik nema stazu**: uvijek pošalji `/track BL1`.
10. **"Nepoznati AI vozač"** za `/ai Mraz`: imena moraju biti u `drv.nam`, a to se piše **samo dok je LFS zatvoren** (LFS ga prepiše pri izlasku). Zatvori LFS s `/exit`, ne ubijaj proces.
11. **Klik KRENI** nije radio zbog tri stvari: (a) prozor minimiziran (sad se vraća), (b) krive koordinate (ispravno **X 0.9375, Y 0.963** klijentskog prozora), (c) preko cijelog zaslona radi `-Method rel`, u prozoru `-Method cursor`. Skripta proba oba.
12. **computer-use klik u LFS (DirectX) je odbijen u pozadini**: koristi `tools\lfs-klik.ps1`. Kod ručnog gledanja screenshota koordinate su u okviru screenshota, ne skaliranoj slici (prozor ima ~39 px naslovnu traku).
13. **LFS 0.7G (InSim 9) ruši server i limiter** na startu utrke (IS_REO kraći nego što `node-insim` čeka). Riješeno s `lib/insim-compat.mjs` (na grani). Bez grane: ažuriraj LFS na 0.8D.
14. **Saonice se ne vide u popisu auta** (ni drugi modovi): rješenje je `Selected Car SANTA SLEIGH` u `cfg.txt` uz zatvoren LFS. Ažuriranje na 0.8D nije trebalo. `/car SANTA SLEIGH` preko InSima ne radi. Mapa `dds` prazna je normalna (saonice bijele). LFS 0.7G mod javlja kao `CName XXX`.
15. **`server.mjs` SyntaxError "taken already declared"**: bilo je moje, popravljeno na grani (`used`).
16. **Proba s ljudskim autom koji nitko ne vozi**: Djed odveze 9 m jer ga blokira auto koji stoji. Za probu bez djeteta koristi `--bez-djeteta`.
17. **`TEST.bat` bez stdin-a**: `timeout` puca/visi. Pokreći ga u pravom prozoru, a ubijaj samo procese koje si sam pokrenuo.
18. **Node u novoj sesiji "nije pronađen"** odmah nakon winget instalacije: dodaj Path ručno (korak 1).
19. Pri pushu u brain: **izmjene igre ne idu na `main`** (Ivanova `objavi-shared.ps1` prepisuje mapu igre). Grana `stanica/...` + poruka u `inbox/`.

## 5. Riješeno na laptopu 2 (napravi isto)
- **Mjenjač / 14 000 o/min u 2. stupnju:** uzrok je LFS **Opcije > Kontrole** za volan: **Kvačilo: os** (kvačilo čita lijevu pedalu G25; kad dijete drži nogu na njoj, kvačilo proklizava, motor leti do 14 000, a auto ne ubrzava i mjenjač ne prebacuje). Postavi **Vrsta mjenjača: automatski** i **Kvačilo: tipka**, OK, pa LFS zatvori s `/exit` da spremi (`data\misc\Logitech_G25_Racing_Wheel_USB.con`). AI saonice mijenjaju normalno do 5. (najviše ~12 900 o/min), mod je ispravan.
  Pazi: u izborniku Kontrole redovi su gusti; moj klik je jednom pogodio redak iznad i prebacio mjenjač na "ručni". Nakon klika uvijek provjeri screenshotom.
- **Pogled iz prvog lica:** `assist.json` je za mlađe/srednje imao `start_view: "outside"`. Sad je `cockpit` (i `gearbox: auto`) za sve profile; `pripremi-utrku.mjs` nakon starta pošalje IS_SCC (InGameCam 3) za dijete.
- **TV ljestvica (`public/display.html`):** naslov "Najbrži do … m" brojao se kao 1. mjesto, pa je prvo dijete bilo "2.". Popravljeno CSS-om (`li.hd` bez `counter-increment`). Web ljestvica i sortiranje (server, `api.php`) su bili ispravni.
- Za dijagnostiku mjenjača sam uključio OutGauge u `cfg.txt` (`OutGauge Mode 2`, port 30000, samo localhost). Bezopasno; vrati na `0` kad je LFS zatvoren ako ne treba.

- **Traka ovog laptopa (VAŽNO za laptop 2!):** u mapi igre napravi `lokalno-traka.txt` s brojem **2** (prvi laptop ima 1). START tada ljudski auto ovog računala uvijek stavi na traku 2 (npr. Branimir), a kamera prati samo taj auto. Prije je server slao kameru za svaku traku redom, pa je zadnja (AI na traci 2) "ukrala" pogled. Operaterska stranica uz traku piše "(dijete za ovim laptopom)". Može i `node server.mjs --traka 2`.

## 6. Otvoreno
- Vožnja s pravim djetetom i slanje na staging (treba ključ) nisu probani.

## 6. Kad završiš
- `node tools\provjera.mjs` i `npm test`.
- U brainu: poruka u `inbox/YYYY-MM-DD-djed-mraz-laptopN-....md` (što radi, što ne, bez tajni), unos na vrh `LOG.md`, commit + push na `main` iz terminal taba. Izmjene koda na granu `stanica/djed-mraz-laptopN`.

