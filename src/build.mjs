// Generátor statického webu: node src/build.mjs  →  výstup do /dist
// Data: data/raw (oficiální data MZ ČR, stáhne `npm run data`) + data/doplnky.json (redakce)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { SITE, TYPES, QUALITY, AMENITIES, icon, esc, plural, fmtDate, fmtKm, haversine, art, artSprite, artUse } from './lib.mjs';
import { loadSites, slugify } from './data.mjs';
import { renderSections, TYPE_ICON } from './components.mjs';
import { renderPlace } from './place.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const kraje = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/kraje.json'), 'utf8'));
const { sites, season, fetchedAt } = loadSites();
const krajBySlug = Object.fromEntries(kraje.map((k) => [k.slug, k]));
sites.forEach((s) => { s.k = krajBySlug[s.kraj]; s.okresSlug = slugify(s.okres); });
const SEASON_OVER = new Date() > new Date(`${season}-09-15`);
const updated = fmtDate(fetchedAt.slice(0, 10));
// krátký otisk obsahu souborů – po změně CSS/JS prohlížeče stáhnou novou verzi
const ASSET_V = Object.fromEntries(['css', 'js'].map((k) => [k, createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'assets', k === 'css' ? 'style.css' : 'app.js'))).digest('hex').slice(0, 8)]));

// Leaflet 1.9.4 + MarkerCluster 1.5.3 hostované na vlastním webu (assets/vendor)
const LEAFLET = `<link rel="stylesheet" href="/assets/vendor/leaflet.css?v=1.9.4">
<link rel="stylesheet" href="/assets/vendor/MarkerCluster.css?v=1.5.3">`;
const LEAFLET_JS = `<script src="/assets/vendor/leaflet.js?v=1.9.4"></script>
<script src="/assets/vendor/leaflet.markercluster.js?v=1.5.3"></script>`;
const FONT_PRELOAD = ['fraunces-latin-opsz-normal', 'fraunces-latin-ext-opsz-normal', 'inter-latin-wght-normal', 'inter-latin-ext-wght-normal']
  .map((f) => `<link rel="preload" href="/assets/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n');

const sitemap = [];
function write(urlPath, html) {
  const file = path.join(DIST, urlPath, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  if (!html.includes('content="noindex')) sitemap.push(urlPath);
}

// ---------- texty ----------
const okresUrl = (s) => `/kraj/${s.kraj}/${s.okresSlug}/`;
const relLabel = (r) => (r == null ? 'málo dat' : `${r} % čistá`);
const FIRST_CARDS = 24; // tolik karet je v HTML hned, další dočte prohlížeč z /data/mista.json
const recSort = (a, b) => (a.q || 6) - (b.q || 6) || (b.reliability ?? -1) - (a.reliability ?? -1);
const normText = (x) => x.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
// kompaktní data míst pro mapu, filtry a dočítání karet
function clientData() {
  return {
    icons: { calendar: icon('calendar'), drop: icon('drop'), paw: icon('paw'), heart: icon('heart') },
    qual: Object.fromEntries(Object.entries(QUALITY).map(([q, v]) => [q, [v.short, v.color]])),
    items: sites.map((s) => ({
      s: s.slug, n: s.name, t: s.type, tl: TYPES[s.type].label, o: s.okres, os: s.okresSlug, k: s.kraj,
      q: s.q, r: s.reliability, d: s.lastDate, dl: s.lastDate ? fmtDate(s.lastDate) : 'neměřeno', rl: relLabel(s.reliability),
      f: [s.reliability >= 90 ? 'spolehlive' : '', !s.stale ? 'aktualni' : ''].filter(Boolean),
      la: +s.lat.toFixed(5), lo: +s.lng.toFixed(5), ds: desc(s), dog: !!s.extra?.dog,
      ph: s.photo ? { t: s.photo.thumb, s: s.photo.src, alt: s.extra?.photoAlt || `${s.name}, ${TYPES[s.type].label.toLowerCase()} v okrese ${s.okres}` } : null,
      x: normText([s.name, s.okres, s.k.name, TYPES[s.type].label, ...s.points.map((p) => p.title)].join(' ')),
    })),
  };
}
const MON_TEXT = {
  provozovatel: 'Kvalitu vody zde sleduje provozovatel koupaliště, výsledky nejsou součástí národní databáze MZ ČR.',
  nesledovano: 'Toto místo hygienici oficiálně nesledují, o kvalitě vody proto nemáme data. Před koupáním posuďte vodu sami (průhlednost, zbarvení).',
  vyrazeno: `Místo bylo do roku 2023 v seznamu sledovaných koupacích vod MZ ČR, v sezóně ${season} se zde kvalita vody oficiálně nesleduje.`,
};
const monText = (s) => (MON_TEXT[s.monitoring] || '') + (s.lastNote ? ` Poslední informace: ${s.lastNote}` : '');
const autoDesc = (s) => (s.monitoring !== 'mz'
  ? `${TYPES[s.type].label} v okrese ${s.okres}. ${MON_TEXT[s.monitoring]}`
  : `${TYPES[s.type].label} v okrese ${s.okres}, kde hygienici sledují kvalitu vody${s.firstYear ? ` od roku ${s.firstYear}` : ''}.${s.reliability != null ? ` Za posledních 5 sezón vyhovělo ${s.reliability} % rozborů.` : ''}`);
const desc = (s) => s.extra?.description || autoDesc(s);

// Česká typografie pro redakční texty: nezlomitelná mezera za jednopísmennými předložkami/spojkami a mezi číslem a jednotkou
function typo(html) {
  const fix = (t) => {
    for (let i = 0; i < 2; i++) t = t.replace(/(^|[\s(„])([vkszouaiVKSZOUAI])\s+(?=\S)/g, '$1$2\u00a0');
    return t.replace(/(\d)\s+(%|°C|km|m²|m|ha|Kč|cm|hodin|let|míst|minut)(?=[\s,.;:)]|$)/g, '$1\u00a0$2');
  };
  return ('>' + html + '<').replace(/>([^<]+)</g, (m, t) => '>' + fix(t) + '<').slice(1, -1);
}
// redakční obsah kraje (data/obsah/kraje/{kraj}.json), viz skill seo-kraj-klastr
const krajContent = (slug) => {
  const f = path.join(ROOT, 'data/obsah/kraje', slug + '.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
};
const lastLine = (s) => (s.lastDate ? `${QUALITY[s.q].short} · ${fmtDate(s.lastDate)}` : 'Bez měření');

// ---------- layout ----------
function layout({ title, desc: d, url, body, schema = [], map = false, noindex = false }) {
  const ld = schema.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n');
  return `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${noindex ? '<meta name="robots" content="noindex, follow">\n' : ''}<meta name="description" content="${esc(d)}">
<link rel="canonical" href="${SITE.domain}${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(d)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="cs_CZ">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:url" content="${SITE.domain}${url}">
<meta property="og:image" content="${SITE.domain}/assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0f4f4c">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/favicon/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/favicon/favicon-96.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="/assets/favicon/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
${FONT_PRELOAD}
${map ? LEAFLET : ''}
<script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('rv');setTimeout(function(){if(!window.__rv)document.documentElement.classList.remove('rv')},3000)}</script>
<link rel="stylesheet" href="/assets/style.css?v=${ASSET_V.css}">
${ld}
</head>
<body>
${artSprite()}
<a class="skip" href="#obsah">Přeskočit na obsah</a>
<header class="site-header">
  <div class="wrap hdr">
    <a class="logo" href="/" aria-label="${SITE.name} – domů"><span class="logo-mark">${icon('wave')}</span><span class="logo-text">${SITE.name}</span></a>
    <nav class="nav" aria-label="Hlavní navigace">
      <a href="/#mapa">Mapa</a>
      <a href="/kraje/">Kraje</a>
      <a href="/typ/biotopy/">Biotopy</a>
      <a href="/kvalita-vody/">Kvalita vody</a>
      <a href="/oblibene/" class="nav-fav">${icon('heart')}<span>Oblíbené</span><b class="fav-count" hidden></b></a>
    </nav>
    <a class="btn btn-sm btn-accent hdr-near" href="/?blizko=1#mapa">${icon('locate')}<span>V mém okolí</span></a>
  </div>
</header>
<div class="data-bar">${icon('drop')}<span>Kvalita vody: Ministerstvo zdravotnictví ČR a krajské hygienické stanice · aktualizováno ${updated}${SEASON_OVER ? ` · <strong>sezóna ${season} skončila</strong>, zobrazujeme poslední měření` : ''}</span></div>
<main id="obsah">
${body}
</main>
<footer class="site-footer">
  <div class="wrap foot">
    <div>
      <a class="logo logo-light" href="/"><span class="logo-mark">${icon('wave')}</span><span class="logo-text">${SITE.name}</span></a>
      <p>Katalog ${sites.length} přírodních koupališť, přehrad, rybníků a biotopů v ČR, kde hygienici sledují kvalitu vody. Data přebíráme z otevřené služby MZ ČR (portál koupaci-vody.cz).</p>
    </div>
    <div><h4>Kraje</h4><ul>${kraje.map((k) => `<li><a href="/kraj/${k.slug}/">${esc(k.short)}</a></li>`).join('')}</ul></div>
    <div><h4>Typy koupání</h4><ul>${Object.values(TYPES).map((t) => `<li><a href="/typ/${t.slug}/">${t.plural}</a></li>`).join('')}</ul>
      <h4>Průvodce</h4><ul><li><a href="/kvalita-vody/">Jak číst kvalitu vody</a></li><li><a href="/kvalita-vody/#sinice">Sinice a koupání</a></li><li><a href="/autori-fotek/">Autoři fotografií</a></li></ul></div>
  </div>
  <div class="wrap foot-bottom">© ${new Date().getFullYear()} ${SITE.name} · Data o kvalitě vody © MZ ČR / KHS · Mapové podklady © Seznam.cz a.s. a další (Mapy.com) · Počasí Open-Meteo · <a href="/o-webu/">O webu a kontakt</a></div>
