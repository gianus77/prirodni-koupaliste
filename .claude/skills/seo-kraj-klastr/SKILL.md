---
name: seo-kraj-klastr
description: Optimalizace tematického klastru jednoho kraje na webu prirodni-koupaliste.cz – mapa klíčových slov, SEO title, meta description, H1, struktura textu (H2/H3, FAQ), přirozená čeština bez „AI“ stylu, alt texty fotek a interní odkazy. Použij, když uživatel chce optimalizovat kraj, okres nebo detail koupaliště, psát texty pro web nebo řeší SEO obsahu.
---

# SEO optimalizace klastru kraje

Klastr = stránka kraje (pilíř, `/kraj/{kraj}/`) + stránky okresů (`/kraj/{kraj}/{okres}/`) + detaily koupališť
(`/koupaliste/{slug}/`). Cílem je, aby každá stránka cílila na jiný dotaz, texty zněly jako od člověka
a všechna fakta seděla s daty.

Výchozí znalosti: průvodce SEO copywritingem (seoprakticky.cz, 2022 – čísla berte orientačně) doplněný
o pravidla české typografie, české stylistiky a praxe z českého vyhledávání (Google + Seznam).

## 1. Postup (vždy v tomto pořadí)

1. **Data o místech** – vypiš místa kraje z `loadSites()` (`src/data.mjs`): název, typ, okres, poslední kvalita,
   spolehlivost za 5 let, provozovatel, foto, doplňky z `data/doplnky.json`. Nic nevymýšlej.
2. **Klíčová slova od uživatele** – hledanosti z jeho SEO nástroje (Collabim, Marketing Miner, Ahrefs…).
   Bez dat nepiš finální texty; navrhni seznam frází k ověření.
3. **Mapa klíčových slov** – každé frázi přiřaď právě jednu stránku (žádná kanibalizace):
   - pilíř kraje: obecné fráze („koupání v Praze“, „přírodní koupaliště Praha“, „kde se koupat v Praze“)
   - okres: jen pokud má ≥ 2 místa a vlastní hledanost („koupání Praha 5“); okresy s 1 místem mají noindex
   - detail: název místa + modifikátory („Šeberák koupání“, „Šeberák kvalita vody“, „Džbán vstupné“)
4. **SERP a záměr** – zjisti (od uživatele nebo z našeptávače / „Lidé se také ptají“), co hledající chtějí:
   informační záměr → přehled, srovnání, aktuální stav vody, praktické info (vstupné, pes, MHD, parkování).
5. **Návrh obsahu** – metadata + osnova + text + FAQ + alt texty + interní odkazy (formát viz bod 8).
6. **Kontrola** – projdi checklist v bodě 9, teprve pak zapracuj do webu a sestav (`node src/build.mjs`).

## 2. Metadata

| Prvek | Pravidlo |
|---|---|
| **SEO title** | 50–60 znaků (≈ 580 px). Hlavní fráze na začátek. Konkrétní přínos (počet míst, „kvalita vody“, rok jen u sezónních stránek). Značka na konec: `… \| Přírodní koupání`. Každá stránka unikátní. |
| **Meta description** | 130–155 znaků. Fráze + konkrétní fakta (počet míst, jmenovitě 2–3 nejznámější) + výzva („Podívejte se…“, „Zjistěte…“). Žádné vycpávky. |
| **H1** | Jeden na stránku, obsahuje hlavní frázi, ale nekopíruje title doslova (title je pro výsledky hledání, H1 pro čtenáře). Max. ~70 znaků. |
| **URL** | Neměnit u existujících stránek (ztráta pozic). U nových krátké, bez diakritiky, s frází. |

Otázka nebo číslo v titulku zvyšuje proklik, ale jen bez clickbaitu („Kde se koupat v Praze? 8 míst s čistou vodou“).

**Tón metadat (zpětná vazba uživatele):** spisovná, ale konverzační a živá čeština, která láká vyrazit k vodě.
Ne suchý výčet („8 míst ke koupání a kvalita vody“), ale pozvánka s akčním slovesem a situací ze života.
Vzor, který prošel (Praha):
- title: „Přírodní koupaliště Praha: kam se vykoupat, když je vedro“
- description: „Vedro v Praze? Vezměte plavky a vyrazte k vodě. Poradíme, kde je čistá voda, kolik stojí vstup a kde najdete biotopy, pláže i koupání u Prahy.“
Hlavní fráze zůstává na začátku title, vedlejší fráze se přirozeně vpletou do description.

