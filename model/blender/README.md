# Saonice Djeda Mraza: Blender izvor

Cijeli model gradi skripta `izgradi_saonice.py`, od nule i uvijek jednako. Rezultat je `saonice-djed-mraz.blend`, koji se može dalje uređivati ručno.

![sprijeda](render-sprijeda.png)
![straga](render-straga.png)
![pogled vozača](render-vozac.png)

## Što je u modelu
| Kolekcija | Sadržaj |
|---|---|
| Tijelo | stranice (crvene), pod, prednja i stražnja ploča, sjedalo s naslonom, drvena platforma straga, zlatni klizači (unutar kotača) s nosačima |
| Kotaci | 4 kotača sa žbicama i osovine. **Ne pomicati:** X +0,95 / -1,00 m, Y ±0,72 m, r 0,30 m, kako ih očekuje fizika u LFS Editoru |
| Ukrasi | zlatni rub, zelena traka, natpis DJED MRAZ, bijelo krzno, božikovina, snijeg, 3 pisma djece na unutarnjoj strani prednje ploče |
| Vreca i pokloni | vreća od jute s otvorom, 3 poklona u vreći i 1 na platformi |
| Scena (ne izvozi) | tlo, svjetlo, kamera, samo za render |

## Ponovna izgradnja
```powershell
& "C:\Program Files\Blender Foundation\Blender 4.1\blender.exe" -b -P izgradi_saonice.py -- .
```
Dodaj `--bez-rendera` za brži izvoz. Skripta prepisuje `.blend`, pa ručne izmjene u `.blend` spremi pod drugim imenom ili ih unesi u skriptu.

## Izvoz za LFS
- `saonice-djed-mraz.obj`: cijeli model, oko 23 000 trokuta, LFS osi (X desno, Y naprijed, Z gore), metri.
- `saonice-tijelo.obj` + `saonice-kotaci.obj`: isto, razdvojeno.
- `paleta.png`: "skin" 4×4 boje. Svako lice ima UV na svoju boju, pa tekstura radi u svakom alatu koji čita OBJ s UV-om.
- `.mtl`: iste boje kao Kd, za alate koji ne čitaju teksturu.

**U igri od 17.12.:** novi model vozi u LFS-u (mod `SANTA SLEIGH`), i AI saonice s vrećom. Za sada je **siv**: LFS ne uzima boje ni UV iz OBJ-a, nego samo iz mapiranja napravljenih u Modelleru.

![iza](u-igri-iza.jpg)
![TV kamera](u-igri-tv.jpg)
![kokpit](u-igri-kokpit.jpg)

Kako je uvezeno (LFS Editor 0.8D, ponoviti nakon svake izmjene modela):
1. `saonice-tijelo.obj` kopirati u `C:\LFS_EDITOR\data\obj` (npr. kao `djed_tijelo.obj`).
2. Vehicle editor, **E - Edit Model** (Modeller), dolje lijevo **OBJ**, odabrati datoteku, OK, pa OK na upozorenju o licenci. Uvoz zamijeni cijeli objekt, sa svim LOD-ovima.
3. Gumb **+** desno od `lod1` dodaje lod2, odabrati **lod2** i kliknuti **auto-create collision mesh**. Isto ponoviti za **lod3**. Bez toga Editor javlja "No physics - more than 24 vertices in lowest LOD".
4. **SAVE**, odabrati `sleigh_body` (prepiše stari, kopija je u `C:\LFS_EDITOR\backup-17-12`).
5. Esc natrag u vehicle editor, **TEST mod in LFS**, ime `SANTA SLEIGH`, OK. LFS treba ponovno pokrenuti da učita novi model.

Editor i dalje javlja "points with a bad normal" (oko 2400 točaka, uglavnom tekst i sitni ukrasi). Mod se ipak izveze i vozi.

**Boje (sljedeći korak):** u Modelleru, kartica **map**, napraviti mapiranje na skin teksturu po dijelovima (stranice, rub, vreća, pokloni) i nacrtati skin (`39BABA_...`). Ručno je, pa traje.

## Dalje (ideje)
- vozač bez kacige ili kaciga u Djedovim bojama, crveno odijelo
- više pisama, snijeg kao čestice, sjajniji lak
- niža verzija (LOD) bez natpisa za LFS

Vlastiti rad, bez tuđih modela i logotipa (lfs.net pravilo 2.2). © 2026 roboZebra & Robokacija.

## Boje u igri (17.12. navečer)
Boje idu iz Blendera u LFS preko dodatka **LFS SRE Tools** (byemk/lfs-sre-tools, GPL-3.0), koji traži Blender 4.2+.
Prijenosni Blender 4.2.23 je na Ivanovom računalu u `D:\DOWNLOADS\@LFS-server-ericsson-project\alati\` (dodatak instaliran).
1. `blender-4.2\blender.exe -b saonice-djed-mraz.blend -P izvoz_lfs_sre.py -- C:\LFS_EDITOR\data djed_boja`
   (Auto Setup + Bake Textures "Plain paint colour" + export; svaki materijal postane LFS boja, sitni trokuti se izbace).
2. Editor > Modeller: LOAD `djed_boja`, "+" lod2 i lod3 s "auto-create collision mesh", SAVE kao `sleigh_body`.
3. Vehicle editor > Colours > Body: 160 / 28 / 28 (crvena; lak je "boja 1").
4. TEST mod in LFS kao `SANTA SLEIGH`, restart LFS. Snimke: `u-igri-boja.jpg`.
