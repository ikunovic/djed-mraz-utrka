# TODO — Djed Mraz utrka (po Ivanovim primjedbama 16.12.)

> Sređeni plan s prijedlozima izvedbe je u [ROADMAP.md](ROADMAP.md). Ovo je radna bilješka.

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