## 3. Struktura textu pilíře kraje

1. **Úvod pod H1 (40–60 slov)** – přímá odpověď na hlavní dotaz (snippet bait): kolik míst, která jsou nejlepší,
   jaká je voda. Žádné „Vítejte“.
2. **H2: Přehled / nejlepší místa** – H3 pro každé místo nebo skupinu (biotopy, nádrže, řeka). 2–4 věty
   s fakty z dat + odkaz na detail.
3. **H2: Kvalita vody a sinice v [kraji]** – co ukazují rozbory (dlouhodobě nejčistší / problémová místa, čísla).
4. **H2 podle záměru** – jen pokud máme data: koupání zdarma, se psem, pro děti, nudistické pláže, MHD.
5. **H2: Časté otázky** – 4–6 otázek z „Lidé se také ptají“ / našeptávače, odpověď 1–3 věty, fakta z dat.
6. **Interní odkazy** – na všechna místa kraje, okresy s ≥ 2 místy, sousední kraje, průvodce kvalitou vody.

Délka: pilíř kraje 500–900 slov textu (kromě karet a mapy), detail 200–400 slov, okres 120–250 slov.
Odstavce max. 3–4 věty, první věta nese hlavní myšlenku. Seznamy tam, kde se něco vyjmenovává.

## 4. Přirozená čeština (ne „AI“)

**Typografie**
- **Žádné pomlčky jako spojka vět** (–, —, ani „ - “). Místo nich čárka, dvojtečka, tečka nebo závorka.
  Spojovník jen uvnitř slov a názvů („Brno-město“). Rozsahy psát slovy nebo „až“ („červen až srpen“).
- České uvozovky „…“, nikdy "…".
- Nezlomitelná mezera (`&nbsp;`) za jednopísmennými předložkami a spojkami (v, k, s, z, o, u, a, i) a mezi
  číslem a jednotkou („21&nbsp;°C“, „8&nbsp;míst“, „5&nbsp;km“).
- Datum „24. 8. 2026“, čas „9.00“ nebo „9:00“ jednotně, procenta „90 %“.
- Vykání, malým písmenem („vás“, „vaše“). Nepoužívat tykání. Tón přesto kamarádský a nadšený (viz 11.4).

**Zakázané obraty a vzorce** (typické pro strojový text)
- „V dnešní době“, „v neposlední řadě“, „je důležité zmínit/poznamenat“, „pojďme se podívat“,
  „ať už jste… nebo…“, „nejen…, ale i…“ (víc než jednou na stránku), „závěrem lze říci“.
- Prázdná přídavná jména: „skrytý klenot“, „ráj pro“, „nezapomenutelný zážitek“, „ideální volba“,
  „malebný“, „unikátní“, „dokonalý“, „perfektní“ – nahradit konkrétním faktem (hloubka, voda, dostupnost).
- Trojice přídavných jmen a výčty po třech jako rytmus („čistá, klidná a malebná“).
- Řečnické otázky na začátku odstavců, vykřičníky, emoji.
- Shrnující věta na konci každého odstavce, která opakuje, co už bylo řečeno.
- Anglicismy, kde existuje české slovo.

**Co dělat místo toho**
- Konkrétní údaje: název zastávky MHD, číslo linky, % vyhovujících rozborů, rok, od kdy se měří.
- Střídat délku vět. Krátká věta po dlouhé. Občas začít větu „A“ nebo „Jenže“, pokud to sedí.
- Psát jako místní: „na Šeberák se dá dojet…“, „v létě bývá plno už dopoledne“ (jen pokud to víme).
- Před odevzdáním si text přečíst nahlas; co by člověk neřekl, přepsat.

## 5. Klíčová slova v textu

- Hlavní fráze: title, H1, první odstavec, alespoň jeden H2, alt textu jedné fotky. Jinak přirozeně.
- Skloňovat (Praha / v Praze / pražská koupaliště). Google i Seznam češtinu skloňují, přesná shoda není nutná.
- Synonyma a související výrazy: koupání v přírodě, přírodní koupaliště, biotop, nádrž, pláž, kvalita vody,
  sinice, rozbory hygieniků, vstupné, MHD. Žádné opakování fráze kvůli hustotě.

