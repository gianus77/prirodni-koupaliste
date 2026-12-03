// Šablona detailu koupaliště s redakčním obsahem (data/obsah/mista/{slug}.json)
// Sekce: prices, hours, occupancy, quality, howitworks, sauna, facilities, kids, transport, versus, html
import { SITE, TYPES, QUALITY, icon, esc, fmtDate, plural } from './lib.mjs';
import { typo } from './components.mjs';

const relColor = (r) => (r == null ? '#8a9499' : r >= 85 ? '#1f9d55' : r >= 65 ? '#d99a0b' : '#e0612b');
const h2 = (sec) => `<h2 class="pl-h2"><span class="pl-h2-ic">${icon(sec.icon || 'drop')}</span>${esc(sec.h2)}</h2>`;
const ICONS = { vstupne: 'ticket', cenik: 'ticket', pribeh: 'calendar', 'oteviraci-doba': 'calendar', obsazenost: 'sun', 'kvalita-vody': 'dropCheck', 'jak-funguje': 'leaf', sauna: 'temp', areal: 'list', deti: 'child', doprava: 'nav', srovnani: 'wave' };
const MODE_IC = { train: 'tram', bus: 'bus', car: 'car', bike: 'bike', walk: 'walk', boat: 'boat' };
const ext = (url, html, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${url}" target="_blank" rel="noopener">${html}</a>`;

// ---------- jednotlivé sekce ----------
const S = {
  prices(sec) {
    const tabs = sec.tabs.map((t, i) => `<button type="button" role="tab" id="${sec.id}-t${i}" aria-controls="${sec.id}-p${i}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}>${esc(t.label)}</button>`).join('');
    const panels = sec.tabs.map((t, i) => `<div class="pl-panel" role="tabpanel" id="${sec.id}-p${i}" aria-labelledby="${sec.id}-t${i}"${i ? ' hidden' : ''}>
      <table class="pl-table"><thead><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${t.rows.map((r) => `<tr>${r.map((c, j) => (j ? `<td data-l="${esc(t.cols[j])}">${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table>
      ${t.note ? `<p class="pl-note">${typo(t.note)}</p>` : ''}</div>`).join('');
    return `${typo(sec.html)}<div class="pl-tabs" data-tabs><div class="pl-tablist" role="tablist">${tabs}</div>${panels}</div>
      ${sec.tip ? `<p class="pl-tip">${icon('check')}<span>${typo(sec.tip)}</span></p>` : ''}
      ${sec.source ? `<p class="muted small">${sec.source}</p>` : ''}`;
  },

  hours(sec) {
    return `${typo(sec.html)}<div class="pl-hours">
      <div class="pl-live" data-live-card><span class="pl-live-dot"></span><div><b data-live-title>Otevírací doba</b><span data-live-sub>Stav podle aktuálního času v Praze</span></div></div>
      <ul class="pl-hrs">${sec.rows.map((r) => `<li data-reveal><span class="pl-hrs-ic">${icon(r.icon || 'calendar')}</span><b>${esc(r.label)}</b><span>${typo(esc(r.time))}</span></li>`).join('')}</ul></div>
      ${sec.note ? `<p class="muted small">${typo(sec.note)}</p>` : ''}`;
  },

  occupancy(sec) {
    return `<div class="pl-occ"><div>${typo(sec.html)}
      ${ext(sec.webcam, `${icon('sun')}Otevřít webkameru`, 'btn btn-accent')}</div>
      <ul class="pl-occ-tips">${sec.tips.map(([ic, t, d], i) => `<li data-reveal style="--d:${i * 70}ms"><span>${icon(ic)}</span><div><b>${esc(t)}</b><small>${typo(esc(d))}</small></div></li>`).join('')}</ul></div>`;
  },

  quality(sec, s, h) {
    const Q = QUALITY[s.q];
    const scale = [1, 2, 3, 4, 5].map((q) => `<li class="${q === s.q ? 'on' : ''}" style="--qc:${QUALITY[q].color}"><b>${q}</b><span>${QUALITY[q].short}</span></li>`).join('');
    return `${typo(h.fill(sec.html))}
      <div class="water-card" style="--qc:${Q.color}">
        <div class="wc-main"><span class="wc-num">${s.q || '–'}</span><div><b>${Q.long}</b><p>${Q.tip}</p></div></div>
        <dl class="wc-facts">
          <div><dt>Poslední odběr</dt><dd>${fmtDate(s.lastDate)}</dd></div>
          <div><dt>Nejhorší v sezóně ${h.season}</dt><dd>${s.worstSeason ? `${s.worstSeason} (${QUALITY[s.worstSeason].short.toLowerCase()})` : 'bez odběru'}</dd></div>
          <div><dt>Odběrů v sezóně</dt><dd>${s.seasonEvals.length}×</dd></div>
        </dl>
      </div>
      <ol class="scale">${scale}</ol>
      <h3 class="h-sub">Odběry v sezóně ${h.season}</h3>${h.seasonChart(s)}
      <h3 class="h-sub">Posledních 5 sezón</h3>${h.yearsChart(s)}
      ${sec.temp ? `<div class="pl-temp">${icon('temp')}<div>${typo(sec.temp)}</div></div>` : ''}
      <p class="muted small">Zdroj: ${s.kraj === 'praha' ? 'Hygienická stanice hl. m. Prahy' : 'krajská hygienická stanice'} prostřednictvím MZ ČR, data aktualizována ${h.updated}. Hodnocení podle vyhlášky č. 238/2011 Sb. <a href="/kvalita-vody/">Jak číst kvalitu vody</a></p>`;
  },

  howitworks(sec) {
    const dg = sec.diagram || { a: [sec.steps[0][1], sec.steps[0][2].split(',')[0]], b: [sec.steps[1][1], 'rostliny a štěrk, ' + sec.steps[1][2].split(',')[0]] };
    const svg = `<svg class="pl-flow" viewBox="0 0 640 230" role="img" aria-label="Schéma: voda proudí z koupacího jezera do čisticího jezera s rostlinami a zpět">
      <defs><linearGradient id="plw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7fe0d2"/><stop offset="1" stop-color="#17736c"/></linearGradient>
      <linearGradient id="plg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#bfe6c7"/><stop offset="1" stop-color="#4f9a63"/></linearGradient></defs>
      <rect x="20" y="70" width="270" height="120" rx="60" fill="url(#plw)"/>
      <rect x="350" y="95" width="270" height="70" rx="35" fill="url(#plg)"/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${380 + i * 34} 120 q6 -26 0 -44 M${380 + i * 34} 120 q-10 -18 -14 -30" stroke="#2e7a45" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}
      <path class="pl-flow-a" d="M250 80 C 300 30, 360 30, 410 90" fill="none" stroke="#0f4f4c" stroke-width="3" stroke-dasharray="7 7"/>
      <path class="pl-flow-a" d="M410 170 C 360 220, 300 220, 250 180" fill="none" stroke="#0f4f4c" stroke-width="3" stroke-dasharray="7 7"/>
      <path d="M404 82 l8 10 l-12 3 z M256 188 l-10 -6 l11 -6 z" fill="#0f4f4c"/>
      <text x="155" y="124" text-anchor="middle" class="pl-flow-t">${esc(dg.a[0])}</text><text x="155" y="150" text-anchor="middle" class="pl-flow-s">${esc(dg.a[1])}</text>
      <text x="485" y="190" text-anchor="middle" class="pl-flow-t pl-dark">${esc(dg.b[0])}</text><text x="485" y="212" text-anchor="middle" class="pl-flow-s pl-dark">${esc(dg.b[1])}</text>
      <text x="330" y="26" text-anchor="middle" class="pl-flow-s pl-dark">voda odtéká k čištění</text><text x="330" y="224" text-anchor="middle" class="pl-flow-s pl-dark">čistá se vrací</text>
    </svg>`;
    const c = sec.compare;
    return `<div class="pl-how"><div>${typo(sec.html)}</div><figure class="pl-how-viz" data-reveal>${svg}</figure></div>
      <ul class="pl-steps">${sec.steps.map(([ic, t, d], i) => `<li data-reveal style="--d:${i * 80}ms"><span>${icon(ic)}</span><b>${esc(t)}</b><small>${typo(esc(d))}</small></li>`).join('')}</ul>
      ${c ? `<h3 class="h-sub">${esc(c.h3)}</h3><div class="pl-vs2">${[c.a, c.b].map((x, i) => `<div class="pl-vs2-c ${i ? 'b' : 'a'}" data-reveal data-from="${i ? 'right' : 'left'}"><b>${esc(x.title)}</b><ul>${x.points.map((p) => `<li>${icon(i ? 'dropX' : 'check')}${typo(esc(p))}</li>`).join('')}</ul></div>`).join('')}</div>` : ''}`;
  },

  sauna(sec) {
    return `${typo(sec.html)}<div class="pl-sauna">
      <div class="pl-sauna-c" data-reveal data-from="left"><h3>${icon('ticket')}Ceník sauny</h3><ul class="pl-pl">${sec.prices.map(([a, b]) => `<li><span>${typo(esc(a))}</span><i></i><b>${typo(esc(b))}</b></li>`).join('')}</ul></div>
      <div class="pl-sauna-c pl-sauna-dark" data-reveal data-from="right"><h3>${icon('calendar')}Kdy je otevřeno</h3><ul class="pl-pl">${sec.hours.map(([a, b]) => `<li><span>${esc(a)}</span><i></i><b>${typo(esc(b))}</b></li>`).join('')}</ul>
        <p class="pl-sauna-live" data-sauna-live></p></div></div>
      ${sec.note ? `<p class="pl-note">${typo(sec.note)}</p>` : ''}`;
  },

  facilities(sec) {
    return `${typo(sec.html)}<ul class="pl-fac">${sec.items.map(([ic, t, d, no], i) => `<li data-reveal style="--d:${(i % 4) * 60}ms" class="${no || ic === 'paw' ? 'no' : ''}"><span>${icon(ic)}</span><b>${esc(t)}</b><small>${typo(esc(d))}</small></li>`).join('')}</ul>`;
  },

  kids(sec) {
    return `<div class="pl-kids${sec.depth ? '' : ' pl-kids-1'}"><div>${typo(sec.html)}<ul class="pl-checks">${sec.points.map((p) => `<li>${icon('check')}${typo(p)}</li>`).join('')}</ul></div>
      ${sec.depth ? `<figure class="pl-depth" data-reveal aria-label="Hloubka vody v jednotlivých částech jezera">${sec.depth.map(([d, who, pct]) => `<div style="--h:${pct}"><i></i><b>${esc(d)}</b><small>${esc(who)}</small></div>`).join('')}</figure>` : ''}</div>`;
  },

  transport(sec, s, h) {
    const tabs = sec.tabs.map((t, i) => `<button type="button" role="tab" id="${sec.id}-t${i}" aria-controls="${sec.id}-p${i}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}>${icon(MODE_IC[t.mode] || 'nav')}${esc(t.label)}</button>`).join('');
    const panels = sec.tabs.map((t, i) => `<div class="pl-panel" role="tabpanel" id="${sec.id}-p${i}" aria-labelledby="${sec.id}-t${i}"${i ? ' hidden' : ''}>
      ${t.lines?.length ? `<div class="tr-lines">${t.lines.map((l) => `<span class="ln ln-${t.mode === 'train' ? 'tram' : t.mode}">${esc(l)}</span>`).join('')}</div>` : ''}
      <p>${typo(esc(t.text))}</p></div>`).join('');
    return `${typo(sec.html)}<div class="pl-tr">
      <div><p class="pl-addr">${icon('pin')}<span><b>${esc(sec.address)}</b><small>GPS ${h.gps} <button class="link-btn" type="button" data-copy="${h.gps}">${icon('copy')}Kopírovat</button></small></span></p>
      <div class="pl-tabs" data-tabs><div class="pl-tablist" role="tablist">${tabs}</div>${panels}</div>
      <p class="pl-nav-btns">${ext(h.gmaps, `${icon('nav')}Google Maps`, 'btn btn-accent')} ${ext(h.mapy, `${icon('map')}Mapy.com`, 'btn btn-ghost')}</p></div>
      <div class="d-map pl-map" role="region" aria-label="Mapa polohy"></div></div>`;
  },

  versus(sec, s, h) {
    const o = h.sites.find((x) => (x.ids.includes(+sec.other) || x.ids.includes(sec.other)));
    return `${typo(sec.html)}<div class="table-wrap" data-reveal><table class="pl-table pl-vs"><thead><tr><th></th><th>${esc(s.name)}</th><th>${o ? `<a href="/koupaliste/${o.slug}/">${esc(o.name)}</a>` : 'Lhotka'}</th></tr></thead>
      <tbody>${sec.rows.map(([a, b, c]) => `<tr><th scope="row">${esc(a)}</th><td data-l="${esc(s.name)}">${typo(esc(h.fill(b)))}</td><td data-l="${esc(o?.name || '')}">${typo(esc(h.fill(c, o)))}</td></tr>`).join('')}</tbody></table></div>
      ${o ? `<p><a class="pl-more" href="/koupaliste/${o.slug}/">Podívat se na ${esc(o.name)} ${icon('nav')}</a></p>` : ''}`;
  },

  story(sec) {
    return `${typo(sec.html)}<ol class="pl-story">${sec.items.map(([y, t], i) => `<li data-reveal style="--d:${(i % 4) * 60}ms"><b>${esc(y)}</b><span>${typo(esc(t))}</span></li>`).join('')}</ol>`;
  },

  cards(sec) {
    return `${typo(sec.html)}${sec.stats ? `<ul class="pl-stats">${sec.stats.map(([v, l], i) => `<li data-reveal style="--d:${i * 60}ms"><b>${esc(v)}</b><span>${esc(l)}</span></li>`).join('')}</ul>` : ''}
      <div class="pl-cards">${sec.cards.map((c, i) => `<article class="pl-card${c.negative ? ' pl-card-no' : ''}" data-reveal data-from="${i % 2 ? 'right' : 'left'}"><h3><span>${icon(c.icon)}</span>${esc(c.title)}</h3><p>${typo(esc(c.text))}</p>${c.points ? `<ul class="pl-checks">${c.points.map((x) => `<li>${icon(c.negative ? 'cross' : 'check')}${typo(esc(x))}</li>`).join('')}</ul>` : ''}</article>`).join('')}</div>`;
  },

  html(sec) { return typo(sec.html); },
};

// ---------- KPI dlaždice ----------
function kpis(P, s) {
  return `<div class="kpis pl-kpis">${P.kpis.map((k) => {
    if (k.kind === 'quality') {
      const r = s.reliability;
      return `<a class="kpi kpi-rel" href="#kvalita-vody" style="--rc:${relColor(r)}"><span class="kpi-ring" style="--p:${r ?? 0}"><b><span data-count="${r ?? 0}">${r ?? 0}</span>&nbsp;%</b></span><span class="kpi-label">${icon('dropCheck')}${k.label ? typo(esc(k.label)) : 'čistá voda za 5 let'}</span></a>`;
    }
    if (k.kind === 'lastq') {
      const Q = QUALITY[s.q];
      return `<a class="kpi" href="#kvalita-vody"><span class="kpi-ic" style="background:color-mix(in srgb, ${Q.color} 16%, #fff);color:${Q.color}">${icon('dropCheck')}</span><span class="kpi-num">${s.q || '–'}<small> ${esc(k.unit || 'stupeň')}</small></span><span class="kpi-label">${k.label ? typo(esc(k.label.replace('{date}', fmtDate(s.lastDate)).replace('{q}', Q.short.toLowerCase()))) : `${esc(Q.short.toLowerCase())}, odběr ${fmtDate(s.lastDate)}`}</span></a>`;
    }
    if (k.kind === 'status') {
      return `<a class="kpi pl-kpi-status" href="#oteviraci-doba" data-live-kpi><span class="kpi-ic">${icon('calendar')}</span><span class="kpi-num kpi-num-sm" data-live-short>Otevírací doba</span><span class="kpi-label" data-live-kpi-sub>podle sezóny</span></a>`;
    }
    return `<a class="kpi" href="${k.href || '#'}"><span class="kpi-ic">${icon(k.icon)}</span><span class="kpi-num">${k.pre ? `<small>${esc(k.pre)}</small> ` : ''}${esc(k.value)}<small> ${esc(k.unit)}</small></span><span class="kpi-label">${typo(esc(k.label))}</span></a>`;
  }).join('')}</div>`;
}

// ---------- celá stránka ----------
export function renderPlace(s, P, h) {
  const fill = (txt, other) => String(txt).replace(/\{(\w+)\}/g, (m, k) => {
    const n = s.seasonEvals.length, ok = s.seasonEvals.filter((e) => e.q <= 2).length;
    const v = {
      season: h.season, nSeason: n, reliability: s.reliability ?? 'nedostatek dat', firstYear: s.firstYear, totalEvals: s.totalEvals,
      otherReliability: other?.reliability ?? 'nedostatek dat', lastQ: `${s.q} (${QUALITY[s.q].short.toLowerCase()})`,
      seasonVerdict: !n ? `V sezóně ${h.season} se zde zatím neměřilo.` : ok === n ? `V sezóně ${h.season} vyhověl${n === 1 ? '' : 'o'} ${n === 1 ? 'jediný rozbor' : `všech ${n} ${plural(n, 'rozbor', 'rozbory', 'rozborů')}`}${s.worstSeason === 1 ? ' a voda měla vždy nejlepší stupeň 1' : ''}.` : `V sezóně ${h.season} vyhovělo ${ok} z ${n} rozborů.`,
    }[k];
    return v ?? m;
  });
  h = { ...h, fill };
  const faq = P.faq.map(([q, a]) => [q, fill(a)]);
  const secs = P.sections.map((sec) => ({ ...sec, icon: sec.icon || ICONS[sec.id] }));
  const nav = [...secs.map((x) => [x.id, x.nav || x.h2]), ['faq', 'Otázky'], ['pocasi', 'Počasí']];

  const body = `${h.crumbs}
<article class="detail pl" data-lat="${s.lat.toFixed(5)}" data-lng="${s.lng.toFixed(5)}" data-slug="${s.slug}" data-q="${s.q}">
<header class="pl-hero">
  <div class="wrap pl-hero-in">
    <div class="pl-hero-txt">
      <p class="pl-eyebrow">${icon('leaf')}${esc(P.eyebrow || TYPES[s.type].label)}</p>
      <h1>${esc(P.h1 || s.name)}</h1>
      <p class="pl-lead">${typo(esc(P.lead))}</p>
      <p class="pl-chip" data-live-chip><span class="pl-live-dot"></span><span data-live-chiptext>Zjišťuji, jestli je otevřeno</span></p>
      <div class="d-actions">
        ${ext(h.gmaps, `${icon('nav')}Navigovat`, 'btn btn-accent')}
        ${P.schema?.sameAs?.[0] ? ext(P.schema.sameAs[0], /facebook\.com/.test(P.schema.sameAs[0]) ? `${icon('share')}Facebook koupaliště` : `${icon('map')}Web provozovatele`, 'btn btn-glass') : ''}
        <button class="btn btn-glass" type="button" data-fav="${s.slug}">${icon('heart')}<span>Uložit</span></button>
        <button class="btn btn-glass" type="button" data-share>${icon('share')}Sdílet</button>
      </div>
    </div>
    <figure class="pl-hero-art">${h.media}${s.photo ? `<figcaption>${h.credit}</figcaption>` : ''}
      <div class="pl-hero-q" style="--qc:${QUALITY[s.q].color}"><i></i><span><b>${esc(s.lastDate ? QUALITY[s.q].short : 'Bez úředních rozborů')}</b><small>${s.lastDate ? `poslední odběr ${fmtDate(s.lastDate)}` : 'hygienici vodu nesledují'}</small></span></div></figure>
  </div>
  <svg class="pl-hero-wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30 C 240 60 480 0 720 26 S 1200 56 1440 22 V60 H0Z"/></svg>
</header>

<div class="wrap">${kpis(P, s)}</div>

<nav class="pl-jump" aria-label="Obsah stránky"><div class="wrap"><div class="pl-jump-in">${nav.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('')}</div></div></nav>

<div class="wrap pl-grid">
  <div class="pl-main">
    ${secs.map((sec) => `<section class="pl-sec pl-s-${sec.type}" id="${sec.id}">${h2(sec)}${(S[sec.type] || S.html)(sec, s, h)}</section>`).join('\n    ')}
    <section class="pl-sec" id="faq"><h2 class="pl-h2"><span class="pl-h2-ic">${icon('list')}</span>Časté otázky o ${esc(P.faqName || 'Biotopu Radotín')}</h2>${h.faqBlock(faq)}</section>
    <section class="pl-sec" id="pocasi"><h2 class="pl-h2"><span class="pl-h2-ic">${icon('sun')}</span>Počasí ${esc(P.weatherWhere || 'na místě')}</h2>
      <div class="weather" data-weather><p class="muted">Načítám předpověď…</p></div>
      <p class="muted small">Živá předpověď Open-Meteo pro GPS ${h.gps}.</p></section>
    ${P.sources?.length ? `<p class="muted small pl-src">Zdroje: ${P.sources.map((z) => ext(z.url, esc(z.nazev))).join(', ')}. Ověřeno ${fmtDate(P.updated)}. Ceny a otevírací doba se mohou změnit, před cestou je ověřte u provozovatele. <a href="mailto:${SITE.email}?subject=${encodeURIComponent('Oprava: ' + s.name)}">Nahlásit chybu</a></p>` : ''}
  </div>
  <aside class="pl-aside">
    <div class="pl-side">
      <div class="pl-side-live" data-live-card><span class="pl-live-dot"></span><div><b data-live-title>Otevírací doba</b><span data-live-sub></span></div></div>
      <ul class="pl-links">${(P.links || []).map((l) => `<li>${ext(l.url, `<span>${icon(l.icon)}</span><b>${esc(l.label)}<small>${esc(l.sub)}</small></b>`)}</li>`).join('')}</ul>
      <p class="pl-side-air">${icon('sun')}Vzduch teď <b data-air>…</b></p>
      ${ext(h.gmaps, `${icon('nav')}Navigovat sem`, 'btn btn-accent btn-block')}
    </div>
  </aside>
</div>

<section class="wrap section" id="okoli">
  <div class="sec-head"><h2>${esc(P.nearbyH2 || 'Další koupání v okolí')}</h2></div>
  <div class="grid-cards grid-4">${h.nearbyCards}</div>
</section>
</article>
<nav class="pl-bar" aria-label="Rychlé akce">
  ${ext(h.gmaps, `${icon('nav')}<span>Navigovat</span>`)}
  ${P.bar ? `<a href="${P.bar.href}">${icon(P.bar.icon)}<span>${esc(P.bar.label)}</span></a>` : `<a href="#${(P.sections.find((x) => x.type === 'prices') || { id: 'vstupne' }).id}">${icon('ticket')}<span>Ceník</span></a>`}
  ${P.links?.[0] ? ext(P.links[0].url, `${icon(P.links[0].icon)}<span>${esc(P.links[0].label)}</span>`) : ''}
</nav>
<script type="application/json" id="place-status">${JSON.stringify(P.status || {})}</script>`;

  // strukturovaná data: koupaliště jako místní podnik s otevírací dobou, cenami a provozovatelem
  const sc = P.schema || {};
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const ohs = [
    ...(P.status?.pool || []).flatMap((p) => (p.days ? Object.entries(p.days).map(([d, [o, c]]) => [[DAYS[+d]], o, c]) : [[DAYS.slice(1).concat(DAYS[0]), p.open, p.close]]).map(([dw, o, c]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: dw, opens: o, closes: c, ...(p.from ? { validFrom: p.from } : {}), validThrough: p.to }))),
  ];
  const sauna = P.status?.sauna;
  const schema = {
    '@context': 'https://schema.org',
    '@type': sc.type || ['PublicSwimmingPool', 'TouristAttraction'],
    '@id': `${SITE.domain}/koupaliste/${s.slug}/#misto`,
    name: s.name, description: P.lead, url: `${SITE.domain}/koupaliste/${s.slug}/`,
    ...(sc.telephone ? { telephone: sc.telephone } : {}), ...(sc.email ? { email: sc.email } : {}),
    address: { '@type': 'PostalAddress', ...sc.address, addressCountry: 'CZ' },
    geo: { '@type': 'GeoCoordinates', latitude: +s.lat.toFixed(5), longitude: +s.lng.toFixed(5) },
    hasMap: h.gmaps,
    ...(sc.priceRange ? { priceRange: sc.priceRange, currenciesAccepted: 'CZK', paymentAccepted: sc.payment || 'Hotovost, platební karta' } : {}),
    isAccessibleForFree: !!sc.free, publicAccess: true, petsAllowed: sc.pets ?? s.extra?.dog === true,
    ...(ohs.length ? { openingHoursSpecification: ohs } : {}),
    ...(sc.sameAs ? { sameAs: sc.sameAs } : {}),
    ...(s.photo ? { image: s.photo.src } : {}),
    amenityFeature: (P.sections.find((x) => x.type === 'facilities' && x.amenity !== false)?.items || []).map(([ic, t, , no]) => ({ '@type': 'LocationFeatureSpecification', name: t, value: !(no || ic === 'paw') })),
    ...(sc.operator ? { parentOrganization: { '@type': 'Organization', name: sc.operator } } : {}),
    ...(sauna ? { containsPlace: { '@type': 'SportsActivityLocation', name: sauna.name || 'Sauna', openingHoursSpecification: Object.entries(sauna.days).map(([d, [o, c]]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[+d], opens: o, closes: c, validFrom: sauna.from, validThrough: sauna.to })) } } : {}),
    additionalProperty: [
      { '@type': 'PropertyValue', name: 'Kvalita vody (poslední odběr)', value: QUALITY[s.q].short, ...(s.lastDate ? { description: `odběr ${s.lastDate}` } : {}) },
      ...(s.reliability != null ? [{ '@type': 'PropertyValue', name: 'Vyhovující rozbory za 5 let', value: s.reliability, unitText: '%' }] : []),
    ],
  };
  const page = {
    '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${SITE.domain}/koupaliste/${s.slug}/`, url: `${SITE.domain}/koupaliste/${s.slug}/`,
    name: P.title || s.name, inLanguage: 'cs', dateModified: P.updated, about: { '@id': schema['@id'] },
    hasPart: secs.map((x) => ({ '@type': 'WebPageElement', name: x.h2, url: `${SITE.domain}/koupaliste/${s.slug}/#${x.id}` })),
  };
  return { body, faq, schema: [schema, page] };
}
