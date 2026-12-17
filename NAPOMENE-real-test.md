# Real test s djecom: napomene i popis (Ericsson 19.12.2026.)

Dva simulatora: **mlađi** (npr. do 8 god.) i **stariji**. Razlikuju se po upravljanju, pomoći na zaslonu i pogledu. U aplikaciji se bira težinom: 1 = mlađi, 2 = srednji, 3 = stariji (`config.json`, `assist.json`).

## Prije testa (edukator i ti)
- [ ] **Isprintati produžetke za pedale** (kocke ili blokovi 6–10 cm, protuklizna podloga, čičak ili dvostrana traka na pedalu). Mlađa djeca teško dosežu pedale. Isprintati rezervne.
- [ ] **Pomaknuti sve:** sjedalo bliže pedalama, volan nagnut niže, monitor/TV na visinu očiju djeteta; jastuk i podmetač za noge. Zalijepiti oznake na pedale (zeleno = gas, crveno = kočnica).
- [ ] **Isprintati kartice** iz `kartice/` (PDF): mlađi, srednji, stariji i stranica za edukatora. Plastificirati i staviti uz zaslon.
- [ ] **Isprintati slike kako ubaciti u brzinu** (kartica za starije i stranica edukatora: R N 1–5, viši i niži stupanj, rikverc).
- [ ] **Mlađi: automatski mjenjač** (LFS Options, Controls, mjenjač), **stariji: ručni**.
- [ ] **Rikverc i reset na laganim tipkama:** preslikati RESET na jednu veliku tipku (npr. velika crvena tipka ili tipka na tipkovnici s naljepnicom) i RIKVERC na veliku tipku (LFS Options, Controls). Napisati u `assist.json` što su stvarne tipke, pa ponovno `node tools/build-kartice.mjs` i ispis.
- [ ] **Početni pogled:** mlađi izvana (iza auta), stariji iznutra (iz auta). Postaviti u LFS Options, View (svaki laptop). Aplikacija pokušava poslati i pogled pri startu (`start_view`), ali to djeluje samo na računalu na kojem radi.
- [ ] **Edukator utreniran:** 15 minuta vježbe na simulatoru prije događanja: namještanje djeteta, mjenjač, rikverc, reset, promjena razine (`!lvl 1|2|3`), "Sljedeće dijete" u operateru, što kad auto zapne.
- [ ] **Ograničenje vožnje** pokrenuto (`pokreni-ogranicenje.bat`), probno u oba profila.

## Tijekom testa: što promatrati
- Doseže li dijete pedale i vidi li ekran?
- Razumije li upute sa zaslona i kartice bez pomoći? Koji korak traži edukatora?
- Koliko traje namještanje (cilj do 1 minute)?
- Trebaju li veći ciljevi, drugačija ograničenja, drugačiji pogled?
- Koliko puta treba reset i rikverc?
Zapiši i vrati meni: što izmijeniti u `assist.json` i `config.json` (ja ažuriram upute i kartice).

## Pomoć u vožnji (asistent)
- **Mlađi:** na zaslonu prije vožnje 8 velikih koraka sa slikama, tijekom vožnje podsjetnik (gas, kočnica, reset).
- **Srednji:** 4 kraća koraka, tijekom vožnje samo reset.
- **Stariji:** 3 kratka koraka (mjenjač, reset, cilj), bez podsjetnika.