</footer>
${map ? `${LEAFLET_JS}\n<script>window.MAPY_KEY = ${JSON.stringify(SITE.mapyKey)};</script>` : ''}
<script src="/assets/app.js?v=${ASSET_V.js}" defer></script>
</body>
</html>`;
}

// ---------- komponenty ----------
// Fotka z Wikimedia Commons, jinak ilustrace podle typu vody
const media = (s, size = 'card') => {
  const p = s.photo;
  if (!p) return size === 'hero' ? art(s.type, s.idx, 'hero') : artUse(s.type);
  const alt = esc(s.extra?.photoAlt || `${s.name}, ${TYPES[s.type].label.toLowerCase()} v okrese ${s.okres}`);
  return size === 'hero'
    ? `<img class="art" src="${p.src}" width="${p.w}" height="${p.h}" alt="${alt}" fetchpriority="high">`
    : `<img class="art" src="${p.thumb}" srcset="${p.thumb} 500w, ${p.src} 1280w" sizes="(max-width: 700px) 92vw, 380px" alt="${alt}" loading="lazy" decoding="async">`;
};
const credit = (p) => `Foto: ${esc(p.author)}, <a href="${p.page}" target="_blank" rel="noopener">${esc(p.license)}</a>, Wikimedia Commons`;

const qBadge = (q, big = false) => `<span class="q-badge q${q}${big ? ' q-big' : ''}" style="--qc:${QUALITY[q].color}"><i></i>${QUALITY[q].short}</span>`;

function card(s) {
  const t = TYPES[s.type];
  const search = [s.name, s.okres, s.k.name, t.label, ...s.points.map((p) => p.title)].join(' ').toLowerCase();
  const flags = [s.reliability >= 90 ? 'spolehlive' : '', !s.stale ? 'aktualni' : ''].filter(Boolean).join(' ');
  return `<article class="card" data-slug="${s.slug}" data-name="${esc(search)}" data-type="${s.type}" data-kraj="${s.kraj}" data-okres="${s.okresSlug}" data-q="${s.q}" data-rel="${s.reliability ?? ''}" data-date="${s.lastDate || ''}" data-flags="${flags}" data-lat="${s.lat.toFixed(5)}" data-lng="${s.lng.toFixed(5)}">
  <a href="/koupaliste/${s.slug}/" class="card-link">
    <div class="card-art">${media(s)}${qBadge(s.q)}</div>
    <div class="card-body">
      <div class="card-meta">${t.label} · ${esc(s.okres)}<span class="card-dist"></span></div>
      <h3 class="card-title">${esc(s.name)}</h3>
      <p class="card-desc">${esc(desc(s))}</p>
      <ul class="card-facts">
        <li title="Poslední odběr">${icon('calendar')}${s.lastDate ? fmtDate(s.lastDate) : 'neměřeno'}</li>
        <li title="Podíl vyhovujících rozborů za 5 sezón">${icon('drop')}5 let: ${relLabel(s.reliability)}</li>
        ${s.extra?.dog ? `<li>${icon('paw')}Se psem</li>` : ''}
      </ul>
    </div>
  </a>
  <button class="fav-btn" type="button" data-fav="${s.slug}" aria-label="Uložit do oblíbených">${icon('heart')}</button>
</article>`;
}

function explorer({ list, preset = {}, title = 'Mapa koupališť', id = 'mapa' }) {
  const typeOpts = Object.entries(TYPES).filter(([k]) => list.some((s) => s.type === k)).map(([k, t]) => `<option value="${k}"${preset.type === k ? ' selected' : ''}>${t.plural}</option>`).join('');
  const krajSel = preset.kraj ? '' : `<select name="kraj" aria-label="Kraj"><option value="">Celá ČR</option>${kraje.map((k) => `<option value="${k.slug}">${esc(k.short)}</option>`).join('')}</select>`;
  return `<section class="explorer" id="${id}" data-src="/data/mista.json?v=${DATA_V}" data-preset-kraj="${preset.kraj || ''}" data-preset-okres="${preset.okres || ''}" data-preset-type="${preset.type || ''}">
  <div class="ex-head wrap">
    <h2>${esc(title)}</h2>
    <p class="ex-count" aria-live="polite"><b>${list.length}</b> ${plural(list.length, 'místo', 'místa', 'míst')}</p>
  </div>
  <div class="ex-toolbar wrap">
    <label class="ex-search">${icon('search')}<input type="search" name="q" placeholder="Hledat koupaliště, přehradu nebo okres…" autocomplete="off" aria-label="Hledat"></label>
    ${krajSel}
    <select name="type" aria-label="Typ vody"${preset.type ? ' disabled' : ''}><option value="">Všechny typy</option>${typeOpts}</select>
    <select name="quality" aria-label="Kvalita vody"><option value="">Jakákoli kvalita</option><option value="ok">Vhodná ke koupání (1–2)</option><option value="best">Jen výborná (1)</option></select>
    <select name="sort" aria-label="Řazení"><option value="rec">Doporučené</option><option value="near">Nejblíž ke mně</option><option value="rel">Dlouhodobě nejčistší</option><option value="recent">Naposledy měřené</option><option value="az">Abecedně</option></select>
    <div class="chips" role="group" aria-label="Rychlé filtry">
      <button type="button" class="chip" data-flag="spolehlive" aria-pressed="false">${icon('drop')}Dlouhodobě čistá voda (90 %+)</button>
      <button type="button" class="chip" data-flag="aktualni" aria-pressed="false">${icon('calendar')}Měřeno v sezóně ${season}</button>
    </div>
  </div>
  <div class="ex-body wrap">
    <div class="ex-list"><div class="ex-cards">${[...list].sort(recSort).slice(0, FIRST_CARDS).map(card).join('')}</div><p class="ex-empty" hidden>Žádné místo neodpovídá filtrům. <button type="button" class="link-btn" data-reset>Zrušit filtry</button></p>${list.length > FIRST_CARDS ? `<noscript><p class="muted small">Celý seznam míst najdete na stránkách <a href="/kraje/">jednotlivých krajů</a>.</p></noscript>` : ''}<button type="button" class="btn btn-ghost ex-more" hidden>Zobrazit další</button></div>
    <div class="ex-mapwrap"><div class="ex-map" role="region" aria-label="Mapa koupališť"></div>
      <div class="map-legend">${[1, 2, 3, 4, 5, 0].map((q) => `<span><i style="background:${QUALITY[q].color}"></i>${q || '–'}</span>`).join('')}<a href="/kvalita-vody/">Co znamenají barvy?</a></div>
    </div>
  </div>
  <button type="button" class="ex-toggle btn btn-dark">${icon('map')}<span>Zobrazit mapu</span></button>
</section>`;
}

const crumbs = (items) => `<nav class="crumbs wrap" aria-label="Drobečková navigace"><ol>${items.map(([n, u], i) => `<li>${u && i < items.length - 1 ? `<a href="${u}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`}</li>`).join('')}</ol></nav>`;
const crumbSchema = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE.domain + (u || '') })) });
const faqBlock = (faq) => `<div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>`;
const faqSchema = (faq) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) });
const siteLink = (s) => `<a href="/koupaliste/${s.slug}/">${esc(s.name)}</a>`;

