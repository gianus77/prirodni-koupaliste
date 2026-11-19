// Vizuální bloky pro redakční obsah krajů (data/obsah/kraje/{kraj}.json → sections[].type)
// Typy: html (výchozí), places, zigzag, compare, transit, nearby
import { TYPES, QUALITY, icon, esc, fmtKm, haversine } from './lib.mjs';

// Česká typografie: nezlomitelná mezera za jednopísmennými předložkami/spojkami a mezi číslem a jednotkou
export function typo(html) {
  const fix = (t) => {
    for (let i = 0; i < 2; i++) t = t.replace(/(^|[\s(„])([vkszouaiVKSZOUAI])\s+(?=\S)/g, '$1$2 ');
    return t.replace(/(\d)\s+(%|°C|km|m²|m|ha|Kč|cm|hodin|let|míst|minut)(?=[\s,.;:)]|$)/g, '$1 $2');
  };
  return ('>' + html + '<').replace(/>([^<]+)</g, (m, t) => '>' + fix(t) + '<').slice(1, -1);
}

export const TYPE_ICON = { biotop: 'leaf', rybnik: 'wave', prehrada: 'wave', jezero: 'drop', piskovna: 'sun', reka: 'wave', lom: 'depth', koupaliste: 'buoy' };
const relColor = (r) => (r == null ? '#8a9499' : r >= 85 ? '#1f9d55' : r >= 65 ? '#d99a0b' : '#e0612b');
const bySlug = (sites, slug) => {
  const s = sites.find((x) => x.slug === slug);
  if (!s) throw new Error(`Obsah kraje odkazuje na neexistující místo: ${slug}`);
  return s;
};
const h2 = (t, cls = '') => `<h2 class="blk-h2 ${cls}">${esc(t)}</h2>`;

// ---------- místa: tabulka + karty ----------
function places(sec, sites) {
  const rows = sec.items.map((it) => {
    const s = bySlug(sites, it.slug);
    const rel = it.rel ?? (s.reliability != null ? `${s.reliability} %` : 'nové místo');
    const relNum = s.reliability;
    return `<tr>
      <td><a href="/koupaliste/${s.slug}/"><span class="tq" style="--qc:${QUALITY[s.q].color}"></span>${esc(it.title || s.name)}</a></td>
      <td>${esc(it.typeLabel || TYPES[s.type].label.toLowerCase())}</td>
      <td>${esc(it.fee)}</td>
      <td>${relNum != null ? `<span class="tbar" style="--v:${relNum};--c:${relColor(relNum)}"><i></i></span><b>${relNum}&nbsp;%</b>` : `<span class="muted">${esc(rel)}</span>`}</td>
    </tr>`;
  }).join('');
  const cards = sec.items.map((it, i) => {
    const s = bySlug(sites, it.slug);
    const Q = QUALITY[s.q];
    return `<article class="pcard" data-reveal style="--qc:${Q.color};--d:${(i % 2) * 80}ms">
      <div class="pcard-top">
        <span class="pcard-ic">${icon(TYPE_ICON[s.type] || 'wave')}</span>
        <div><h3>${esc(it.title || s.name)}</h3><span class="pcard-type">${esc(TYPES[s.type].label)} · ${esc(s.okres)}</span></div>
      </div>
      <div class="pcard-chips">
        <span class="chip-q"><i></i>${esc(Q.short)}</span>
        ${it.fee ? `<span>${icon('ticket')}${esc(it.fee)}</span>` : ''}
        ${s.reliability != null ? `<span>${icon('drop')}${s.reliability}&nbsp;% čistá</span>` : ''}
      </div>
      <p>${typo(esc(it.text))}</p>
      ${it.cta ? `<a class="pcard-cta" href="/koupaliste/${s.slug}/">${esc(it.cta)}<span aria-hidden="true">→</span></a>` : ''}
    </article>`;
  }).join('');
  return `<section class="blk blk-places">${h2(sec.h2)}<div class="blk-intro">${typo(sec.html || '')}</div>
  <div class="table-wrap" data-reveal><table class="cmp cmp-v2"><thead><tr><th>Místo</th><th>Typ vody</th><th>Vstupné 2026</th><th>Čistá voda za 5 let</th></tr></thead><tbody>${rows}</tbody></table></div>
  ${sec.note ? `<p class="muted small">${typo(sec.note)}</p>` : ''}
  <div class="pcards">${cards}</div></section>`;
}

