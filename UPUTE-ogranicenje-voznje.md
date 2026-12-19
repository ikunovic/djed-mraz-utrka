# Ograničenje vožnje (serverski dio): upute korak po korak

> **Stanje 19.12.2026. (vrijedi ispred starijeg teksta ispod):** nema granice brzine, svi ljudski auti stalno na 50 % snage; Djed kreće u isto vrijeme kao svi (zadnji na startu); težina mijenja samo jačinu Djedovog auta. Update laptopa: [UPDATE-LAPTOPA.md](UPDATE-LAPTOPA.md).


Što radi: mali program uz tvoj LFS host pazi na brzinu svakog auta i drži je ispod limita razine (mlađi 60, srednji 90, stariji 130 km/h). LFS nema "tvrdi" limit brzine, pa program mjeri brzinu 10 puta u sekundi i podiže ili spušta ograničenje snage motora (InSim paket IS_PLH). Autu koji prelazi limit šalje poruku "Polako! Limit je 90 km/h". Razinu mijenjaš tipkanjem u LFS chatu.

Nisam mogla probati s pravim LFS-om, samo s lažnim (simulacija). Prva stvarna proba je zato dio uputa (korak 6).

## Što ti treba
- Windows računalo s LFS-om (S3) koje je **domaćin (host)** igre.
- Node.js 20 ili noviji: https://nodejs.org (LTS), standardna instalacija.
- Mapa `projekti/djed-mraz-utrka/` s GitHuba na računalu (npr. `C:\djed-mraz-utrka`).

## Koraci
1. **Instaliraj Node.js** (ako ga nemaš). Provjera: otvori "Command Prompt", upiši `node -v`; treba ispisati v20 ili više.
2. **Kopiraj mapu** `djed-mraz-utrka` na računalo, npr. `C:\djed-mraz-utrka`.
3. **Instaliraj pakete:** u Command Promptu `cd C:\djed-mraz-utrka`, pa `npm install` (jednom).
4. **Uključi InSim na LFS hostu:** u LFS-u izaberi Multiplayer, Start new host (ili tvoj dedicated host). U postavkama hosta upiši **InSim port: 29999**. Ako host već radi, u chat hosta upiši `/insim=29999`. (Ako imaš admin lozinku hosta, upiši je u `limiter-config.json` pod `lfs.admin_password`.)
5. **Spoji laptope:** drugi laptop se u LFS-u spoji na isti host (Multiplayer, Join specific host). Obje igrače isprobaj da budu vidljivi u hostu.
6. **Pokreni ograničenje:** u mapi dvaput klikni **`pokreni-ogranicenje.bat`** ili u Command Promptu `npm run limiter`. Treba pisati: "spojeno na LFS 127.0.0.1:29999" i imena igrača.
7. **Prva proba:** vozi autom bez ograničenja do cca 130 km/h, pa u LFS chatu upiši **`!lvl 1`** (i Enter). Treba stići poruka "Razina: Mlađi (do 60 km/h)" i auto bi u nekoliko sekundi trebao pasti na oko 60 km/h. Isprobaj i `!lvl 2`, `!lvl 3`, `!lvl off`, te `!limit 70` (ručni limit) i `!status`.
8. **Ugradi u tijek dana:** kada koristiš cijelu aplikaciju s TV-om (`npm start`), pokreni je s `npm start -- --no-handicap` da se dva programa ne tuku oko iste postavke; ograničenje onda radi samo `limiter`.

## Naredbe u LFS chatu (samo domaćin)
`!lvl 1|2|3|off` razina, `!limit 70` ručni limit u km/h, `!status` stanje svih igrača, `!help`.
Naredbe prihvaća samo domaćin (UCID 0). Drugi igrači ih ne mogu koristiti.

## Podešavanje (`limiter-config.json`)
- `levels`: `max_kmh` i `base_restriction_pct` za svaku razinu.
- `control`: koliko brzo regulator reagira. Ako auto "pumpa" (brzina skače gore-dolje), smanji `max_up_step_pct` i `up_gain` raste (blaže); ako ne stigne pasti na limit, povećaj `max_up_step_pct`.
- `exempt_names`: imena igrača koji nisu ograničeni (npr. tvoj).
- `messages`: tekstovi poruka.

## Ako nešto ne radi
- **"LFS greška" ili ne spaja:** provjeri da je InSim port na hostu 29999 i da host zaista radi prije pokretanja programa.
- **Spaja se, ali auto se ne ograničava:** moguće da host traži admin lozinku za handicap naredbe. Postavi admin lozinku u hostu i u `lfs.admin_password`. (Ovo ne znam sigurno; javi mi što piše u konzoli.)
- **Naredbe ne reagiraju:** upisuješ ih kao domaćin (ne kao gost) i prefiks mora biti `!` (u chatu, ne u konzoli).
- **Brzina ostaje iznad limita:** na nizbrdici ili pri velikoj snazi 50 % ograničenja motora ne mora biti dovoljno; smanji `max_kmh` ili poveći `base_restriction_pct`.

## Probni rad bez LFS-a
Terminal 1: `npm run mock -- --cmd "!lvl 1@40" --cmd "!lvl off@75"` (lažni LFS). Terminal 2: `npm run limiter`. U lažnom LFS-u vidiš brzine i ograničenja (u %), `npm test` pokreće 14 testova.
