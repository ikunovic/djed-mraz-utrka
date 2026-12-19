# TODO — Djed Mraz utrka (po Ivanovim primjedbama 16.12.)

> Sređeni plan s prijedlozima izvedbe je u [ROADMAP.md](ROADMAP.md). Ovo je radna bilješka.

## 🔴 DAN D, subota 19.12. (Ivan, jutro): napraviti DOMA prije polaska (~8:30), na Ivanovom laptopu
Ericsson utrka je danas 10-14 h. Napraviti redom, svaku stavku probati jednom vožnjom pa commit:
1. [ ] **Mjenjač:** auto ne smije ostati samo u 1. brzini. Provjeriti `assist.json` (`gearbox` po profilu) i postavke u LFS-u; za djecu automatski mjenjač koji stvarno mijenja brzine.
2. [ ] **Maknuti ograničenje od 90 km/h.** Limiter (`limiter-config.json`, razina 2 "do 90 km/h") za utrku ne smije kočiti; ako se pokreće `npm run limiter` / `pokreni-ogranicenje.bat`, ili ga ne pokretati ili staviti razinu `off`. Provjeriti da ni `intake_restriction_pct` u `config.json` ne guši previše.
3. [ ] **Djed Mraz kreće samo 5 s kasnije** (sada `race.santa_delay_s` = 17). Postaviti na 5 i probati.
4. [ ] **Djedov AI po težini** iz izbornika razina: Lakša = beginner AI, Srednja = jači, Teška = najjači. Ako LFS dopušta razinu AI-ja po vozaču (Shift+A / AI skill), vezati je uz `levels` u `config.json`; ako ne, zapisati što se može.
5. [ ] **Ime na ekranu:** čim krene utrka, u igri i na live displayu piše ime djeteta koje vozi. Prije starta live display pokazuje tko je SLJEDEĆI i na kojem laptopu (Mlađi = laptop 1, Stariji = laptop 2), da se dijete pripremi. Web već ima red čekanja po laptopu (operater → "▶ Na stazu" šalje ime laptopu kao naredbu `name`; javni GET vraća `queues` i `labels`), pa lokalni display može čitati isto ili prikazati ime iz naredbe `name` odmah po primitku.
6. [ ] Nakon promjena: `npm test`, jedna probna utrka na svakoj razini, rezultat ukratko u `ISPITIVANJE-rezultati.md`, commit i push.

Na licu mjesta (oko 9 h) Ivan radi update na laptopima postaja (pull + pokretanje); oprema (držač, natpisi, okviri, majice) nije zadatak ovog repoa.

## Saonice (mod "SANTA SLEIGH")
- [x] Pogled iz kokpita: vozač podignut (Driver UP 0,268 m), cesta se vidi; provjereno u 0.8D
- [ ] Boje / tekstura (sada bijelo-sivo); tekstura `sleigh_tex_2048.jpg`
- [ ] Vozač: podignut; još probati posjesti ga prirodnije (Vehicle editor → Steering / Driver)
- [ ] Kaciga u obliku glave Djeda Mraza (brada, kapa)

## Utrka
- [ ] Ograničenje brzine (50 % nije dovoljno za 60/90 km/h)
- [ ] Ciljevi po razini (sada svi 1400 m)
- [ ] Multiplayer host s dva laptopa. Lokalni test mod radi samo u Single Playeru: na hostu se mod dijeli samo preko lfs.net. Prvi mod računa ide na pregled prije objave, a tek onda ga host s "Allow unapproved mods" može koristiti (17.12.: nacrt SANTA SLEIGH 2026 na lfs.net još nije poslan, odgovora nema).
- [ ] Tipke za reset i rikverc na volanu
- [x] Velika vreća s poklonima na stražnjem dijelu saonica: novi model iz Blendera vozi u LFS-u od 17.12. (još siv, boje preko mapiranja u Modelleru)

## Od 17.12. (Ivan)
- [x] Iscrtkana ciljna linija na 1500 m (17.12., layout BL1_djedmraz, tools/cilj-linija.mjs).
- [ ] Mod SANTA SLEIGH 2026: najnoviji LFS Editor, EXPORT for UPLOAD, poslati na pregled (nacrt je spreman, Skin ID 39BABA). Multiplayer sa saonicama tek kad se objavi.
- [ ] Na licu mjesta podesiti `race.santa_delay_s` (sada 20 s) prema tome kako djeca voze.
- [x] Sučelje u igri: vrijeme, cilj, metri, usporedba s Djedom, zadnjih 10 s "Hajmo djedice…", rezultat.
- [x] Pravila: cilj 1500 m, tko prvi, stotinke, 90 s limit, udarac u Djeda = poništeno; START restartira utrku i sat kreće na zeleno.

## Izgled saonica (17.12., Ivan) — ako se stigne večeras/sutra, NAKON tuninga vožnje
1. **Skin iznutra:** nešto božićno u kokpitu, porukice, npr. pisma djece Djedu Mrazu kao da se vide iznutra. → *17.12.: napravljeno u Blenderu (`model/blender`), čeka uvoz u LFS Editor.*
2. **Skin izvana:** božićne boje (crvena, malo bijele i zelene); oblik može podsjećati na sportski auto (Ferrari-stil saonice, bez marki/logotipa — pravilo lfs.net 4.1); efekt snijega ili slično. → *17.12.: napravljeno u Blenderu (`model/blender`), čeka uvoz u LFS Editor.*
3. **Model:** kotače raširiti izvan "šina" (skija) po kojima saonice kao klize; saonice spustiti malo niže da su sportskije (ako model/Editor dopušta). Vjerojatno zadnji update modela. → *17.12.: napravljeno u Blenderu (`model/blender`), čeka uvoz u LFS Editor.*
4. **Vozač:** bez kacige (da se vidi Djed) ili kaciga u Djedovim bojama (+ brada, vidi gore).
5. **Odijelo vozača:** custom boje, ili barem crveno.

## Mini utrka (17.12.) — napravljeno
- [x] Djed je pravi AI ("Mraz"): stoji na startu iza zadnjeg auta `santa_delay_s` (17 s, IS_JRR), pa vozi sam; mjeri se od mjesta gdje krene.
- [x] Grinch i Nikola (AI) voze od starta kao mini utrka; prikazani u igri i na TV-u, ne ulaze na ljestvicu.
- [x] Na kraju: vrijeme djeteta i razlika do Djeda (u sekundama, ili u metrima ako Djed ne stigne do 90 s).
