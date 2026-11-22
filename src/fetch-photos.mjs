// Najde k místům volně licencované fotky na Wikimedia Commons (hledání podle GPS + bodování názvu).
//   node src/fetch-photos.mjs          → doplní chybějící do data/fotky.json
//   node src/fetch-photos.mjs --force  → přehledá všechna místa znovu
// Ruční zásah v data/doplnky.json:  "photo": "File:Název souboru.jpg"  nebo  "photo": false (bez fotky)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSites } from './data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data/fotky.json');
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = { 'User-Agent': 'koupaliste-katalog/0.1 (prototype)' };
const FORCE = process.argv.includes('--force');
const RADIUS = 1000; // m

const norm = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const strip = (h) => (h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const GENERIC = new Set(['koupaliste', 'prirodni', 'prirodniho', 'biotop', 'koupaci', 'rybnik', 'rybnika', 'plaz', 'molo', 'jezero', 'nadrz', 'prehrada', 'pisnik', 'brno', 'praha', 'okres', 'stred', 'hlavni', 'verejne', 'misto', 'oblast', 'odberne', 'volne', 'prirode', 'sever', 'jih', 'vychod', 'zapad', 'nove', 'novy', 'velky', 'maly', 'horni', 'dolni']);
const WATER = /rybnik|prehrad|nadrz|reservoir|jezer|lake|pond|koupalist|plaz|beach|\blom\b|quarry|biotop|pisnik|sterk|swim|bath|koupan|water|\bdam\b|hraz|\bvn\b|teich|stausee|see\b/;
const BAD = /released|prosinec|winter|\bzim[aey]\b|v zime|polopraz|snih|snow|zamrz|zastavka|vypust|vypoust|bahno|zachranar|lavka|tribuna|golf|ortofoto|cuzk|javor|klen\b|strom|tree|rozcestnik|potapka|racek|rackove|kachn|labut|swan|duck|gull|grebe|vychoz|nepomuck|svaty|\bcp\b|tezba|not much water|potok|vstup|socha|statue|kostel|church|kaple|kaplick|chapel|pomnik|memorial|pivovar|brewery|nadrazi|station|\bmapa?\b|logo|\berb\b|coat of arms|znak|interier|interior|hrob|grave|\bkriz\b|cross|\bdum\b|house|cedule|tabule|\bsign\b|\bns\b|panel|budova|building|skola|radnice|vlak|train|autobus|\bbus\b|hotel|restaurace|pension|penzion|vila|villa|hrad\b|castle|zamek|chateau|\bmost\b.*bridge|bridge|silnice|road|ulice|street|insignie|vlajka|flag|mushroom|houba|insect|hmyz|motyl|butterfly|bird|ptak|plant|rostlina|flower|kvet|orchid|beetle|brouk/;

async function api(params) {
  const u = new URL(API);
  for (const [k, v] of Object.entries({ format: 'json', formatversion: 2, ...params })) u.searchParams.set(k, v);
  for (let i = 1; ; i++) {
    let wait = 2000 * 2 ** i;
    try {
      const r = await fetch(u, { headers: UA });
      if (r.status === 429 || r.status >= 500) {
        const ra = +r.headers.get('retry-after');
        if (ra) wait = Math.max(wait, ra * 1000);
        throw new Error(`HTTP ${r.status}`);
      }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i >= 6) throw e;
      process.stdout.write(`\n  ${e.message}, čekám ${Math.round(wait / 1000)} s…\n`);
      await new Promise((res) => setTimeout(res, wait));
    }
  }
}

