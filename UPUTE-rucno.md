# Djed Mraz utrka — ručne upute (bez AI-a)

> **Stanje 19.12.2026. (vrijedi ispred starijeg teksta ispod):** nema granice brzine, svi ljudski auti stalno na 50 % snage; Djed kreće u isto vrijeme kao svi (zadnji na startu); težina mijenja samo jačinu Djedovog auta. Update laptopa: [UPDATE-LAPTOPA.md](UPDATE-LAPTOPA.md).


Ovo su upute za ono što radi čovjek na laptopu. Pisane su opisno, korak po korak. Slike su u Drive mapi "slike".

## Prije eventa (dan ranije)

1. **Ažuriraj LFS.** Pokreni Live for Speed. Ako ponudi novu verziju, prihvati i pričekaj. Svi laptopi moraju imati istu verziju (sada 0.8D).
2. **Provjeri licencu.** U glavnom izborniku gore mora pisati prijavljeni račun sa S3 licencom.
3. **Lozinka za aplikaciju.** U mapi `djed-mraz-utrka` desni klik → Otvori PowerShell, pa upiši:
   `Read-Host "Admin lozinka hosta" | Set-Content -Encoding ascii lokalno-admin.txt`
   Upiši admin lozinku i pritisni Enter. Za Single Player to je "Game Admin" lozinka iz LFS postavki. Lozinku nikome ne šalji.
4. **Drugi laptop.** Kopiraj cijelu mapu `djed-mraz-utrka` USB-om, zajedno s `lokalno-web-kljuc.txt`, i ponovi korak 3.
5. **Ispiši QR plakat** `qr/ljestvica-plakat-A4.pdf`.

## Pokretanje na stanici

1. Dvoklik na **"Djed Mraz TEST"** (ili `dan-D.bat`) na radnoj površini. Otvori se LFS, dva crna prozora (ne zatvaraj ih!) i dvije stranice u pregledniku: **Operater** i **TV**.
2. TV stranicu prebaci na veliki ekran (F11 za cijeli ekran).
3. **U LFS-u:** Single Player → odaberi auto **SANTA SLEIGH** (Garage) → stazu Blackwood GP → **add AI driver** tri puta: **Mraz** (Djed), **Grinch** i **Nikola**. Imena moraju biti točno takva. Zatim pritisni **join race**, pa GO.
   *Slika: LFS Single Player ekran sa saonicama i gumbom "add AI driver".*
4. Na stazi na 1500 m je **iscrtkana bijela ciljna traka s dva čunja** (layout `BL1_djedmraz` se učita sam). Ako je nema: u izborniku (prije GO) otvori chat (T) i upiši `/axload djedmraz`.
5. Kad si na stazi, provjeri da u gornjem lijevom kutu piše "InSim - TCP: Djed Mraz utrka". Ako ne piše, otvori chat tipkom **T** i upiši `/insim 29999`.

## Jedna vožnja

1. Dijete sjedne za volan. Na **Operater** stranici upiši **nadimak** (samo nadimak, nikad puno ime) i odaberi auto.
2. Odaberi razinu (lakša, srednja, teža).
3. Klikni **START**. Igra sama restartira utrku, auti stanu na start i pale se svjetla. Sat kreće tek na **zeleno**.
4. **Pravila za dijete:**
   - **Vozi do 1500 m prije Djeda Mraza.** Na ekranu igre gore piše vrijeme, cilj i metri, a na TV-u traka s Djedom.
   - **Djed prvo puni vreću na startu** (stoji iza svih), pa kreće oko 17 s kasnije. Grinch i Nikola voze s djetetom od starta.
   - **Ne zabij se u Djeda!** Jači udarac znači da vožnja ne vrijedi.
   - **Imaš 90 sekundi.** Ako ne stigneš, piše koliko si metara odvezao, ali vremena nema.
5. **Na kraju:**
   - Igra i TV napišu rezultat.
   - Pobjednik ide na ljestvicu "Najbrži do 1500 m" s vremenom na stotinke.
   - Ostali idu na popis "Nisu stigli", a poruka kaže "Stani na kraj reda pa pokušaj opet!".
   *Slika: ekran igre s vremenom, ciljem i porukom.*
6. Na Operater stranici klikni **Nova runda** za sljedeće dijete.

## Česti problemi

| Problem | Rješenje |
|---|---|
| AI auti stoje, nitko ne vozi | Tvoj auto stoji na stazi i blokira ih. Pritisni **Shift+S** (gledatelj) ili u chat upiši `/spec`. |
| Na TV-u piše "LFS nije spojen" | U LFS chat upiši `/insim 29999`. Ako opet ne radi, ponovno upiši lozinku (korak 3 gore). |
| Djed je prebrz ili prespor | U `config.json` promijeni `race.santa_delay_s` (veće = lakše), pa zatvori i ponovno otvori crni prozor `server`. |
| Nema saonica u popisu auta | Odaberi drugi auto (npr. UF 1000). Aplikacija radi s bilo kojim autom. |
| Ljestvica na mobitelu se ne mijenja | Provjeri internet na laptopu. Aplikacija sama ponovno šalje svakih 30 s. |

## Prije otvaranja eventa
- **Obriši probne rezultate:** na Operater stranici obriši ljestvicu (potvrdi s DA). Sljedeća runda obriše i javnu ljestvicu.
- **Provjeri jednu probnu vožnju do kraja**, pa ponovno obriši ljestvicu.

## Multiplayer (dva laptopa na istoj stazi)
Za sada **ne radi sa saonicama**, dok se mod ne objavi na lfs.net. Do tada svaki laptop vozi svoj Single Player.

Kad mod bude objavljen:
1. Prvi laptop: Multiplayer → **Start new host**. Odaberi vidljivost **hidden**, uključi Allow vehicle mods i Allow unapproved mods, i postavi Host i Admin lozinku.
2. Drugi laptop: Multiplayer → **Join specific host**, upiši ime hosta i Host lozinku.
