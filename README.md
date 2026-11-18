# Přírodní koupání v Česku – katalog přírodních koupališť (prirodni-koupaliste.cz)

Statický web generovaný z oficiálních dat MZ ČR. Bez závislostí, stačí Node.js.

```
npm run data     # stáhne aktuální data z MZ ČR do data/raw/ (cca 20 s)
npm run dev      # sestaví web do /dist a spustí náhled na http://localhost:4321
npm run build    # jen sestavení
```

## Zdroj dat
Veřejná ArcGIS služba Ministerstva zdravotnictví (stejný zdroj jako portál koupaci-vody.cz):
`https://geoportal.mzcr.cz/server/rest/services/VerejneAplikace/KoupaciVody_View/MapServer`
- vrstva 0 `bathingPlace` – 311 sledovaných míst (název, typ, kraj, okres, provozovatel, GPS, poslední hodnocení)
- tabulka 1 `evaluations` – ~42 000 hodnocení od roku 2004 (ID místa, datum, výsledek 0–5)

Zpracování (`src/data.mjs`):
- vynechává „betonové nádrže“ (umělá koupaliště) → zůstává 238 přírodních odběrových bodů
- body stejného okresu blíž než 500 m slučuje do jednoho místa → 212 míst
- typ vody (přehrada, rybník, lom…) odhaduje z názvu
- „Čistá za 5 let“ = podíl rozborů ve stupni 1–2 za posledních 5 sezón (min. 10 rozborů)

Ve zdroji **nejsou**: teplota vody, samostatný údaj o sinicích, vybavení (pole existují, ale jsou prázdná).

## Další místa mimo data MZ – `data/dalsi-mista.json`
Místa z webů KHS (kvalitu měří provozovatel), ze sdílené mapy Mapy.com (hygienici nesledují) a ze starších
seznamů MZ. Zatím 9 míst; GPS dohledány v OpenStreetMap – ověřit. Build hlídá duplicity s oficiálními daty.
Porovnání zdrojů (11/2026): seznamy MZ 2023 a 2026 (189 kódů) i weby KHS Vysočina, JMK, Pardubice a Ústí
se s daty ArcGIS MZ překrývají téměř úplně – nová místa jsou jen ta v tomto souboru.

## Fotky – `data/fotky.json`
```
npm run fotky            # dohledá fotky chybějícím místům (Wikimedia Commons, hledání podle GPS)
npm run fotky -- --force # přehledá všechna místa
```
Výběr podle názvu souboru (musí obsahovat vodu, vyřazuje sochy, kostely, zimu, vypuštěné nádrže…).
Ruční volba v `doplnky.json`: `"photo": "File:Název.jpg"` nebo `"photo": false`. Autoři a licence jsou
na stránce `/autori-fotek/` a v popisku fotky na detailu (licence CC BY-SA vyžadují uvedení autora).

## Redakční doplňky – `data/doplnky.json`
Klíč = oficiální ID odběrového bodu (stabilní). Lze přepsat název, typ a doplnit popis, vstupné, psa,
vybavení, MHD, parkování… Dokud `"overeno": false`, web zobrazuje štítek „čeká na ověření“.
Současných 23 záznamů pochází z prvního prototypu a **je potřeba je ověřit**.

## URL struktura (SEO)
- `/` – hledání, mapa + filtry, stav vody v ČR, kraje, typy, FAQ
- `/kraj/{kraj}/` a `/kraj/{kraj}/{okres}/` – statistiky, mapa, seznam, FAQ
- `/koupaliste/{slug}/` – detail: kvalita vody, odběrová místa, historie sezóny a 5 let, počasí, info, cesta, FAQ, okolí
- `/typ/{typ}/`, `/kvalita-vody/`, `sitemap.xml`, schema.org (TouristAttraction, BreadcrumbList, FAQPage)

## Nasazení – Cloudflare Pages (prirodni-koupaliste.cz)
1. Projekt nahrát do (soukromého) repozitáře na GitHubu, větev `main`.
2. Cloudflare → Workers & Pages → Create → Pages → Connect to Git → vybrat repozitář.
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variables: `MAPY_API_KEY` = klíč z developer.mapy.com (Node verze se bere z `.node-version`)
3. V projektu Pages → Custom domains → přidat `prirodni-koupaliste.cz` a `www.prirodni-koupaliste.cz`.
4. V Mapy.com konzoli omezit API klíč na doménu prirodni-koupaliste.cz (klíč je v kódu stránky veřejný).

Každý push do `main` = nové sestavení webu. Workflow `.github/workflows/aktualizace-dat.yml` stahuje data
MZ ČR (květen–září denně, jinak každé pondělí), commitne změny v `data/` a tím spustí nové sestavení.
Ručně ho lze spustit na GitHubu v záložce Actions → Aktualizace dat → Run workflow.

Mapa: s klíčem `MAPY_API_KEY` používá dlaždice Mapy.com (s povinným logem a atribucí), bez klíče
(lokální vývoj) veřejné dlaždice OSM.

## Výkon
- Stránky s mapou mají v HTML jen prvních 24 karet; data všech míst jsou v `/data/mista.json` (generuje build)
  a karty se dočítají v prohlížeči (tlačítko „Zobrazit další“ + automaticky při scrollování).
- Písma (Fraunces, Inter) a Leaflet jsou v `assets/fonts` a `assets/vendor` – žádné externí CDN ani Google Fonts.
- `dist/_headers` nastaví roční cache pro soubory s otiskem verze (`?v=…`).
- Okresy s jediným místem mají `noindex, follow` a nejsou v sitemap (tenký obsah).

## Zbývá doplnit
- Kontaktní e-mail je v `src/lib.mjs` (`SITE.email`)
- Ověřit redakční doplňky a GPS míst z `dalsi-mista.json`