## 6. Fotky a alt texty

- Alt popisuje, **co je na fotce**, + název místa, + přirozeně fráze, pokud sedí. 60–125 znaků.
  Příklad: „Pláž a molo na koupališti Šeberák v Praze 4 s rákosím na břehu“.
- Nepsat „obrázek“, „foto“, „fotografie“ na začátek. Nepsat jméno autora do altu (autor je v popisku).
- U ilustrací bez fotky alt prázdný (dekorace).
- Popisek (figcaption) s autorem a licencí ponechat – licence CC BY-SA to vyžaduje.
- Alt texty se ukládají do `data/doplnky.json` u místa jako `"photoAlt"`.

## 7. FAQ, E-E-A-T, aktuálnost

- FAQ z reálných dotazů (našeptávač, „Lidé se také ptají“). Odpověď začíná přímou odpovědí („Ano, …“, „Nejčistší voda je…“).
  FAQ se renderuje i jako schema FAQPage (už je v buildu).
- Důvěryhodnost: u každého faktu o vodě uvést zdroj (KHS / MZ ČR) a datum odběru. Neuvádět ověřená fakta,
  která nemáme – vstupné, psy, otevírací dobu jen z doplňků nebo z webu provozovatele (s odkazem).
- Sezónní aktualizace: před sezónou (květen) a po ní (září) projít texty pilířů, opravit čísla.

## 8. Formát výstupu

Obsah kraje ukládat do `data/obsah/kraje/{kraj}.json` (build ho použije místo šablony):

```json
{
  "title": "…",
  "description": "…",
  "h1": "…",
  "intro": "<p>…</p>",
  "sections": [{ "h2": "…", "html": "<p>…</p><h3>…</h3><p>…</p>" }],
  "faq": [["Otázka?", "Odpověď."]],
  "keywords": { "primary": "…", "secondary": ["…"] },
  "updated": "YYYY-MM-DD"
}
```

**Vizuální bloky** (`sections[].type`, vykresluje `src/components.mjs`). Stránka nemá být jen text pod sebou:
střídat bloky, zigzag sekce měnit stranou (`side: left/right`), vzor viz `data/obsah/kraje/praha.json`.

| type | Použití | Data |
|---|---|---|
| `places` | přehled: tabulka s ukazateli čistoty + karty míst s CTA | `items: [{slug, title, fee, rel?, typeLabel?, text, cta}]`, `note` |
| `zigzag` + `visual.kind: bars` | kvalita vody, graf čistoty | `items: [slug | [slug, krátký popisek]]` |
| `zigzag` + `visual.kind: tickets` | koupání zdarma | `items: [[slug, podtitulek]]` |
| `zigzag` + `visual.kind: features` | pro děti, se psem apod. | `items: [[slug, výhoda, ikona]]` |
| `compare` | biotop vs. přírodní koupaliště | `cols: [{icon, title, text, points[], examples}]` |
| `transit` | MHD | `items: [{slug, title, mode: bus/tram/bike, lines[], text}]` |
| `nearby` | koupání u [města] s kilometrovníkem | `from: {lat,lng}`, `items: [[slug, kde]]` (vzdálenost se počítá) |
| (bez type) | prostý text | `h2`, `html` |

Detaily míst: `data/doplnky.json` (klíč = oficiální ID prvního odběrového bodu). Používaná pole:

| Pole | Význam |
|---|---|
| `displayName` | zobrazovaný název a H1 (adresa stránky se NEMĚNÍ; `name` naopak mění i URL, nepoužívat) |
| `nameLoc` | název v 6. pádě pro otázky („na Hostivařské přehradě“, „v Biotopu Radotín“) |
| `seoTitle`, `seoDescription` | metadata detailu (50–60 / 130–155 znaků) |
| `description` | úvodní odstavec detailu a text karty (2–3 věty s fakty) |
| `photo`, `photoAlt` | ruční volba fotky z Commons (`"File:…"`) a alt text |
| `fee` (null = zdarma; chybí = neznámé), `feeDetail`, `dog` (true/false; chybí = neznámé) | vstupné a psi |
| `hours`, `mhd`, `parking`, `depth`, `bottom`, `entry`, `amenities`, `note`, `web` | praktické údaje |
| `sources` [{nazev, url}], `overeno: true`, `overenoDatum` | zdroje a datum ověření (zobrazí se „Ověřeno …“) |