function statCards(list) {
  const ok = list.filter((s) => s.q === 1 || s.q === 2).length;
  const bad = list.filter((s) => s.q >= 4).length;
  const rels = list.map((s) => s.reliability).filter((r) => r != null);
  const avg = rels.length ? Math.round(rels.reduce((a, b) => a + b, 0) / rels.length) : null;
  const last = list.map((s) => s.lastDate).filter(Boolean).sort().pop();
  // tečky = jednotlivá místa; zvýrazněná jsou ta, kterých se dlaždice týká
  const sorted = [...list].sort((a, b) => (a.q || 6) - (b.q || 6));
  const dots = (hit, cls) => `<span class="kpi-dots" aria-hidden="true">${sorted.map((s) => `<i class="${hit(s) ? cls : ''}" title="${esc(s.name)}"></i>`).join('')}</span>`;
  const ringColor = avg == null ? '#8a9499' : avg >= 85 ? '#1f9d55' : avg >= 65 ? '#d99a0b' : '#e0612b';
  const n = list.length;
  return `<div class="kpis">
    <div class="kpi kpi-hero">
      <span class="kpi-ic">${icon('wave')}</span>
      <b class="kpi-num" data-count="${n}">${n}</b>
      <span class="kpi-label">${plural(n, 'sledované místo', 'sledovaná místa', 'sledovaných míst')} ke koupání v přírodě</span>
      <svg class="kpi-wave" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30 Q 50 10 100 30 T 200 30 T 300 30 T 400 30 V60 H0Z"/><path d="M0 42 Q 50 26 100 42 T 200 42 T 300 42 T 400 42 V60 H0Z"/></svg>
    </div>
    <div class="kpi kpi-ok">
      <span class="kpi-ic">${icon('dropCheck')}</span>
      <b class="kpi-num"><span data-count="${ok}">${ok}</span><small> z ${n}</small></b>
      <span class="kpi-label">s vodou vhodnou ke koupání</span>
      ${dots((s) => s.q === 1 || s.q === 2, 'on-ok')}
    </div>
    <div class="kpi ${bad ? 'kpi-bad' : 'kpi-calm'}">
      <span class="kpi-ic">${icon(bad ? 'dropX' : 'dropCheck')}</span>
      <b class="kpi-num"><span data-count="${bad}">${bad}</span><small> z ${n}</small></b>
      <span class="kpi-label">${bad ? 's vodou nevhodnou či nebezpečnou' : 'žádné místo s nevhodnou vodou'}</span>
      ${dots((s) => s.q >= 4, 'on-bad')}
    </div>
    <div class="kpi kpi-rel">
      <span class="kpi-ring" style="--p:${avg ?? 0};--rc:${ringColor}" role="img" aria-label="${avg ?? 0} % vyhovujících rozborů"><b>${avg == null ? '–' : `<span data-count="${avg}">${avg}</span>&nbsp;%`}</b></span>
      <span class="kpi-label">${icon('flask')}vyhovujících rozborů vody za 5 let</span>
    </div>
    <div class="kpi kpi-date">
      <span class="kpi-ic">${icon('calendar')}</span>
      <b class="kpi-num kpi-num-sm">${last ? fmtDate(last) : '–'}</b>
      <span class="kpi-label">poslední odběr hygieniků</span>
      ${SEASON_OVER ? `<span class="kpi-chip">sezóna ${season} skončila</span>` : `<span class="kpi-chip kpi-chip-live">sezóna probíhá</span>`}
    </div>
  </div>`;
}

function districtCards(list) {
  const groups = [...new Set(list.map((s) => s.okres))].map((o) => list.filter((s) => s.okres === o).sort((a, b) => (a.q || 6) - (b.q || 6)))
    .sort((a, b) => b.length - a.length || a[0].okres.localeCompare(b[0].okres, 'cs'));
  return `<div class="ok2-wall">${groups.map((l, i) => {
    const o = l[0].okres;
    return `<div class="ok2" data-reveal style="--d:${(i % 3) * 90}ms">
    <a class="ok2-head" href="${okresUrl(l[0])}" title="Koupání v okrese ${esc(o)}">
      <span class="ok2-pin">${icon('pin')}</span><span class="ok2-name">${esc(o)}</span>
      <span class="ok2-count">${l.length} ${plural(l.length, 'místo', 'místa', 'míst')}</span>
    </a>
    <div class="ok2-bar" aria-hidden="true">${l.map((s) => `<i style="background:${QUALITY[s.q].color}"></i>`).join('')}</div>
    <ul>${l.map((s) => `<li><a href="/koupaliste/${s.slug}/" style="--qc:${QUALITY[s.q].color}">
      <span class="ok2-ic">${icon(TYPE_ICON[s.type] || 'wave')}</span>
      <span class="ok2-txt"><b>${esc(s.name)}</b><span class="ok2-meta"><span class="ok2-q"><i></i>${QUALITY[s.q].short}</span>${s.lastDate ? `<span class="ok2-date">${icon('calendar')}${fmtDate(s.lastDate)}</span>` : ''}</span></span>
      <span class="ok2-go" aria-hidden="true">→</span></a></li>`).join('')}</ul>
  </div>`;
  }).join('')}</div>`;
}

const listRow = (s, sub) => `<li><a href="/koupaliste/${s.slug}/"><i style="background:${QUALITY[s.q].color}"></i><span>${esc(s.name)}</span><em>${sub}</em></a></li>`;

// ---------- grafy historie (SVG/HTML, bez knihoven) ----------
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
function seasonChart(s) {
  const ev = s.seasonEvals;
  if (!ev.length) return `<p class="muted">V sezóně ${season} zde neproběhl žádný odběr.</p>`;
  const multi = s.points.length > 1;
  const start = Math.min(Date.UTC(season, 4, 20), ...ev.map((e) => Date.parse(e.date) - 6 * 864e5));
  const end = Math.max(Date.UTC(season, 8, 10), ...ev.map((e) => Date.parse(e.date) + 6 * 864e5));
  const W = 640, laneH = multi ? 34 : 30, top = 6, H = top + s.points.length * laneH + 22;
  const x = (t) => 16 + ((t - start) / (end - start)) * (W - 32);
  let g = '';
  for (let m = new Date(start).getUTCMonth() + 1; m <= 11; m++) {
    const t = Date.UTC(season, m, 1); if (t > end) break;
    g += `<line x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${H - 18}" class="ch-grid"/><text x="${x(t) + 4}" y="${H - 4}" class="ch-lbl">${ROMAN[m]}.</text>`;
  }
  s.points.forEach((p, i) => {
    const y0 = top + i * laneH, cy = y0 + laneH - 12;
    if (multi) g += `<text x="16" y="${y0 + 10}" class="ch-lane">${esc(p.title)}</text>`;
    g += `<line x1="16" x2="${W - 16}" y1="${cy}" y2="${cy}" class="ch-base"/>`;
    ev.filter((e) => e.p === i).forEach((e) => {
      g += `<circle cx="${x(Date.parse(e.date)).toFixed(1)}" cy="${cy}" r="7" fill="${QUALITY[e.q].color}" stroke="#fff" stroke-width="2"><title>${fmtDate(e.date)}: ${QUALITY[e.q].short}</title></circle>`;
    });
  });
  return `<svg class="season-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Výsledky odběrů v sezóně ${season}">${g}</svg>`;
}
function yearsChart(s) {
  return `<div class="yrs">${s.years.map((y) => `<div class="yr"><span class="yr-l">${y.year}</span><div class="yr-bar">${y.n ? [1, 2, 3, 4, 5].map((q) => (y.counts[q] ? `<i style="flex:${y.counts[q]};background:${QUALITY[q].color}" title="${QUALITY[q].short}: ${y.counts[q]}×"></i>` : '')).join('') : '<em>neměřeno</em>'}</div><span class="yr-n">${y.n}×</span></div>`).join('')}</div>`;
}

