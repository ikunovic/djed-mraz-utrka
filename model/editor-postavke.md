# Predložene postavke u LFS Editoru (probne, netestirane)

Ovo je polazna točka, ne provjerena fizika. Nazivi polja u Editoru mogu se malo razlikovati; vrijednosti prilagodi vožnjom. Ciljevi u aplikaciji (`config.json`) računaju s prosječnom brzinom oko 36 / 56 / 76 km/h (900 / 1400 / 1900 m u 90 s), pa auto treba imati najveću brzinu barem oko 100 km/h.

| Što | Prijedlog | Napomena |
|---|---|---|
| Masa praznih saonica | 300 kg | uz vozača bit će oko 370 kg |
| Težište | nisko, malo iza sredine (X oko -0,2 m, Z oko 0,45 m) | stabilnost pri skretanju |
| Kotači (4) | prednji X +0,95 m, stražnji X -1,00 m, Y ±0,72 m, polumjer 0,30 m, širina 0,20 m | stvarni, vidljivi kotači (saonice na kotačima, "tehnički Djed Mraz"); model kotača: `lfs/sleigh_wheels.obj` |
| Gume / podloga | srednja prionjivost, malo manja od običnog auta | realno ponašanje, ne previše klizavo za djecu |
| Pogon | stražnji | |
| Motor | oko 55 kW (75 KS), mekana krivulja | s mjenjačem 3 stupnja ili automatik; ograničenje brzine oko 110 km/h |
| Ovjes | kruti, malo hoda | klizači nemaju amortizere |
| Vozač | središnji, visina oka oko 1,25 m | sjedalo je na X od -1,10 do -0,35 m |
| Ime vozila | SANTA SLEIGH 2026 | bez stvarnih imena marki i logotipa |

## Datoteke za uvoz
- `lfs/sleigh.obj`: cijeli grafički model (LOD1, saonice s kotačima), 1616 trokuta. Ako Editor kotače traži odvojeno: `lfs/sleigh_body.obj` (tijelo, 1200) + `lfs/sleigh_wheels.obj` (četiri kotača s glavčinama, 416 trokuta, već na pravim mjestima).
- `lfs/sleigh_phys.obj`: fizički/kolizijski mesh (4 kutije, 48 trokuta). Za upload na web mod mora imati barem fizički ili kolizijski mesh.
- `lfs/sleigh_shadow.obj`: mesh sjene (jedna tanka ploča, 12 trokuta).
- `sleigh_uv.obj` + `sleigh_tex_2048.jpg` (+ `.png`) + `saonice.mtl`: model s UV i livrejom (atlas 2048 px: ENT, DJEČJI DAN 2026., logotipi roboZebra i Robokacija na bokovima, ENT i logotipi straga) za put preko Blendera i [lfs-sre-tools](https://github.com/byemk/lfs-sre-tools). Pri izravnom uvozu OBJ-a u LFS Modeller UV se ne prenose, pa teksturu treba postaviti u Modelleru.

## Redoslijed
1. Uvezi `sleigh.obj` kao LOD1, `sleigh_phys.obj` kao fizički mesh, `sleigh_shadow.obj` kao sjenu.
2. Postavi kotače, masu i motor iz tablice.
3. Testiraj u igri, namjesti brzinu i držanje.
4. Teksturu preko Modellera ili Blendera (put s UV-om).
5. Izvezi i učitaj na lfs.net (WIP je dovoljan za tvoje laptope).
