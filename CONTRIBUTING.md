# Kako doprinijeti (za ljude i AI)

© 2026 roboZebra & Robokacija. Hvala što želiš pomoći!

## Tok rada (dva repoa)
```
osobni (privatni) repo  ──  tools/objavi-javno.ps1  ──►  javni repo  ikunovic/djed-mraz-utrka
        ▲                                                         │
        └────────────  vlasnik prenese prihvaćene PR-ove  ◄───────┘
```
- **Izvor istine je osobni repo vlasnika.** Javni repo je njegova očišćena kopija: bez lozinki, rezultata djece i privatne povijesti.
- **Objava:** vlasnik pokrene `tools/objavi-javno.ps1`. Skripta kopira datoteke koje git prati, zamijeni tajne zamjenskim tekstom, provjeri da nema lozinki i e-mailova, pa napravi commit i push na javni repo.
- **Doprinosi drugih:** fork javnog repoa, grana, pull request. Vlasnik pregleda PR, spoji ga na javnom i prenese promjenu u osobni repo, da je sljedeća objava ne prebriše.

## Prije nego otvoriš PR
1. Pročitaj [START-OVDJE.md](START-OVDJE.md) i [ROADMAP.md](ROADMAP.md). Uzmi stavku iz roadmapa ili otvori issue s prijedlogom.
2. `npm install`, pa `npm test`. Svi testovi moraju proći. Za novu logiku dodaj test u `test/run-tests.mjs`.
3. Ako mijenjaš vožnju ili težinu, napiši što si izmjerio (vrijeme Djeda, vrijeme djeteta, postavke) u `ISPITIVANJE-rezultati.md`.
4. Ako mijenjaš sučelje, priloži snimku zaslona (igra, TV ili mobitel).

## Pravila
- **Djeca:** samo nadimci. Nikad puna imena, kontakti ni fotografije djece.
- **Tajne:** nikad lozinke, ključeve ni tokene u kod, issue ili PR. Lokalne tajne su u `lokalno-*.txt` (u `.gitignore`).
- **Tuđi sadržaj:** bez tuđih logotipa, marki i modela (pravila lfs.net). Model saonica mora ostati vlastiti rad (`model/make_sleigh.py`).
- **LFS:** treba licencu S3 za mod. Mod se dijeli samo preko lfs.net, nikad kao arhiva u repou.
- **Jezik:** dokumentacija i sučelje su na hrvatskom. Prijevod je dobrodošao kao dodatak, ne kao zamjena.

## Licenca doprinosa
Slanjem PR-a pristaješ da roboZebra i Robokacija smiju tvoj doprinos koristiti, mijenjati i objavljivati u ovom projektu (vidi [LICENSE](LICENSE)).