const II = { prop: 'imageinfo|coordinates', iiprop: 'url|size|mime|extmetadata|user', iiurlwidth: 1200, iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Credit' };

function toPhoto(p) {
  const ii = p.imageinfo?.[0]; if (!ii) return null;
  const m = ii.extmetadata || {};
  const license = strip(m.LicenseShortName?.value);
  if (!/^(cc0|cc by|cc-by|public domain|pd)/i.test(license)) return null;
  return {
    file: p.title, page: ii.descriptionurl, src: ii.thumburl.split('?')[0],
    thumb: ii.thumburl.split('?')[0].replace(/\/\d+px-/, '/500px-'), // Commons podporuje standardní šířky (500, 960, 1280…)
    w: ii.thumbwidth, h: ii.thumbheight,
    author: strip(m.Artist?.value) || strip(m.Credit?.value) || ii.user || 'neznámý autor', // bez metadat: kdo soubor nahrál
    license, licenseUrl: m.LicenseUrl?.value || null,
  };
}

function score(p, site, dist) {
  const ii = p.imageinfo?.[0]; if (!ii || !/jpeg|png/.test(ii.mime)) return -99;
  const t = norm(p.title.replace(/^File:/, '').replace(/\.\w+$/, ''));
  if (BAD.test(t)) return -99;
  if (ii.width < 1000 || ii.height < 600) return -99;
  const tokens = new Set(norm([site.name, ...site.points.map((x) => x.title)].join(' ')).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !GENERIC.has(w)));
  let s = 0, nameHits = 0;
  for (const w of tokens) if (t.includes(w)) nameHits++;
  s += Math.min(nameHits, 2) * 3;
  // voda musí být v názvu souboru vždy – samotná shoda s názvem obce přináší fotky ulic a zastávek
  if (!WATER.test(t)) return -99;
  s += 3;
  if (ii.width > ii.height) s += 1; else s -= 2;
  if (/nizka hladina|zima|winter|snih|snow|led\b|ice|zamrz/.test(t)) s -= 2;
  if (dist < 300) s += 2; else if (dist < 700) s += 1;
  return s;
}

const { sites } = loadSites();
const cache = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
let found = 0, none = 0, i = 0;
for (const site of sites) {
  i++;
  const key = String(site.ids[0]);
  const manual = site.extra?.photo;
  if (manual === false) { delete cache[key]; continue; }
  const cachedBad = cache[key] && !manual && BAD.test(norm(cache[key].file)); // dříve vybraná fotka už neprojde filtrem
  if (!FORCE && key in cache && !cachedBad && !(manual && cache[key]?.file !== manual)) { if (cache[key]) found++; else none++; continue; }

  let pick = null;
  if (manual) {
    const j = await api({ action: 'query', titles: manual, ...II });
    pick = toPhoto(j.query.pages[0]);
  } else {
    const j = await api({ action: 'query', generator: 'geosearch', ggsnamespace: 6, ggscoord: `${site.lat}|${site.lng}`, ggsradius: RADIUS, ggslimit: 40, ...II });
    const pages = j.query?.pages || [];
    const dist = (p) => { const c = p.coordinates?.[0]; if (!c) return RADIUS; const R = 6371e3, r = (x) => (x * Math.PI) / 180; return 2 * R * Math.asin(Math.sqrt(Math.sin(r(c.lat - site.lat) / 2) ** 2 + Math.cos(r(site.lat)) * Math.cos(r(c.lat)) * Math.sin(r(c.lon - site.lng) / 2) ** 2)); };
    const ranked = pages.map((p) => ({ p, s: score(p, site, dist(p)) })).filter((x) => x.s >= 3).sort((a, b) => b.s - a.s);
    for (const { p } of ranked) { pick = toPhoto(p); if (pick) break; }
  }
  cache[key] = pick;
  pick ? found++ : none++;
  process.stdout.write(`\r  ${i}/${sites.length} · s fotkou ${found} · bez fotky ${none}   `);
  if (i % 10 === 0) fs.writeFileSync(OUT, JSON.stringify(cache, null, 1)); // průběžné uložení
  await new Promise((res) => setTimeout(res, 1200));
}
fs.writeFileSync(OUT, JSON.stringify(cache, null, 1));
console.log(`\nHotovo: ${found} míst s fotkou, ${none} bez fotky → data/fotky.json`);
