# Saonice: 3D model (osnova za LFS vehicle mod)

`saonice.obj` + `saonice.mtl`: low-poly saonice, 640 vrhova / 1216 trokuta, materijali: crveno (tijelo), zlatno (klizači i obrub), drvo (pod), tamnocrveno (sjedalo). Dimenzije: oko 3,3 × 1,2 × 1,8 m, X naprijed, Z gore, jedinice metri. Pregled: `saonice-pregled.png`. Generira ga `make_sleigh.py` (Python + numpy; proporcije se mijenjaju na vrhu skripte).

To je samo oblik (mesh). Nije gotov LFS mod: nema teksture (UV), kotača, ovjesa ni fizike.

Datoteke, tablica postavki i redoslijed: **`editor-postavke.md`**. Uz grafički model sada su tu i fizički mesh (`lfs/sleigh_phys.obj`), sjena (`lfs/sleigh_shadow.obj`), UV model (`sleigh_uv.obj`) i tekstura (`sleigh_tex_1024.jpg`).

## Što treba napraviti na Windows računalu s LFS-om (S3)
Datoteka za LFS je **`lfs/sleigh.obj`** (trokuti, Y naprijed, Z gore, normale po plohi, 1216 trokuta; LFS dopušta do 32768 vrhova pri uvozu).
1. Kopiraj `lfs/sleigh.obj` u LFS mapu **`data\obj`**.
2. Pokreni LFS, otvori **Editor**, napravi novo vozilo (ili kreni od postojećeg) i uđi u **Modeller** (tipka **E**).
3. Dolje lijevo klikni **OBJ**, odaberi `sleigh.obj`, OK. (Uvoz zamjenjuje trenutni model; mogu se uvoziti samo geometrija, a UV i materijale treba postaviti u LFS-u.)
4. U Editoru postavi kotače (skriti ih ispod klizača), masu, težište, motor, ovjes i vozača, testiraj na javnoj verziji LFS-a, pa izvezi i učitaj na lfs.net.
5. Skin se zatim radi kao 1024 ili 2048 JPG u `data\skins`.
Službene stranice: [Importing an external model](https://en.lfsmanual.net/wiki/LFS_Editor/Guides/Importing_an_external_model), [LFS Editor / Tutorials](https://en.lfsmanual.net/wiki/LFS_Editor/Tutorials), [Vehicle Mods](https://en.lfsmanual.net/wiki/Vehicle_Mods). LFS koristi metre i jednostrane trokute (provjeri s uključenim back-face cullingom ako se neka ploha ne vidi).
Ograničenja moda: ograničen broj trokuta i veličina tekstura, bez stvarnih imena i logotipa.

## Ako stane vrijeme (plan B)
Ostaviti postojeći auto i napraviti samo **skin** (crvena boja, zlatni obrub, Djed Mraz). Za to treba predložak skina za odabrani auto iz LFS-a.