// ---------- homepage ----------
function buildHome() {
  const featured = sites.filter((s) => s.q === 1 && s.reliability != null).sort((a, b) => !!b.photo - !!a.photo || b.reliability - a.reliability || b.totalEvals - a.totalEvals).slice(0, 6);
  const typeMedia = (k, i) => {
    const s = sites.filter((x) => x.type === k && x.photo).sort((a, b) => (a.q || 6) - (b.q || 6) || (b.reliability ?? 0) - (a.reliability ?? 0))[0];
    return s ? `<img class="art" src="${s.photo.thumb}" alt="" loading="lazy">` : art(k, i * 7 + 3, 'type' + k);
  };
  const qCounts = [1, 2, 3, 4, 5, 0].map((q) => [q, sites.filter((s) => s.q === q).length]);
  const faq = [
    ['Kde zjistím aktuální kvalitu vody ke koupání?', `Kvalitu vody během koupací sezóny (zpravidla červen–srpen) sledují krajské hygienické stanice. U každého z ${sites.length} míst uvádíme poslední oficiální hodnocení, datum odběru a celou historii měření.`],
    ['Co znamená hodnocení kvality vody 1 až 5?', 'Stupeň 1 znamená vodu vhodnou ke koupání, stupeň 5 vodu nebezpečnou ke koupání. Podrobné vysvětlení najdete v <a href="/kvalita-vody/">průvodci kvalitou vody</a>.'],
    ['Co znamená „dlouhodobě čistá voda“?', 'Spočítali jsme, kolik procent všech rozborů za posledních 5 sezón dopadlo stupněm 1 nebo 2. Místa s 90 % a více mají dlouhodobě spolehlivou vodu – hodí se i na plánování dovolené dopředu.'],
    ['Jak poznám sinice ve vodě?', 'Voda je zelená, zakalená a při pohledu proti světlu obsahuje drobné zelené částečky. Jednoduchý test: vstupte po kolena – pokud nevidíte na nohy, koupání raději vynechte.'],
    ['Proč tu není moje oblíbené místo?', 'Katalog zatím obsahuje místa, kde kvalitu vody oficiálně sledují hygienici. Další místa budeme postupně doplňovat.'],
  ];
  const body = `
<section class="hero">
  <div class="hero-bg" aria-hidden="true">
    <svg viewBox="0 0 1440 520" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d3f3d"/><stop offset=".6" stop-color="#11605b"/><stop offset="1" stop-color="#1b8a80"/></linearGradient></defs>
    <rect width="1440" height="520" fill="url(#hs)"/><circle cx="1160" cy="130" r="70" fill="#ffc861" opacity=".9"/>
    <path d="M0 330 Q 240 250 520 300 T 1040 280 T 1440 270 V520 H0Z" fill="#0f4f4c" opacity=".7"/>
    <path class="hw1" d="M0 400 Q 180 370 360 400 T 720 400 T 1080 400 T 1440 400 V520 H0Z" fill="#2aa596" opacity=".55"/>
    <path class="hw2" d="M0 440 Q 180 415 360 440 T 720 440 T 1080 440 T 1440 440 V520 H0Z" fill="#7fe0d2" opacity=".35"/></svg>
  </div>
  <div class="wrap hero-in">
    <p class="eyebrow">Sezóna ${season} · ${sites.length} míst sledovaných hygieniky</p>
    <h1>Kde se koupat v přírodě?<br><em>Čistá voda, bez hledání.</em></h1>
    <p class="hero-sub">Přírodní koupaliště, přehrady, rybníky a biotopy v celé ČR s oficiálními rozbory vody od hygieniků, historií kvality za posledních 5 let a cestou až k pláži.</p>
    <form class="hero-search" action="/" method="get" role="search">
      ${icon('search')}<input type="search" name="q" placeholder="Např. Lipno, Slapy, Brno, biotop…" aria-label="Hledat koupaliště">
      <button class="btn btn-accent" type="submit">Hledat</button>
    </form>
    <div class="hero-quick">
      <a class="pill" href="/?blizko=1#mapa">${icon('locate')}V mém okolí</a>
      <a class="pill" href="/?filtr=spolehlive#mapa">${icon('drop')}Dlouhodobě čistá voda</a>
      <a class="pill" href="/typ/biotopy/">${icon('wave')}Biotopy</a>
      <a class="pill" href="/typ/prehrady/">${icon('boat')}Přehrady</a>
      <a class="pill" href="/kraj/praha/">${icon('pin')}Koupání v Praze</a>
    </div>
  </div>
</section>

<section class="wrap water-now">
  <div class="wn-text"><h2>Stav vody v ČR</h2><p>Poslední oficiální hodnocení ${SEASON_OVER ? `ze sezóny ${season}` : 'hygieniků'} u všech ${sites.length} sledovaných míst.</p></div>
  <div class="wn-bar" role="img" aria-label="Rozložení kvality vody">${qCounts.filter(([, n]) => n).map(([q, n]) => `<span style="flex:${n};background:${QUALITY[q].color}" title="${QUALITY[q].short}: ${n}"></span>`).join('')}</div>
  <ul class="wn-legend">${qCounts.map(([q, n]) => `<li><i style="background:${QUALITY[q].color}"></i><b>${n}</b> ${QUALITY[q].short}</li>`).join('')}</ul>
</section>

${explorer({ list: sites })}

<section class="wrap section">
  <div class="sec-head"><h2>Nejspolehlivější voda v Česku</h2><p>Místa, kde za posledních 5 sezón vyhověly téměř všechny rozbory hygieniků.</p></div>
  <div class="grid-cards">${featured.map(card).join('')}</div>
</section>

<section class="wrap section">
  <div class="sec-head"><h2>Koupání podle krajů</h2><p>Každý proužek je jedno sledované místo, barva ukazuje poslední hodnocení vody.</p></div>
  <div class="kraje-grid">${kraje.map((k) => { const l = sites.filter((s) => s.kraj === k.slug); const ok = l.filter((s) => s.q && s.q <= 2).length; return `<a class="kraj-card" href="/kraj/${k.slug}/"><span class="kc-name">${esc(k.short)}</span><span class="kc-meta">${l.length} ${plural(l.length, 'místo', 'místa', 'míst')} · ${ok} s čistou vodou</span><span class="kc-bar">${l.sort((a, b) => (a.q || 6) - (b.q || 6)).map((s) => `<i style="background:${QUALITY[s.q].color}"></i>`).join('')}</span></a>`; }).join('')}</div>
</section>

<section class="wrap section">
  <div class="sec-head"><h2>Jaký typ vody hledáte?</h2></div>
  <div class="types-grid">${Object.entries(TYPES).map(([k, t], i) => { const n = sites.filter((s) => s.type === k).length; return n ? `<a class="type-card" href="/typ/${t.slug}/"><div class="tc-art">${typeMedia(k, i)}</div><div class="tc-body"><h3>${t.plural}</h3><span>${n} ${plural(n, 'místo', 'místa', 'míst')}</span></div></a>` : ''; }).join('')}</div>
</section>

<section class="wrap section section-split">
  <div><h2>Časté otázky</h2>${faqBlock(faq)}</div>
  <aside class="guide-card"><h3>Než skočíte do vody</h3><ul class="tips"><li>${icon('drop')}Zkontrolujte poslední rozbor vody a datum odběru.</li><li>${icon('alert')}Při sinicích se po koupání osprchujte a vodu nepolykejte.</li><li>${icon('depth')}Do neznámé vody neskákejte – lomy mívají strmé stěny.</li><li>${icon('child')}Děti nenechávejte bez dozoru ani v mělké vodě.</li></ul><a class="btn btn-dark" href="/kvalita-vody/">Průvodce kvalitou vody</a></aside>
</section>`;

  write('/', layout({
    title: `${SITE.name} – mapa přírodních koupališť a kvalita vody ${season}`,
    desc: `Mapa ${sites.length} přírodních koupališť, přehrad, rybníků a biotopů v ČR. Oficiální rozbory vody od hygieniků, historie kvality za 5 let, sinice a počasí.`,
    url: '/', body, map: true,
    schema: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: SITE.domain + '/', potentialAction: { '@type': 'SearchAction', target: SITE.domain + '/?q={search_term_string}', 'query-input': 'required name=search_term_string' } }, faqSchema(faq)],
  }));
}

// ---------- kraj & okres ----------
function areaFaq(list, where) {
  const ranked = list.filter((s) => s.q).sort((a, b) => a.q - b.q || (b.reliability ?? 0) - (a.reliability ?? 0));
  const best = ranked.filter((s) => s.q === 1).slice(0, 3);
  const rel = list.filter((s) => s.reliability != null).sort((a, b) => b.reliability - a.reliability).slice(0, 3);
  const bad = list.filter((s) => s.q >= 4);
  return [
    [`Kde se koupat ${where}?`, `${where[0].toUpperCase() + where.slice(1)} hygienici sledují ${list.length} ${plural(list.length, 'místo', 'místa', 'míst')} ke koupání.${best.length ? ` Při posledním měření měla nejlepší vodu například ${best.map(siteLink).join(', ')}.` : ''}`],
    [`Kde je ${where} dlouhodobě nejčistší voda?`, rel.length ? `Za posledních 5 sezón nejlépe dopadly ${rel.map((s) => `${siteLink(s)} (${s.reliability} %)`).join(', ')}.` : 'Pro dlouhodobé hodnocení zatím nemáme dostatek dat.'],
    [`Kde se ${where} nedoporučuje koupat?`, bad.length ? `Při posledním měření byla voda nevhodná nebo nebezpečná na místech ${bad.map(siteLink).join(', ')}. Stav se ale během sezóny mění – sledujte datum odběru.` : 'Při posledním měření nebylo žádné místo hodnoceno jako nevhodné ke koupání.'],
  ];
}

function buildKraj(k) {
  const list = sites.filter((s) => s.kraj === k.slug);
  const okresy = [...new Set(list.map((s) => s.okres))].sort((a, b) => a.localeCompare(b, 'cs'));
  const types = [...new Set(list.map((s) => TYPES[s.type].plural.toLowerCase()))];
  const items = [['Domů', '/'], ['Kraje', '/kraje/'], [k.name, `/kraj/${k.slug}/`]];
  const C = krajContent(k.slug);
  const faq = C?.faq || areaFaq(list, k.loc);
  const content = C ? `<div class="wrap content-blocks">${renderSections(C, sites)}<p class="muted small center">Text aktualizován ${fmtDate(C.updated)}. Údaje o vstupném a provozu podle webů provozovatelů, kvalita vody podle krajské hygienické stanice.</p></div>` : '';
  const body = `${crumbs(items)}
<header class="page-head wrap">
  <p class="eyebrow">${esc(k.name)} · sezóna ${season}</p>
  <h1>${esc(C?.h1 || 'Přírodní koupaliště ' + k.loc)}</h1>
  ${C ? `<div class="lead">${typo(C.intro)}</div>` : `<p class="lead">Přehled ${list.length} ${plural(list.length, 'místa', 'míst', 'míst')} ke koupání ${esc(k.loc)}, kde kvalitu vody pravidelně kontrolují hygienici – ${types.join(', ')}. U každého najdete poslední rozbor, historii za 5 let a počasí.</p>`}
  ${statCards(list)}
</header>
${explorer({ list, preset: { kraj: k.slug }, title: C ? `Mapa přírodních koupališť ${k.loc}` : `Mapa koupališť – ${k.short}` })}
${content}
<section class="wrap section">
  <div class="sec-head"><h2>${k.slug === 'praha' ? 'Koupání podle částí Prahy' : 'Koupání podle okresů'}</h2></div>
  ${districtCards(list)}
</section>
<section class="wrap section section-split">
  <div><h2>${C ? `Časté otázky o koupání ${esc(k.loc)}` : `Časté otázky – ${esc(k.short)}`}</h2>${C ? typo(faqBlock(faq)) : faqBlock(faq)}</div>
  <aside class="guide-card"><h3>Další kraje</h3><ul class="link-list">${kraje.filter((x) => x.slug !== k.slug).map((x) => `<li><a href="/kraj/${x.slug}/">${esc(x.short)}</a></li>`).join('')}</ul></aside>
</section>`;
  write(`/kraj/${k.slug}/`, layout({
    title: C?.title || `Přírodní koupaliště ${k.loc} (${season}) – mapa a kvalita vody | ${SITE.short}`,
    desc: C?.description || `${list.length} ${plural(list.length, 'místo', 'místa', 'míst')} ke koupání ${k.loc}: přehrady, rybníky, biotopy a jezera. Oficiální rozbory vody, historie kvality, sinice a počasí na mapě.`,
    url: `/kraj/${k.slug}/`, body, map: true, schema: [crumbSchema(items), faqSchema(faq)],
  }));

  for (const o of okresy) buildOkres(k, o, list.filter((s) => s.okres === o));
}

