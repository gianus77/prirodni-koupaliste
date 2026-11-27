// Převod oficiálních dat MZ ČR (data/raw) + redakčních doplňků (data/doplnky.json) na katalog míst.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { haversine } from './lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

// Betonová koupaliště nejsou přírodní koupání → vynecháváme.
const NATURAL_TYPES = new Set(['koupací oblast', 'koupaliště v přírodě', 'biotop']);
const GROUP_KM = 0.5; // odběrové body blíž než 500 m v jednom okrese = jedno místo
const HISTORY_YEARS = 5;

export const PROVINCE = {
  'Hl. m. Praha': 'praha', 'Středočeský kraj': 'stredocesky', 'Jihočeský kraj': 'jihocesky', 'Plzeňský kraj': 'plzensky',
  'Karlovarský kraj': 'karlovarsky', 'Ústecký kraj': 'ustecky', 'Liberecký kraj': 'liberecky', 'Královéhradecký kraj': 'kralovehradecky',
  'Pardubický kraj': 'pardubicky', 'Vysočina': 'vysocina', 'Jihomoravský kraj': 'jihomoravsky', 'Olomoucký kraj': 'olomoucky',
  'Zlínský kraj': 'zlinsky', 'Moravskoslezský kraj': 'moravskoslezsky',
};

const RIVERS = /\b(řeka|Vltava|Vltav[eěu]|Labe|Labi|Berounk|Ohř|Sázav|Otav|Lužnic|Malš|Dyj|Svratk|Morav[aěu]\b|Bečv|Odr[aey]\b|Jizer|Ploučnic|Úpa|Úpě|Orlic|Chrudimk)/i;
export function waterType(title, officialType) {
  if (officialType === 'biotop' || /biotop/i.test(title)) return 'biotop';
  if (/\bVN\b|přehrad|nádrž/i.test(title)) return 'prehrada';
  if (/písník|pískovn|štěrk|pískáč/i.test(title)) return 'piskovna';
  if (/\blom\b|\blomu\b|\blom[ěy]\b/i.test(title)) return 'lom';
  if (/jezer|jáma dolu|zbytková jáma|zatopen/i.test(title)) return 'jezero';
  if (/rybník|rybníce|rybníka/i.test(title)) return 'rybnik';
  if (RIVERS.test(title)) return 'reka';
  return 'koupaliste';
}