Po zápisu doplňků spustit `npm run fotky` (stáhne ručně zvolené fotky) a `npm run build`.

## 10. Zkušenosti z Prahy (11/2026)

- **Fotky:** jen volné licence (Wikimedia Commons, Flickr CC). Fotka z cizího webu se nesmí použít ani s uvedením
  zdroje, citace autorské právo nenahrazuje. Kde fotka chybí, navrhnout uživateli požádat provozovatele o svolení.
  Fotky si před výběrem prohlédnout (náhled 500 px) a ověřit, že ukazují správné místo (Motol ≠ Dolní motolský rybník).
- **Fakta ověřovat u provozovatele** (web, ceník, provozní řád), prague.eu / kudyznudy jen jako doplněk.
  Úřední „Profil vod ke koupání“ (PDF na mze.gov.cz) má plochu, hloubku, dno, délku pláže a vybavení,
  čte se nástrojem pdf2rows (pdfjs). Rozpory mezi zdroji vyřešit ve prospěch provozovatele a uvést rok.
- **Staré doplňky z prototypu** (overeno: false) jsou často špatně (Hostivař „zdarma, se psem“). Při práci na kraji
  je vždy přepsat ověřenými údaji.
- **Okres podle hygieniků** se může lišit od městské části (Šeberák = „Praha 12“, ale leží v Kunraticích, Praha 4).
  V textu raději uvádět čtvrť než číslo obvodu.
- **Pomlčky ze šablon** (`src/build.mjs`, `src/lib.mjs`) se propisují na všechny stránky; kontrolovat i vygenerované HTML.
- Sekce „Koupání u [kraj/město]“ s nejbližšími místy ze sousedního kraje (vzdálenost vzdušnou čarou z centra) přináší
  interní odkazy i další dotazy („koupání u Prahy“).
- Otázky do FAQ brát z PAA (Lidé se také ptají) a z AI fan-out (např. otterly.ai), vyřadit nerelevantní (aquaparky, bazény).

## 9. Kontrolní seznam před nasazením

- [ ] Title 50–60 znaků, fráze na začátku, unikátní
- [ ] Description 130–155 znaků, fakta + výzva
- [ ] Jeden H1 s frází, liší se od title
- [ ] H2/H3 v logickém pořadí, žádný přeskok úrovní
- [ ] Žádné „–“, „—“ ani „ - “ v textu (kontrola: `grep -nP " [–—-] " data/obsah`)
- [ ] Žádný zakázaný obrat z bodu 4
- [ ] Všechna čísla a fakta sedí s daty (počet míst, %, data odběrů)
- [ ] Alt texty u všech fotek kraje
- [ ] FAQ 4–6 otázek, odpovědi s fakty
- [ ] Interní odkazy na všechna místa a relevantní okresy, žádné rozbité odkazy
- [ ] Build bez chyb, stránka zkontrolovaná na mobilu

## 11. Detail koupaliště (šablona místa) a rychlý režim

Detaily míst mají vlastní šablonu: `data/obsah/mista/{slug}.json`, vykresluje `src/place.mjs`.
Metadata a slug jsou v `data/doplnky.json` (`seoTitle`, `seoDescription`, `slug`, `oldSlugs`, `photo`, `photoAlt`).
Vzory: `chlumecky-rybnik.json` (volný břeh), `jezero-milada.json`, `jezero-most.json` (velká jezera),
`koupaliste-lhotka.json` a `kamencove-jezero.json` (placený areál s ceníkem a otevírací dobou), `seberak.json` (sinice).

### 11.1 Signály pro Google: primární a sekundární klíčová slova

Z CSV od uživatele vybrat **jedno primární klíčové slovo** (nejvyšší hledanost, odpovídá záměru stránky)
a **4 až 8 sekundárních** (modifikátory: vstupné, ceník, otevírací doba, kemp, ubytování, hloubka, teplota vody,
parkování, se psem, s dětmi, okruh, kvalita vody). Fráze s nízkou hledaností, které jen opakují jiné, sloučit.
Rozložení po stránce:

| Prvek | Klíčové slovo |
|---|---|
| URL | primární, bez diakritiky (`/koupaliste/jezero-matylda/`) |
| SEO title | primární na začátku |
| Meta description | aspoň jedno, ideálně dvě sekundární, přirozeně ve větě |
| H1 | primární (jiné znění než title) |
| H2 a H3 | každý nadpis jedno sekundární klíčové slovo, které odpovídá obsahu sekce |
| Úvodní odstavec (lead) | primární v první větě, jedno sekundární |
| Alt fotky | primární nebo jeho varianta |
| FAQ | otázky postavené na sekundárních frázích a PAA |
| `keywords` v JSON | `primary` a `secondary` přesně podle CSV |

Druhý název místa s vlastní hledaností (Mostecké jezero, vodní nádrž Vrbenský) patří do title nebo leadu
a do jednoho H2, aby Google spojil obě varianty s jednou stránkou.

### 11.2 Metadata (část 1)

- **Konverzační, lákavá čeština**, ne strohý výčet. Cíl: odlišit se v SERPu a navnadit k prokliku i k návštěvě místa.
  Obsahuje konkrétní lákadlo (čistá voda, vstup zdarma, teplá mělčina, kemp u vody, okruh pro brusle).
- **Žádné pomlčky** (–, —, „ - “). Místo nich dvojtečka, čárka nebo věta.
- **Title:** 50 až 60 znaků, primární klíčové slovo na začátku, pak dvojtečka a lákavá část ve větě.
  Vzor: „Jezero Matylda: koupání zdarma a okruh, na kterém si užijete brusle“.
- **Description:** 140 až 155 znaků, dvě krátké věty nebo otázka a odpověď, sekundární klíčová slova
  (vstupné, kemp, hloubka…) a jemná výzva na konci („Mrkněte, co vás čeká.“). Bez vycpávek typu „Vyberte si.“
- Délky vždy spočítat skriptem (`seoTitle.length`, `seoDescription.length`) před nasazením.

### 11.3 Nadpisy (část 2)

- **Jeden H1** na stránce, s primárním klíčovým slovem, jiné znění než title.
- **H2 a H3 krátké** (ideálně do 50 znaků), každý s jedním sekundárním klíčovým slovem
  („Vstupné na Kamencové jezero“, „Kamencové jezero s dětmi“, „Kemp a chatky u Kamencového jezera“).
- **Nadpis slibuje přesně obsah sekce.** Sekce „Vstupné…“ mluví jen o vstupném, otevírací doba má vlastní H2.
  Když text sekce odbíhá k jinému tématu, rozdělit ji nebo text přesunout.
- Žádné dlouhé nadpisy se dvěma tématy spojenými dvojtečkou, pokud to není nutné kvůli klíčovému slovu.
- Ve dvojicích nadpisů střídat oba názvy místa („Mostecké jezero s dětmi“ vedle „Jezero Most se psem“).

### 11.4 Obsah (část 3)

- **Tón:** jako když kamarád nadšeně vypráví kamarádovi, proč stojí za to na místo vyrazit. Přitom **vykání**
  (rozhodnutí uživatele 11/2026: „vezměte, mějte, vyrazte“, ne „vezmi“).
- **Bohatší, živá čeština:** popisná přídavná jména, která říkají něco konkrétního („průzračná pramenitá voda“,
  „teplá mělčina“, „rovný asfaltový okruh“, „klidná travnatá pláž“). Ne prázdné fráze z bodu 4 („skrytý klenot“, „ráj“).