function buildOkres(k, okres, list) {
  const url = okresUrl(list[0]);
  const where = `v okrese ${okres}`;
  const items = [['Domů', '/'], [k.short, `/kraj/${k.slug}/`], [`Okres ${okres}`, url]];
  const faq = areaFaq(list, where);
  const others = sites.filter((s) => s.kraj === k.slug && s.okres !== okres);
  const otherOkresy = [...new Map(others.map((s) => [s.okres, s])).values()].sort((a, b) => a.okres.localeCompare(b.okres, 'cs'));
  const body = `${crumbs(items)}
<header class="page-head wrap">
  <p class="eyebrow">${esc(k.name)} · okres ${esc(okres)}</p>
  <h1>Koupání ${esc(where)}</h1>
  <p class="lead">${list.length} ${plural(list.length, 'sledované místo', 'sledovaná místa', 'sledovaných míst')} ke koupání ${esc(where)} s oficiálním hodnocením kvality vody od krajské hygienické stanice.</p>
  ${statCards(list)}
</header>
${explorer({ list, preset: { kraj: k.slug, okres: list[0].okresSlug }, title: `Mapa – okres ${okres}` })}
<section class="wrap section section-split">
  <div><h2>Časté otázky</h2>${faqBlock(faq)}</div>
  <aside class="guide-card"><h3>Další okresy – ${esc(k.short)}</h3><ul class="link-list">${otherOkresy.map((s) => `<li><a href="${okresUrl(s)}">${esc(s.okres)}</a></li>`).join('') || '<li>Žádné další</li>'}</ul></aside>
</section>`;
  write(url, layout({
    title: `Koupání ${where} – přírodní koupaliště a kvalita vody | ${SITE.short}`,
    desc: `Kde se koupat ${where} (${k.name}): ${list.slice(0, 3).map((s) => s.name).join(', ')}${list.length > 3 ? ' a další' : ''}. Aktuální rozbory vody a mapa.`,
    url, body, map: true, schema: [crumbSchema(items), faqSchema(faq)],
    noindex: list.length < 2, // okres s jediným místem jen opakuje detail koupaliště
  }));
}