export const slugify = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Zdroj míchá formáty „01.06.2026“ a „1. 6. 2015“
const toISO = (d) => {
  const m = d && d.match(/^\s*(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function groupName(titles) {
  if (titles.length === 1) return titles[0].trim().replace(/\s+/g, ' ');
  // společné úvodní části názvu (oddělené „ - “, „ – “ nebo čárkou), např. „Koupaliště Luleč - skluzavka“ → „Koupaliště Luleč“
  const segs = titles.map((t) => t.trim().replace(/\s+/g, ' ').split(/\s+[-–]\s+|,\s*/).map((x) => x.trim()));
  const pre = [];
  for (let i = 0; i < segs[0].length; i++) {
    if (segs.every((s) => s[i] && s[i].toLowerCase() === segs[0][i].toLowerCase())) pre.push(segs[0][i]); else break;
  }
  return pre.length ? pre.join(', ') : segs[0][0];
}

export function loadSites() {
  const { places, fetchedAt } = read('data/raw/mzcr-mista.json');
  const evals = read('data/raw/mzcr-hodnoceni.json').evaluations.filter((e) => e.date && e.result != null);
  const extras = fs.existsSync(path.join(ROOT, 'data/doplnky.json')) ? read('data/doplnky.json') : {};
  const photos = fs.existsSync(path.join(ROOT, 'data/fotky.json')) ? read('data/fotky.json') : {};
  for (const p of Object.values(photos)) if (p) { p.src = p.src.split('?')[0]; p.thumb = p.src.replace(/\/\d+px-/, '/500px-'); }

  const byPlace = new Map();
  let season = 0;
  for (const e of evals) {
    const iso = toISO(e.date);
    if (!iso) continue;
    season = Math.max(season, +iso.slice(0, 4));
    if (!byPlace.has(e.id)) byPlace.set(e.id, []);
    byPlace.get(e.id).push({ date: iso, q: +e.result });
  }
  byPlace.forEach((l) => l.sort((a, b) => a.date.localeCompare(b.date)));

  const nat = places.filter((p) => NATURAL_TYPES.has(p.type) && p.lat && PROVINCE[p.province]);

  // seskupení blízkých odběrových bodů (union-find)
  const parent = nat.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < nat.length; i++) for (let j = i + 1; j < nat.length; j++) {
    if (nat[i].district === nat[j].district && haversine(nat[i], nat[j]) < GROUP_KM) parent[find(i)] = find(j);
  }
  // ruční sloučení: doplněk { mergeInto: ID } připojí bod k jinému místu (jedna stránka pro víc pláží jedné nádrže)
  const idxById = new Map(nat.map((p, i) => [p.id, i]));
  nat.forEach((p, i) => { const t = extras[p.id]?.mergeInto; if (t && idxById.has(+t)) parent[find(i)] = find(idxById.get(+t)); });
  const groups = new Map();
  nat.forEach((p, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(p); });

  const usedSlugs = new Set();
  const sites = [...groups.values()].map((pts) => {
    pts.sort((a, b) => a.id - b.id);
    // doplňky jsou klíčované oficiálním ID prvního odběrového bodu (stabilní i při změně názvu)
    const extra = pts.map((p) => extras[p.id]).find(Boolean) || null;
    const name = extra?.name || cap(groupName(pts.map((p) => p.title))).replace(/ [-–] /g, ', ');
    let slug = extra?.slug || slugify(name);
    if (usedSlugs.has(slug)) slug += '-' + slugify(pts[0].district);
    usedSlugs.add(slug);

    const points = pts.map((p) => {
      const h = byPlace.get(p.id) || [];
      const last = h[h.length - 1] || null;
      return { id: p.id, title: cap(p.title.trim().replace(/\s+/g, ' ').replace(/ [-–] /g, ', ')), lat: p.lat, lng: p.lng, last };
    });
    // poslední výsledek místa = nejhorší z posledních měření bodů v aktuální sezóně
    const current = points.map((p) => p.last).filter((l) => l && +l.date.slice(0, 4) === season);
    const lastDate = points.map((p) => p.last?.date).filter(Boolean).sort().pop() || null;
    const q = current.length ? Math.max(...current.map((l) => l.q)) : 0;
    const stale = !current.length;

    const all = pts.flatMap((p, pi) => (byPlace.get(p.id) || []).map((e) => ({ ...e, p: pi })));
    const seasonEvals = all.filter((e) => +e.date.slice(0, 4) === season).sort((a, b) => a.date.localeCompare(b.date));
    const years = [];
    for (let y = season - HISTORY_YEARS + 1; y <= season; y++) {
      const ys = all.filter((e) => +e.date.slice(0, 4) === y && e.q > 0);
      const counts = [0, 0, 0, 0, 0, 0];
      ys.forEach((e) => counts[e.q]++);
      years.push({ year: y, n: ys.length, counts });
    }
    const n = years.reduce((a, y) => a + y.n, 0);
    const good = years.reduce((a, y) => a + y.counts[1] + y.counts[2], 0);
    const reliability = n >= 10 ? Math.round((good / n) * 100) : null;
    const worstSeason = seasonEvals.filter((e) => e.q > 0).reduce((m, e) => Math.max(m, e.q), 0) || null;
    const firstYear = all.length ? +all.map((e) => e.date).sort()[0].slice(0, 4) : null;

    const lat = pts.reduce((a, p) => a + p.lat, 0) / pts.length;
    const lng = pts.reduce((a, p) => a + p.lng, 0) / pts.length;
    const op = pts.find((p) => p.operatorTitle && p.operatorTitle !== 'Neurčený provozovatel');
    return {
      slug, name: extra?.displayName || name, ids: pts.map((p) => p.id),
      kraj: PROVINCE[pts[0].province], okres: pts[0].district,
      type: extra?.type || waterType(pts.map((p) => p.title).join(' '), pts[0].type),
      officialType: pts[0].type,
      lat, lng, q, stale, lastDate, worstSeason, reliability, firstYear,
      totalEvals: all.length, seasonEvals, years, points,
      operator: op ? { name: op.operatorTitle.trim(), web: op.operatorWeb || null } : null,
      extra,
      photo: extra?.photo === false ? null : photos[pts[0].id] || null,
    };
  });
  sites.forEach((s) => { s.monitoring = 'mz'; s.zdroj = null; });

  // místa mimo oficiální data MZ (weby KHS, Mapy.com, starší seznamy) – bez rozborů v databázi
  const extraPlaces = fs.existsSync(path.join(ROOT, 'data/dalsi-mista.json')) ? read('data/dalsi-mista.json').mista : [];
  for (const m of extraPlaces) {
    // duplicita = skoro stejné místo, nebo blízko a s podobným názvem
    const GEN = /^(jezirko|jezero|koupaliste|rybnik|prirodni|biotop|plaz|nadrz|pisnik|piskovna|wellness|prehrada|koupaci)$/;
    const toks = (x) => new Set(slugify(x).split('-').filter((w) => w.length > 3 && !GEN.test(w)));
    const mt = toks(m.name);
    const dup = sites.find((s) => s.kraj === m.kraj && (haversine(s, m) < 0.1 || (haversine(s, m) < 1.5 && [...toks(s.name + ' ' + s.points.map((p) => p.title).join(' '))].some((w) => mt.has(w)))));
    if (dup) { console.warn(`  ! ${m.name} je duplicitní s „${dup.name}“ – přeskočeno`); continue; }
    const extra = extras[m.id] || null;
    const name = extra?.name || m.name;
    let slug = extra?.slug || slugify(name);
    if (usedSlugs.has(slug)) slug += '-' + slugify(m.okres);
    usedSlugs.add(slug);
    sites.push({
      slug, name: extra?.displayName || name, ids: [m.id], kraj: m.kraj, okres: m.okres, type: extra?.type || m.type,
      officialType: { provozovatel: 'měření zajišťuje provozovatel', nesledovano: 'hygienici nesledují', vyrazeno: 'vyřazeno ze seznamu MZ' }[m.monitoring],
      lat: m.lat, lng: m.lng, q: 0, stale: true, lastDate: null, worstSeason: null, reliability: null, firstYear: null,
      totalEvals: 0, seasonEvals: [], years: Array.from({ length: HISTORY_YEARS }, (_, i) => ({ year: season - HISTORY_YEARS + 1 + i, n: 0, counts: [0, 0, 0, 0, 0, 0] })),
      points: [{ id: m.id, title: name, lat: m.lat, lng: m.lng, last: null }],
      operator: null, extra, photo: extra?.photo === false ? null : photos[m.id] || null,
      monitoring: m.monitoring, zdroj: m.zdroj, lastNote: m.lastNote || null,
    });
  }

  sites.sort((a, b) => a.name.localeCompare(b.name, 'cs'));
  sites.forEach((s, i) => { s.idx = i; });
  return { sites, season, fetchedAt };
}
