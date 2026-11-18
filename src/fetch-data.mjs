// Stáhne oficiální data o koupacích vodách z veřejné ArcGIS služby MZ ČR
// (stejný zdroj jako národní portál koupaci-vody.cz).
//   node src/fetch-data.mjs   →  data/raw/mzcr-mista.json, data/raw/mzcr-hodnoceni.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data/raw');
const BASE = 'https://geoportal.mzcr.cz/server/rest/services/VerejneAplikace/KoupaciVody_View/MapServer';
const PAGE = 2000; // maxRecordCount služby

async function query(layer, params) {
  const u = new URL(`${BASE}/${layer}/query`);
  for (const [k, v] of Object.entries({ where: '1=1', outFields: '*', f: 'json', ...params })) u.searchParams.set(k, v);
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'koupaliste-katalog/0.1' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      if (j.error) throw new Error(JSON.stringify(j.error));
      return j;
    } catch (e) {
      if (attempt >= 3) throw e;
      await new Promise((res) => setTimeout(res, 1000 * attempt));
    }
  }
}

async function all(layer, params = {}) {
  const rows = [];
  for (let offset = 0; ; offset += PAGE) {
    const j = await query(layer, { ...params, orderByFields: 'OBJECTID', resultOffset: offset, resultRecordCount: PAGE });
    rows.push(...j.features);
    process.stdout.write(`\r  vrstva ${layer}: ${rows.length} záznamů`);
    if (!j.exceededTransferLimit && j.features.length < PAGE) break;
  }
  process.stdout.write('\n');
  return rows;
}

console.log('Stahuji koupací místa…');
const places = (await all(0, { outSR: 4326 })).map((f) => ({ ...f.attributes, lng: f.geometry?.x, lat: f.geometry?.y }));
console.log('Stahuji historii hodnocení…');
const evals = (await all(1)).map((f) => f.attributes).map(({ bathingPlaceId, date, result }) => ({ id: bathingPlaceId, date, result }));

fs.mkdirSync(OUT, { recursive: true });
const F_MISTA = path.join(OUT, 'mzcr-mista.json');
const F_HODN = path.join(OUT, 'mzcr-hodnoceni.json');

// Soubory přepíšeme jen při skutečné změně dat. Samotné datum stažení (fetchedAt) změnu netvoří –
// jinak by každý běh vytvořil commit a zbytečně spustil nové sestavení webu.
const old = (file, key) => { try { return JSON.stringify(JSON.parse(fs.readFileSync(file, 'utf8'))[key]); } catch { return null; } };
const changed = old(F_MISTA, 'places') !== JSON.stringify(places) || old(F_HODN, 'evaluations') !== JSON.stringify(evals);

if (!changed) {
  console.log(`Beze změny: ${places.length} míst, ${evals.length} hodnocení – soubory ponechány.`);
} else {
  const meta = { source: BASE, fetchedAt: new Date().toISOString() };
  fs.writeFileSync(F_MISTA, JSON.stringify({ ...meta, places }, null, 1));
  fs.writeFileSync(F_HODN, JSON.stringify({ ...meta, evaluations: evals }));
  console.log(`Aktualizováno: ${places.length} míst, ${evals.length} hodnocení → data/raw/`);
}