// ---------- detail ----------
function buildDetail(s) {
  const t = TYPES[s.type], Q = QUALITY[s.q], k = s.k, x = s.extra;
  const nearby = sites.filter((o) => o !== s).map((o) => ({ o, d: haversine(s, o) })).sort((a, b) => a.d - b.d).slice(0, 4);
  const items = [['Domů', '/'], [k.short, `/kraj/${k.slug}/`], [`Okres ${s.okres}`, okresUrl(s)], [s.name, `/koupaliste/${s.slug}/`]];
  const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${s.lat.toFixed(5)},${s.lng.toFixed(5)}`;
  const mapy = `https://mapy.com/fnc/v1/route?end=${s.lng.toFixed(5)},${s.lat.toFixed(5)}`;
  const gps = `${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}`;
  const nSeason = s.seasonEvals.length;
  const unverified = x && !x.overeno ? '<span class="tag tag-warn">Doplněno redakcí · čeká na ověření</span>' : x?.overenoDatum ? `<span class="tag">Ověřeno ${fmtDate(x.overenoDatum)}</span>` : '';

  // nová šablona: místo s redakčním obsahem v data/obsah/mista/{slug}.json
  const placeFile = path.join(ROOT, 'data/obsah/mista', s.slug + '.json');
  if (fs.existsSync(placeFile)) {
    const P = JSON.parse(fs.readFileSync(placeFile, 'utf8'));
    const r = renderPlace(s, P, {
      season, updated, gmaps, mapy, gps, sites, seasonChart, yearsChart, faqBlock,
      crumbs: crumbs(items), media: media(s, 'hero'), credit: s.photo ? credit(s.photo) : '',
      nearbyCards: nearby.map(({ o, d }) => card(o).replace('<span class="card-dist"></span>', `<span class="card-dist">${fmtKm(d)}</span>`)).join(''),
    });
    const nearbyJson = `<script type="application/json" id="nearby-data">${JSON.stringify([...s.points.map((p) => ({ lat: p.lat, lng: p.lng, q: p.last && +p.last.date.slice(0, 4) === season ? p.last.q : 0, name: s.name, main: true })), ...nearby.map(({ o }) => ({ slug: o.slug, name: o.name, lat: o.lat, lng: o.lng, q: o.q }))])}</script>`;
    write(`/koupaliste/${s.slug}/`, layout({
      title: x?.seoTitle || P.title, desc: x?.seoDescription || P.description,
      url: `/koupaliste/${s.slug}/`, body: r.body + nearbyJson, map: true,
      schema: [...r.schema, crumbSchema(items), faqSchema(r.faq)],
    }));
    return;
  }

  const safety = [];
  if (s.q >= 3) safety.push(['alert', `${Q.tip} Sinice mohou způsobit vyrážku, záněty spojivek i zažívací potíže.`]);
  if (s.stale) safety.push(['alert', s.monitoring === 'mz' ? `V sezóně ${season} se zde kvalita vody neměřila. Před koupáním posuďte vodu sami (průhlednost, zbarvení).` : 'O kvalitě vody zde nemáme oficiální data. Před koupáním posuďte vodu sami (průhlednost, zbarvení).']);
  if (s.type === 'lom' || s.type === 'jezero') safety.push(['depth', 'Hluboká a pod hladinou studenější voda. Neskákejte do neznámé vody.']);
  if (s.type === 'reka') safety.push(['wave', 'Tekoucí voda: pozor na proud, jezy a kolísání hladiny po deštích.']);
  if (x && !x.amenities?.includes('plavcik')) safety.push(['buoy', 'Bez plavčíka, koupání je na vlastní nebezpečí.']);
  safety.push(['drop', 'Kvalita vody se mezi odběry může rychle změnit, hlavně po vlnách veder. Zelená, zakalená voda = do vody nelezte.']);

  const faq = s.monitoring !== 'mz' ? [
    [x?.nameLoc ? `Je voda ${x.nameLoc} vhodná ke koupání?` : `Je voda v lokalitě ${s.name} vhodná ke koupání?`, esc(monText(s))],
    ['Kde zjistím aktuální stav vody?', s.zdroj ? `Informace o místě uvádí <a href="${s.zdroj.url}" target="_blank" rel="noopener">${esc(s.zdroj.nazev)}</a>. U koupališť s provozovatelem se ptejte přímo na místě – provozovatel musí výsledky rozborů zveřejňovat.` : 'U provozovatele nebo na webu krajské hygienické stanice.'],
  ] : [
    [x?.nameLoc ? `Je voda ${x.nameLoc} vhodná ke koupání?` : `Je voda v lokalitě ${s.name} vhodná ke koupání?`, s.lastDate ?`Při posledním odběru ${fmtDate(s.lastDate)} hygienici vodu hodnotili stupněm ${s.q || 'X'}: ${Q.long.toLowerCase()}. ${s.stale ? '' : Q.tip}` : 'Pro toto místo nemáme žádné měření.'],
    ['Jak často se tu kvalita vody měří?', `V sezóně ${season} proběhlo ${nSeason} ${plural(nSeason, 'měření', 'měření', 'měření')}${s.points.length > 1 ? ` na ${s.points.length} odběrových místech` : ''}. Celkem od roku ${s.firstYear || '–'} evidujeme ${s.totalEvals} rozborů.`],
    ['Jaká tu byla voda v minulých letech?', s.reliability != null ? `Za posledních 5 sezón vyhovělo ${s.reliability} % rozborů (stupeň 1 nebo 2).${s.reliability >= 90 ? ' Jde o místo s dlouhodobě spolehlivou vodou.' : s.reliability < 60 ? ' Kvalita zde v létě často kolísá.' : ''}` : 'Pro dlouhodobé hodnocení zatím nemáme dostatek měření.'],
  ];
  if (s.operator) faq.push(['Kdo místo provozuje?', `Provozovatelem je ${esc(s.operator.name)}.`]);
  if (x?.fee !== undefined) faq.push([`Kolik stojí vstup?`, x.fee ? `Vstupné je ${esc(x.fee)} (orientační cena pro dospělého).` : 'Vstup je zdarma.']);
  if (x?.dog !== undefined) faq.push(['Můžu sem vzít psa?', x.dog ? 'Ano, psi jsou povoleni. Držte je mimo hlavní pláž.' : 'Ne, vstup se psy není povolen.']);

  const facts = [
    ['Typ vody', t.label], [s.monitoring === 'mz' ? 'Kategorie (MZ ČR)' : 'Sledování kvality', s.officialType], ['Okres', s.okres], ['Kraj', k.name],
    ['Provozovatel', s.operator?.name || 'neuveden'], ['Sledováno od', s.firstYear || '–'], ['Rozborů celkem', s.totalEvals], ['GPS', gps],
  ];
  const xFacts = x ? [
    ...('fee' in x ? [['Vstupné', x.fee || 'Zdarma']] : []),
    ...('dog' in x ? [['Pes', x.dog ? 'Povolen' : 'Zakázán']] : []),
    ['Otevírací doba', x.hours], ['Hloubka', x.depth], ['Dno a pláž', x.bottom], ['Vstup do vody', x.entry], ['Sezóna', x.season],
  ].filter(([, v]) => v) : [];

  const schema = [
    { '@context': 'https://schema.org', '@type': ['TouristAttraction', 'Place'], name: s.name, description: desc(s), url: `${SITE.domain}/koupaliste/${s.slug}/`,
      geo: { '@type': 'GeoCoordinates', latitude: +s.lat.toFixed(5), longitude: +s.lng.toFixed(5) },
      address: { '@type': 'PostalAddress', addressRegion: k.name, addressLocality: s.okres, addressCountry: 'CZ' },
      publicAccess: true, ...(s.photo ? { image: s.photo.src } : {}), ...(x ? { isAccessibleForFree: !x.fee, amenityFeature: Object.keys(AMENITIES).map((a) => ({ '@type': 'LocationFeatureSpecification', name: AMENITIES[a].label, value: !!x.amenities?.includes(a) })) } : {}) },
    crumbSchema(items), faqSchema(faq),
  ];

  const scale = [1, 2, 3, 4, 5].map((q) => `<li class="${q === s.q ? 'on' : ''}" style="--qc:${QUALITY[q].color}"><b>${q}</b><span>${QUALITY[q].short}</span></li>`).join('');
  const pointsTable = s.points.length > 1 ? `<h3 class="h-sub">Odběrová místa (${s.points.length})</h3><ul class="points">${s.points.map((p) => { const pq = p.last && +p.last.date.slice(0, 4) === season ? p.last.q : 0; return `<li><i style="background:${QUALITY[pq].color}"></i><span>${esc(p.title)}</span><em>${p.last ? `${QUALITY[p.last.q].short} · ${fmtDate(p.last.date)}` : 'bez měření'}</em></li>`; }).join('')}</ul>` : '';

  const body = `${crumbs(items)}
<article class="detail" data-lat="${s.lat.toFixed(5)}" data-lng="${s.lng.toFixed(5)}" data-slug="${s.slug}" data-q="${s.q}">
<header class="d-hero wrap">
  <figure class="d-art">${media(s, 'hero')}${s.photo ? `<figcaption>${credit(s.photo)}</figcaption>` : ''}</figure>
  <div class="d-title">
    <div class="tags"><a class="tag" href="/typ/${t.slug}/">${t.label}</a><a class="tag" href="/kraj/${k.slug}/">${esc(k.short)}</a><a class="tag" href="${okresUrl(s)}">okres ${esc(s.okres)}</a></div>
    <h1>${esc(s.name)}</h1>
    <p class="d-loc">${icon('pin')}okres ${esc(s.okres)} · ${esc(k.name)}</p>
    <div class="d-actions">
      <a class="btn btn-accent" href="${gmaps}" target="_blank" rel="noopener">${icon('nav')}Navigovat</a>
      <a class="btn btn-ghost" href="${mapy}" target="_blank" rel="noopener">${icon('map')}Mapy.com</a>
      <button class="btn btn-ghost" type="button" data-fav="${s.slug}">${icon('heart')}<span>Uložit</span></button>
      <button class="btn btn-ghost" type="button" data-share>${icon('share')}Sdílet</button>
    </div>
  </div>
</header>

<nav class="jump wrap" aria-label="Obsah stránky"><a href="#voda">Stav vody</a><a href="#historie">Historie</a><a href="#pocasi">Počasí</a><a href="#info">Informace</a>${x ? '<a href="#vybaveni">Vybavení</a>' : ''}<a href="#doprava">Cesta</a><a href="#bezpecnost">Bezpečnost</a><a href="#faq">Otázky</a><a href="#okoli">V okolí</a></nav>

<div class="d-grid wrap">
  <div class="d-main">
    <section class="d-sec"><p class="d-lead">${esc(desc(s))}</p>
      ${x?.description ? `<p>${esc(autoDesc(s))}</p>` : ''}</section>

    <section class="d-sec" id="voda"><h2>${icon('drop')}Stav a kvalita vody</h2>
      ${s.monitoring !== 'mz' ? `<p class="note">${icon('alert')}${esc(monText(s))}</p>` : s.stale ? `<p class="note">${icon('alert')}V sezóně ${season} se zde neměřilo. Zobrazujeme poslední známý odběr${s.lastDate ? ` z ${fmtDate(s.lastDate)}` : ''}.</p>` : ''}
      <div class="water-card" style="--qc:${Q.color}">
        <div class="wc-main"><span class="wc-num">${s.q || '–'}</span><div><b>${Q.long}</b><p>${Q.tip}</p></div></div>
        <dl class="wc-facts">
          <div><dt>Poslední odběr</dt><dd>${fmtDate(s.lastDate)}</dd></div>
          <div><dt>Nejhorší v sezóně ${season}</dt><dd>${s.worstSeason ? `${s.worstSeason} (${QUALITY[s.worstSeason].short.toLowerCase()})` : '–'}</dd></div>
          <div><dt>Odběrů v sezóně</dt><dd>${nSeason}×</dd></div>
        </dl>
      </div>
      <ol class="scale">${scale}</ol>
      ${pointsTable}
      <p class="muted small">${s.zdroj ? `Zdroj informací o místě: <a href="${s.zdroj.url}" target="_blank" rel="noopener">${esc(s.zdroj.nazev)}</a>.` : `Zdroj: krajská hygienická stanice (${esc(k.name)}) prostřednictvím MZ ČR. Hodnocení podle vyhlášky č. 238/2011 Sb.`} <a href="/kvalita-vody/">Jak číst kvalitu vody →</a></p>
    </section>

    <section class="d-sec" id="historie"><h2>${icon('calendar')}Historie kvality vody</h2>
      ${s.monitoring !== 'mz' ? '<p class="muted">Pro toto místo nemáme v národní databázi žádné rozbory, historii proto nelze zobrazit.</p>' : `<h3 class="h-sub">Odběry v sezóně ${season}</h3>
      ${seasonChart(s)}
      <h3 class="h-sub">Posledních 5 sezón</h3>
      ${yearsChart(s)}
      <p class="rel-line">${s.reliability != null ? `<b>${s.reliability} %</b> rozborů za 5 let bylo ve stupni 1–2 (vhodná voda).` : 'Pro dlouhodobé hodnocení zatím nemáme dost měření.'}</p>`}
    </section>

    <section class="d-sec" id="pocasi"><h2>${icon('sun')}Počasí na místě</h2>
      <div class="weather" data-weather><p class="muted">Načítám předpověď…</p></div>
      <p class="muted small">Živá předpověď Open-Meteo pro GPS ${gps}.</p>
    </section>

    <section class="d-sec" id="info"><h2>${icon('list')}Klíčové informace</h2>
      <dl class="facts">${facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}${a === 'GPS' ? ` <button class="link-btn" type="button" data-copy="${gps}">${icon('copy')}Kopírovat</button>` : ''}</dd></div>`).join('')}</dl>
    </section>

    ${x ? `<section class="d-sec" id="vybaveni"><h2>${icon('tent')}Vybavení a praktické informace</h2>
      ${unverified}
      ${xFacts.length ? `<dl class="facts">${xFacts.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}
      ${x.feeDetail ? `<p class="note-plain">${esc(x.feeDetail)}</p>` : ''}
      ${x.amenities?.length ? `<ul class="amen">${Object.entries(AMENITIES).filter(([key]) => !x.overeno || x.amenities.includes(key)).map(([key, a]) => `<li class="${x.amenities.includes(key) ? 'yes' : 'no'}">${icon(a.icon)}<span>${a.label}</span></li>`).join('')}</ul>` : ''}
      ${x.note ? `<p>${esc(x.note)}</p>` : ''}
      ${x.web ? `<p>Web provozovatele: <a href="${x.web}" target="_blank" rel="noopener">${esc(x.web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a></p>` : ''}
      ${x.sources?.length ? `<p class="muted small">Zdroje: ${x.sources.map((z) => `<a href="${z.url}" target="_blank" rel="noopener">${esc(z.nazev)}</a>`).join(', ')}. Ceny a otevírací doba platí pro sezónu 2026, před návštěvou je ověřte u provozovatele.</p>` : ''}
    </section>` : ''}

    <section class="d-sec" id="doprava"><h2>${icon('nav')}Jak se tam dostat</h2>
      <div class="route">
        <div>${icon('car')}<div><b>Autem</b><p>${x?.parking ? esc(x.parking) + '. ' : ''}Navigace na GPS <span class="mono">${gps}</span>: <a href="${gmaps}" target="_blank" rel="noopener">Google Maps</a> · <a href="${mapy}" target="_blank" rel="noopener">Mapy.com</a>.</p></div></div>
        ${x?.mhd ? `<div>${icon('bus')}<div><b>Veřejnou dopravou</b><p>${esc(x.mhd)}.</p></div></div>` : ''}
      </div>
      <div class="d-map" role="region" aria-label="Mapa polohy"></div>
    </section>

    <section class="d-sec" id="bezpecnost"><h2>${icon('alert')}Bezpečnost</h2>
      <ul class="tips">${safety.map(([ic, txt]) => `<li>${icon(ic)}${esc(txt)}</li>`).join('')}</ul>
    </section>

    <section class="d-sec" id="faq"><h2>Časté otázky</h2>${faqBlock(faq)}</section>
  </div>

  <aside class="d-aside">
    <div class="glance" style="--qc:${Q.color}">
      <h2>Na první pohled</h2>
      ${qBadge(s.q, true)}
      <ul>
        <li>${icon('calendar')}<span>Poslední odběr</span><b>${fmtDate(s.lastDate)}</b></li>
        <li>${icon('drop')}<span>Čistá za 5 let</span><b>${s.reliability != null ? s.reliability + ' %' : '–'}</b></li>
        <li>${icon('list')}<span>Odběrů ${season}</span><b>${nSeason}×</b></li>
        ${x?.fee !== undefined ? `<li>${icon('ticket')}<span>Vstup</span><b>${esc(x.fee || 'Zdarma')}</b></li>` : ''}
        ${x?.dog !== undefined ? `<li>${icon('paw')}<span>Pes</span><b>${x.dog ? 'Ano' : 'Ne'}</b></li>` : ''}
        <li>${icon('sun')}<span>Vzduch teď</span><b data-air>…</b></li>
      </ul>
      <a class="btn btn-accent btn-block" href="${gmaps}" target="_blank" rel="noopener">${icon('nav')}Navigovat sem</a>
      <p class="muted small">Data MZ ČR aktualizována ${updated}. <a href="mailto:${SITE.email}?subject=${encodeURIComponent('Oprava: ' + s.name)}">Nahlásit chybu</a></p>
    </div>
  </aside>
</div>

<section class="wrap section" id="okoli">
  <div class="sec-head"><h2>Další koupání v okolí</h2></div>
  <div class="grid-cards grid-4">${nearby.map(({ o, d }) => card(o).replace('<span class="card-dist"></span>', `<span class="card-dist">${fmtKm(d)}</span>`)).join('')}</div>
</section>
</article>
<script type="application/json" id="nearby-data">${JSON.stringify([...s.points.map((p) => ({ lat: p.lat, lng: p.lng, q: p.last && +p.last.date.slice(0, 4) === season ? p.last.q : 0, name: p.title, main: true })), ...nearby.map(({ o }) => ({ slug: o.slug, name: o.name, lat: o.lat, lng: o.lng, q: o.q }))])}</script>`;

  write(`/koupaliste/${s.slug}/`, layout({
    title: x?.seoTitle || `${s.name} – kvalita vody ${season}, koupání | ${SITE.short}`,
    desc: x?.seoDescription || `${s.name} (okres ${s.okres}): ${Q.long.toLowerCase()}${s.lastDate ? ` (odběr ${fmtDate(s.lastDate)})` : ''}.${s.reliability != null ? ` Za 5 let vyhovělo ${s.reliability} % rozborů.` : ''} Historie kvality, počasí a cesta.`,
    url: `/koupaliste/${s.slug}/`, body, map: true, schema,
  }));
}