// ---------- zigzag: text + vizuál střídavě vlevo a vpravo ----------
function visual(v, sites) {
  if (v.kind === 'bars') {
    return `<div class="viz viz-bars"><span class="viz-ic">${icon(v.icon || 'flask')}</span><b class="viz-title">${esc(v.title)}</b>
      <ul>${v.items.map((item) => { const [slug, label] = Array.isArray(item) ? item : [item]; const s = bySlug(sites, slug); const r = s.reliability ?? 0; return `<li><a href="/koupaliste/${s.slug}/">${esc(label || s.name.replace(/^(Přírodní koupaliště|Koupaliště|Vodní nádrž) /, ''))}</a><span class="vbar" style="--v:${r};--c:${relColor(s.reliability)}"><i></i></span><b>${s.reliability != null ? r + '&nbsp;%' : '–'}</b></li>`; }).join('')}</ul>
      ${v.caption ? `<small>${esc(v.caption)}</small>` : ''}</div>`;
  }
  if (v.kind === 'tickets') {
    return `<div class="viz viz-tickets">${v.items.map(([slug, label], i) => { const s = bySlug(sites, slug); return `<a class="ticket" href="/koupaliste/${s.slug}/" style="--d:${i * 90}ms"><span class="ticket-price">0&nbsp;Kč</span><span class="ticket-name">${esc(s.name)}</span><span class="ticket-sub">${esc(label)}</span></a>`; }).join('')}</div>`;
  }
  if (v.kind === 'features') {
    return `<div class="viz viz-features"><span class="viz-ic">${icon(v.icon || 'child')}</span><b class="viz-title">${esc(v.title)}</b>
      <ul>${v.items.map(([slug, feat, ic]) => { const s = bySlug(sites, slug); return `<li><span class="f-ic">${icon(ic || 'check')}</span><span><a href="/koupaliste/${s.slug}/">${esc(s.name)}</a><small>${esc(feat)}</small></span></li>`; }).join('')}</ul></div>`;
  }
  return '';
}
function zigzag(sec, sites) {
  const side = sec.side === 'right' ? 'zz-right' : 'zz-left';
  return `<section class="blk zz ${side}">
    <div class="zz-viz" data-reveal data-from="${sec.side === 'right' ? 'right' : 'left'}">${visual(sec.visual, sites)}</div>
    <div class="zz-text" data-reveal data-from="${sec.side === 'right' ? 'left' : 'right'}">${h2(sec.h2)}${typo(sec.html)}</div>
  </section>`;
}

// ---------- srovnání dvou možností ----------
function compare(sec) {
  return `<section class="blk blk-compare">${h2(sec.h2, 'center')}${sec.html ? `<div class="blk-intro center">${typo(sec.html)}</div>` : ''}
  <div class="cmp-cards">${sec.cols.map((c, i) => `${i === 1 ? '<span class="vs" aria-hidden="true">vs</span>' : ''}<div class="cmp-card cmp-${i ? 'b' : 'a'}" data-reveal data-from="${i ? 'right' : 'left'}">
    <span class="cmp-ic">${icon(c.icon)}</span><h3>${esc(c.title)}</h3><p>${typo(esc(c.text))}</p>
    <ul>${c.points.map((p) => `<li>${icon('check')}${typo(esc(p))}</li>`).join('')}</ul>
    ${c.examples ? `<p class="cmp-ex"><b>V Praze:</b> ${c.examples}</p>` : ''}
  </div>`).join('')}</div></section>`;
}

// ---------- MHD a doprava ----------
function transit(sec, sites) {
  return `<section class="blk blk-transit">${h2(sec.h2, 'center')}${sec.html ? `<div class="blk-intro center">${typo(sec.html)}</div>` : ''}
  <div class="tr-cards">${sec.items.map((it, i) => { const s = bySlug(sites, it.slug); return `<div class="tr-card" data-reveal style="--d:${i * 80}ms">
    <div class="tr-head"><span class="tr-ic tr-${it.mode}">${icon(it.mode === 'tram' ? 'tram' : it.mode === 'bike' ? 'bike' : 'bus')}</span><a href="/koupaliste/${s.slug}/">${esc(it.title || s.name)}</a></div>
    ${it.lines?.length ? `<div class="tr-lines">${it.lines.map((l) => `<span class="ln ln-${it.mode}">${esc(l)}</span>`).join('')}</div>` : ''}
    <p>${typo(esc(it.text))}</p></div>`; }).join('')}</div></section>`;
}

// ---------- nejbližší místa za hranicí (trasa s kilometrovníkem) ----------
function nearby(sec, sites) {
  const from = sec.from; // { lat, lng }
  const items = sec.items.map(([slug, where]) => { const s = bySlug(sites, slug); return { s, where, d: haversine(from, s) }; }).sort((a, b) => a.d - b.d);
  return `<section class="blk blk-nearby">${h2(sec.h2, 'center')}<div class="blk-intro center">${typo(sec.html)}</div>
  <ol class="route-line">${items.map(({ s, where, d }, i) => `<li data-reveal style="--d:${i * 60}ms">
    <span class="km">${Math.round(d)}<small>km</small></span>
    <a class="rl-card" href="/koupaliste/${s.slug}/">
      <span class="rl-ic">${icon(TYPE_ICON[s.type] || 'wave')}</span>
      <span class="rl-txt"><b>${esc(s.name)}</b><small>${esc(where)}</small></span>
      <span class="rl-rel" style="--c:${relColor(s.reliability)}">${s.reliability != null ? `${s.reliability}&nbsp;%<small>čistá voda</small>` : '–'}</span>
    </a></li>`).join('')}</ol>
  ${sec.note ? `<p class="muted small center">${typo(sec.note)}</p>` : ''}</section>`;
}

export function renderSections(C, sites) {
  return C.sections.map((sec) => {
    switch (sec.type) {
      case 'places': return places(sec, sites);
      case 'zigzag': return zigzag(sec, sites);
      case 'compare': return compare(sec);
      case 'transit': return transit(sec, sites);
      case 'nearby': return nearby(sec, sites);
      default: return `<section class="blk blk-html">${h2(sec.h2)}${typo(sec.html)}</section>`;
    }
  }).join('\n');
}