- **Užitečnost na prvním místě:** každý odstavec odpoví na otázku, kterou má návštěvník (kolik, kdy, kde, jak, pro koho).
- **Věty spíš kratší** (do 20 až 25 slov), ale ne úsečné. Střídat delší popisnou větu s krátkou pointou.
- V úvodu nejdřív přímá odpověď („V Chlumeckém rybníku se lze koupat zdarma.“), pak kde to je, pak co tam čeká.
- Plné tvary míst: „v Ústeckém kraji“, ne „v kraji“; „Chlumecký rybník vznikl…“, ne „Rybník vznikl…“.
- Žádné zbytečné upřesnění, které je jasné z kontextu („mějte pořád na očích“, ne „mějte ve vodě pořád na očích“).
- Oblíbené obraty uživatele: „stanovuje“, „nachází se“, „neočekávejte“, „buďte ohleduplní“.
- **KPI karty se čtou jako věta:** „**0 Kč** stojí vstup i parkování“, „**asi 11 ha** má plocha Nového rybníka“.
  U `lastq` a `quality` použít `label` („kvality vody naměřili hygienici {date}“, „rozborů za 5 let vyhovělo“).
- Neověřené údaje psát s původem („podle Kudy z nudy“, „náš odhad podle délky“), nikdy jako jistotu.
- Nepřidávat rozcestníky na jiná místa stejného jména, pokud o to uživatel nežádá.
- Gramatické chyby v textu, který uživatel pošle k opravě, opravit a v odpovědi na to krátce upozornit.

**Struktura sekcí (podle typu místa):** quality (u volných vod první), ceník a otevírací doba (prices, hours)
u placených areálů, pláže nebo areál (cards / facilities), pravidla „co se smí a nesmí“ (cards, druhá karta `negative`),
pes, děti (kids), okruh nebo aktivity, doprava (transport s linkami ověřenými v IDOS), kemp a ubytování,
historie (story), srovnání s podobným místem (versus). FAQ 8 až 11 otázek z PAA a Otterly přeložených do češtiny.

### 11.5 Postup dávky a revize (část 4, rychlý režim)

Uživatel vyvolá skill (`/seo-kraj-klastr`) a pošle seznam 5 až 10 míst. Návrh se neposílá ke schválení.

1. **Kontrola podkladů po místech.** Pro každé místo zjistit, co chybí, a zeptat se jednou zprávou,
   rozděleně podle míst. Potřebné podklady na místo:
   - CSV z plánovače klíčových slov (hledanost primární a sekundárních frází),
   - screenshot SERP pro hlavní frázi a screenshot našeptávače,
   - otázky „Lidé se také ptají“ (PAA),
   - odkaz na Otterly fan-out.
   Místa s kompletními podklady se mezitím zpracovávají, na chybějící se nečeká.
2. **Rešerše paralelně:** jeden web-fetch agent na místo s konkrétními URL (web provozovatele a ceník,
   provozní nebo návštěvní řád, Wikipedie, Kudy z nudy, profil MZe, KHS). Otterly a IDOS číst v prohlížeči.
   PDF, které web-fetch nepřečte, zkusit v prohlížeči přes pdf.js.
3. **Data:** rozbory z `data/raw/mzcr-hodnoceni.json` (počet, stupně po letech, nejhorší výsledek).
4. **Fotky** z Commons prohlédnout (náhled 500 až 800 px), ověřit, že ukazují správné místo.
5. **URL:** krátká podle primárního klíčového slova, starý slug do `oldSlugs` (301),
   opravit interní odkazy (`grep -rn starý-slug data/`).
6. **Postavit všechny stránky**, spustit kontrolní seznam 11.6, ověřit build, desktop i mobil, nasadit jedním commitem.
7. **Přehled pro uživatele:** tabulka URL, title, description, H1 a seznam neověřených údajů.
   Opravy uživatel pošle najednou, nasadí se zase jedním commitem.

### 11.6 Kontrolní seznam detailu místa

- [ ] Title 50 až 60 znaků, primární slovo na začátku, konverzační, bez pomlček
- [ ] Description 140 až 155 znaků, sekundární slova, výzva, bez pomlček
- [ ] Jeden H1 s primárním slovem, každý H2 s jedním sekundárním slovem a obsahem, který mu odpovídá
- [ ] Lead: přímá odpověď, primární slovo v první větě, živý tón, vykání
- [ ] Žádné „ – “ ani „ — “ v JSON ani ve vygenerovaném HTML
- [ ] Fakta a čísla ověřená, neověřené s uvedeným zdrojem
- [ ] KPI karty se čtou jako věty, FAQ 8 až 11 otázek
- [ ] Interní odkazy vedou na nové slugy, 301 ze starých funguje na živém webu