// ---------- typ ----------
function buildType(key, t) {
  const list = sites.filter((s) => s.type === key);
  if (!list.length) return;
  const items = [['Domů', '/'], [t.plural, `/typ/${t.slug}/`]];
  const byKraj = kraje.map((k) => [k, list.filter((s) => s.kraj === k.slug)]).filter(([, l]) => l.length);
  const body = `${crumbs(items)}
<header class="page-head wrap">
  <p class="eyebrow">Typ koupání</p>
  <h1>${t.h1}</h1>
  <p class="lead">${t.intro}</p>
  ${statCards(list)}
</header>
${explorer({ list, preset: { type: key }, title: `${t.plural} na mapě` })}
<section class="wrap section"><div class="sec-head"><h2>${t.plural} podle krajů</h2></div>
<div class="okresy">${byKraj.map(([k, l]) => `<div class="okres"><h3><a href="/kraj/${k.slug}/">${esc(k.name)}</a></h3><ul>${l.map((s) => listRow(s, `${esc(s.okres)} · ${lastLine(s)}`)).join('')}</ul></div>`).join('')}</div></section>`;
  write(`/typ/${t.slug}/`, layout({
    title: `${t.h1} v Česku – mapa a kvalita vody | ${SITE.short}`,
    desc: `${t.intro} Mapa ${list.length} míst s oficiálními rozbory vody.`,
    url: `/typ/${t.slug}/`, body, map: true, schema: [crumbSchema(items)],
  }));
}

// ---------- kraje, oblíbené, průvodce ----------
function buildKrajeIndex() {
  const items = [['Domů', '/'], ['Kraje', '/kraje/']];
  const body = `${crumbs(items)}<header class="page-head wrap"><h1>Koupání podle krajů</h1><p class="lead">Vyberte kraj a zobrazte všechna přírodní koupaliště, jejich kvalitu vody a historii měření.</p></header>
<section class="wrap section"><div class="kraje-grid">${kraje.map((k) => { const l = sites.filter((s) => s.kraj === k.slug); return `<a class="kraj-card" href="/kraj/${k.slug}/"><span class="kc-name">${esc(k.name)}</span><span class="kc-meta">${l.length} ${plural(l.length, 'místo', 'místa', 'míst')}</span><span class="kc-bar">${l.map((s) => `<i style="background:${QUALITY[s.q].color}"></i>`).join('')}</span></a>`; }).join('')}</div></section>`;
  write('/kraje/', layout({ title: `Přírodní koupaliště podle krajů | ${SITE.short}`, desc: 'Přehled přírodních koupališť ve všech 14 krajích ČR s oficiální kvalitou vody.', url: '/kraje/', body, schema: [crumbSchema(items)] }));
}

function buildFav() {
  const body = `${crumbs([['Domů', '/'], ['Oblíbené', '/oblibene/']])}<header class="page-head wrap"><h1>Moje oblíbená koupaliště</h1><p class="lead">Místa, která jste si uložili srdíčkem. Ukládají se jen ve vašem prohlížeči.</p></header>
<section class="wrap section"><div class="grid-cards" data-favlist>${sites.map(card).join('')}</div><p class="ex-empty" data-favempty hidden>Zatím nemáte nic uloženo. <a href="/#mapa">Projděte mapu →</a></p></section>`;
  write('/oblibene/', layout({ title: `Oblíbená koupaliště | ${SITE.short}`, desc: 'Vaše uložená koupaliště.', url: '/oblibene/', body }));
}

function buildGuide() {
  const items = [['Domů', '/'], ['Kvalita vody', '/kvalita-vody/']];
  const body = `${crumbs(items)}<header class="page-head wrap"><p class="eyebrow">Průvodce</p><h1>Jak číst kvalitu vody ke koupání</h1><p class="lead">Krajské hygienické stanice během sezóny pravidelně odebírají vzorky a hodnotí vodu na pětistupňové škále. Tady je, co jednotlivé stupně znamenají.</p></header>
<section class="wrap section prose">
  <ol class="scale scale-big">${[1, 2, 3, 4, 5, 0].map((q) => `<li style="--qc:${QUALITY[q].color}" class="on"><b>${q || 'X'}</b><span><strong>${QUALITY[q].long}</strong> · ${sites.filter((s) => s.q === q).length} míst<br>${QUALITY[q].tip}</span></li>`).join('')}</ol>
  <h2 id="sinice">Sinice: co to je a jak je poznat</h2>
  <p>Sinice (cyanobakterie) se přemnožují v teplé, stojaté vodě bohaté na živiny, typicky v rybnících a přehradách v červenci a srpnu. Mohou způsobit kožní vyrážky, záněty spojivek a zažívací potíže. Nejcitlivější jsou malé děti, alergici a lidé s oslabenou imunitou. Právě přemnožení sinic je nejčastějším důvodem horšího hodnocení (stupně 3–5).</p>
  <ul class="tips"><li>${icon('drop')}Voda je zelená, zakalená, na hladině mohou být zelené „šmouhy“.</li><li>${icon('depth')}Test průhlednosti: vstupte po kolena, a pokud nevidíte na chodidla, do vody nelezte.</li><li>${icon('shower')}Po koupání se vždy osprchujte čistou vodou.</li></ul>
  <h2>Odkud data pocházejí</h2>
  <p>Monitoring koupacích vod zajišťují krajské hygienické stanice a souhrnně je zveřejňuje Ministerstvo zdravotnictví ČR (portál koupaci-vody.cz). Sledování probíhá zpravidla od začátku června do konce srpna. Naše data jsme naposledy aktualizovali ${updated}; mimo sezónu zobrazujeme poslední známé měření.</p>
  <h2>Co je „dlouhodobě čistá voda“</h2>
  <p>U každého místa počítáme, kolik procent rozborů za posledních 5 sezón dopadlo stupněm 1 nebo 2. Jedno špatné měření může být náhoda, dlouhodobý podíl ukazuje, kde se dá na vodu spolehnout.</p>
</section>`;
  write('/kvalita-vody/', layout({ title: `Kvalita vody ke koupání – stupně 1–5 a sinice | ${SITE.short}`, desc: 'Co znamená hodnocení kvality vody 1 až 5, jak poznat sinice a odkud pocházejí data hygieniků.', url: '/kvalita-vody/', body, schema: [crumbSchema(items)] }));
}

function buildCredits() {
  const items = [['Domů', '/'], ['Autoři fotografií', '/autori-fotek/']];
  const list = sites.filter((s) => s.photo);
  const body = `${crumbs(items)}<header class="page-head wrap"><h1>Autoři fotografií</h1><p class="lead">Fotografie míst pocházejí z Wikimedia Commons a jsou použity pod svobodnými licencemi. Děkujeme všem autorům. U míst bez vhodné fotky zobrazujeme ilustraci.</p></header>
<section class="wrap section"><div class="credits"><table><thead><tr><th>Místo</th><th>Autor</th><th>Licence</th><th>Soubor</th></tr></thead><tbody>${list.map((s) => `<tr><td><a href="/koupaliste/${s.slug}/">${esc(s.name)}</a></td><td>${esc(s.photo.author)}</td><td>${s.photo.licenseUrl ? `<a href="${s.photo.licenseUrl}" target="_blank" rel="noopener">${esc(s.photo.license)}</a>` : esc(s.photo.license)}</td><td><a href="${s.photo.page}" target="_blank" rel="noopener">${esc(s.photo.file.replace(/^File:/, ''))}</a></td></tr>`).join('')}</tbody></table></div></section>`;
  write('/autori-fotek/', layout({ title: `Autoři fotografií | ${SITE.short}`, desc: 'Seznam autorů a licencí fotografií použitých na webu.', url: '/autori-fotek/', body, schema: [crumbSchema(items)] }));
}

function buildAbout() {
  const items = [['Domů', '/'], ['O webu a kontakt', '/o-webu/']];
  const official = sites.filter((s) => s.monitoring === 'mz').length;
  const mail = `<a href="mailto:${SITE.email}">${SITE.email}</a>`;
  const body = `${crumbs(items)}<header class="page-head wrap"><p class="eyebrow">O webu</p><h1>${SITE.name}</h1><p class="lead">Přehledný katalog přírodních koupališť, přehrad, rybníků, lomů a biotopů v celé České republice s oficiálními údaji o kvalitě vody na jednom místě.</p></header>
<section class="wrap section prose">
  <h2>Co tu najdete</h2>
  <p>Katalog obsahuje ${sites.length} míst ke koupání v přírodě. U ${official} z nich pravidelně sledují kvalitu vody krajské hygienické stanice. Zobrazujeme poslední rozbor, historii měření za 5 let a podíl vyhovujících rozborů. U ostatních míst uvádíme, kdo kvalitu vody sleduje, případně že ji nesleduje nikdo.</p>
  <h2>Odkud bereme data</h2>
  <ul class="tips">
    <li>${icon('drop')}<span><strong>Kvalita vody:</strong> Ministerstvo zdravotnictví ČR a krajské hygienické stanice (otevřená služba, ze které čerpá i portál koupaci-vody.cz). V koupací sezóně data aktualizujeme denně.</span></li>
    <li>${icon('list')}<span><strong>Další místa:</strong> weby krajských hygienických stanic a seznamy koupacích vod MZ ČR.</span></li>
    <li>${icon('map')}<span><strong>Mapy:</strong> © Seznam.cz a.s. a další (Mapy.com), polohy částečně z OpenStreetMap.</span></li>
    <li>${icon('sun')}<span><strong>Počasí:</strong> Open-Meteo.</span></li>
    <li>${icon('heart')}<span><strong>Fotografie:</strong> Wikimedia Commons pod svobodnými licencemi (<a href="/autori-fotek/">seznam autorů</a>).</span></li>
  </ul>
  <h2>Upozornění</h2>
  <p>Informace na webu mají pouze informativní charakter. Kvalita vody se mezi jednotlivými odběry může rychle změnit, zejména v horkém počasí. Za aktuální stav odpovídají hygienici a provozovatelé koupališť. Před koupáním vždy posuďte stav vody a dbejte bezpečnostních pokynů na místě. Koupání v přírodě je na vlastní nebezpečí.</p>
  <h2>Kontakt</h2>
  <p>Našli jste chybu, chybí vám tu oblíbené místo, nebo máte fotku koupaliště, kterou byste rádi poskytli? Napište nám na ${mail}.</p>
</section>`;
  write('/o-webu/', layout({ title: `O webu a kontakt | ${SITE.short}`, desc: `${SITE.name}: odkud bereme data o kvalitě vody, upozornění a kontakt.`, url: '/o-webu/', body, schema: [crumbSchema(items)] }));
}

// ---------- run ----------
// data pro klienta až zde – používají desc() a další funkce definované výše
const CLIENT_JSON = JSON.stringify(clientData());
const DATA_V = createHash('sha1').update(CLIENT_JSON).digest('hex').slice(0, 8);
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
fs.cpSync(path.join(ROOT, 'assets'), path.join(DIST, 'assets'), { recursive: true });
fs.mkdirSync(path.join(DIST, 'data'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'data/mista.json'), CLIENT_JSON);

buildHome();
kraje.forEach(buildKraj);
sites.forEach(buildDetail);
Object.entries(TYPES).forEach(([k, t]) => buildType(k, t));
buildKrajeIndex();
buildFav();
buildGuide();
buildCredits();
buildAbout();

// 404 – Cloudflare Pages ji servíruje automaticky pro neexistující adresy
fs.writeFileSync(path.join(DIST, '404.html'), layout({
  title: `Stránka nenalezena | ${SITE.short}`, desc: 'Stránka nenalezena.', url: '/404',
  body: `<header class="page-head wrap" style="padding-top:48px"><p class="eyebrow">Chyba 404</p><h1>Tady se koupat nedá</h1><p class="lead">Stránku jsme nenašli – možná se přesunula nebo jste se překlepli v adrese.</p><p><a class="btn btn-accent" href="/">Zpět na mapu koupališť</a> <a class="btn btn-ghost" href="/kraje/">Koupání podle krajů</a></p></header>`,
}).replace('<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"'));

fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.filter((u) => u !== '/oblibene/').map((u) => `  <url><loc>${SITE.domain}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
// Cloudflare Pages: soubory s otiskem verze v adrese (?v=…) nebo s neměnným obsahem si prohlížeč smí držet rok
fs.writeFileSync(path.join(DIST, '_headers'), ['/assets/fonts/*', '/assets/vendor/*', '/assets/style.css', '/assets/app.js', '/data/mista.json']
  .map((p) => `${p}\n  Cache-Control: public, max-age=31536000, immutable`).join('\n') + '\n');
// 301 ze starých adres míst (doplňky: oldSlugs)
fs.writeFileSync(path.join(DIST, '_redirects'), sites.flatMap((s) => (s.extra?.oldSlugs || []).flatMap((o) => [`/koupaliste/${o}/ /koupaliste/${s.slug}/ 301`, `/koupaliste/${o} /koupaliste/${s.slug}/ 301`])).join('\n') + '\n');
// favicony: /favicon.ico v kořeni (prohlížeče i Google se ptají právě tam) a manifest pro Android
fs.copyFileSync(path.join(ROOT, 'assets/favicon/favicon.ico'), path.join(DIST, 'favicon.ico'));
fs.writeFileSync(path.join(DIST, 'site.webmanifest'), JSON.stringify({
  name: SITE.name, short_name: SITE.short, start_url: '/', display: 'standalone', background_color: '#fbf8f2', theme_color: '#0f4f4c',
  icons: [192, 512].map((s) => ({ src: `/assets/favicon/favicon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
}) + '\n');
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nDisallow: /oblibene/\nSitemap: ${SITE.domain}/sitemap.xml\n`);
console.log(`Hotovo: ${sitemap.length} stránek, ${sites.length} míst (sezóna ${season}) v /dist`);
