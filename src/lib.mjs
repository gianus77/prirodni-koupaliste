// Sdílené konstanty a pomocné funkce pro generátor webu.

export const SITE = {
  name: 'Přírodní koupání v Česku',
  short: 'Přírodní koupání', // do titulků stránek (kratší, s klíčovým slovem)
  tagline: 'Přírodní koupaliště v Česku',
  email: 'adamgiang.c@gmail.com',
  domain: 'https://prirodni-koupaliste.cz',
  season: 2026,
  // Klíč k Mapy.com API – nastavuje se jako proměnná prostředí MAPY_API_KEY (Cloudflare Pages → Settings → Variables).
  // Bez klíče (lokální vývoj) se použijí veřejné dlaždice OpenStreetMap.
  mapyKey: process.env.MAPY_API_KEY || '',
};

export const TYPES = {
  rybnik:   { label: 'Rybník',             plural: 'Rybníky',               slug: 'rybniky',  h1: 'Koupání v rybnících',             intro: 'Rybníky se v létě rychle prohřejí a často mají pozvolný písčitý vstup – ideální pro rodiny s dětmi. Kvůli mělké vodě je ale u nich vyšší riziko sinic.' },
  lom:      { label: 'Zatopený lom',       plural: 'Zatopené lomy',         slug: 'lomy',     h1: 'Koupání v zatopených lomech',     intro: 'Lomy lákají průzračnou, hlubokou a chladnější vodou. Bývají vhodnější pro zdatné plavce – břehy mohou být strmé a kamenité.' },
  prehrada: { label: 'Přehrada',           plural: 'Přehrady a nádrže',     slug: 'prehrady', h1: 'Koupání na přehradách',           intro: 'Velké vodní nádrže nabízejí pláže, půjčovny, kempy i vodní sporty. Kvalita vody se během léta může měnit – sledujte aktuální rozbory.' },
  biotop:   { label: 'Koupací biotop',     plural: 'Přírodní biotopy',      slug: 'biotopy',  h1: 'Přírodní koupací biotopy',        intro: 'Biotopy čistí vodu pomocí rostlin a filtrů místo chloru. Spojují pohodlí koupaliště s přírodní vodou a pravidelně mají plavčíka.' },
  piskovna: { label: 'Pískovna',           plural: 'Pískovny a štěrkovny',  slug: 'piskovny', h1: 'Koupání v pískovnách a štěrkovnách', intro: 'Zatopené pískovny mají typicky písčité pláže a čistou vodu. Často jsou zázemím velkých rekreačních areálů.' },
  jezero:   { label: 'Jezero',             plural: 'Jezera',                slug: 'jezera',   h1: 'Koupání v jezerech',              intro: 'Česká jezera vznikla většinou rekultivací po těžbě uhlí. Mají velmi čistou a hlubokou vodu a moderně upravené pláže.' },
  reka:     { label: 'Řeka',               plural: 'Řeky',                  slug: 'reky',     h1: 'Koupání v řekách',                intro: 'Koupání v tekoucí vodě je osvěžující, ale pozor na proud, jezy a kolísání hladiny po deštích.' },
  koupaliste: { label: 'Přírodní koupaliště', plural: 'Přírodní koupaliště', slug: 'prirodni-koupaliste', h1: 'Přírodní koupaliště', intro: 'Upravená koupaliště s přírodní vodou – zpravidla se zázemím, vstupným a provozovatelem, který odpovídá za kvalitu vody.' },
};

export const QUALITY = {
  1: { short: 'Vhodná ke koupání',          long: 'Voda vhodná ke koupání', color: '#1f9d55', tip: 'Voda je bez omezení vhodná ke koupání.' },
  2: { short: 'Vhodná, zhoršené vlastnosti', long: 'Voda vhodná ke koupání se zhoršenými vlastnostmi', color: '#7cae2f', tip: 'Koupat se lze, voda může být méně průhledná nebo zbarvená.' },
  3: { short: 'Zhoršená jakost',            long: 'Zhoršená jakost vody', color: '#d99a0b', tip: 'Citlivější osoby (děti, alergici) by se měly koupání vyhnout. Po koupání se osprchujte.' },
  4: { short: 'Nevhodná ke koupání',        long: 'Voda nevhodná ke koupání', color: '#e0612b', tip: 'Koupání se nedoporučuje, hrozí kožní a alergické reakce.' },
  5: { short: 'Nebezpečná ke koupání',      long: 'Voda nebezpečná ke koupání', color: '#c62f2f', tip: 'Hygienici koupání zakazují. Do vody nevstupujte.' },
  0: { short: 'Neměřeno',                   long: 'Měření nebylo provedeno', color: '#8a9499', tip: 'V poslední sezóně zde hygienici kvalitu vody neměřili, aktuální stav proto neznáme.' },
};

export const AMENITIES = {
  wc:          { label: 'WC',               icon: 'wc' },
  sprchy:      { label: 'Sprchy',           icon: 'shower' },
  obcerstveni: { label: 'Občerstvení',      icon: 'cup' },
  parkovani:   { label: 'Parkoviště',       icon: 'parking' },
  pujcovna:    { label: 'Půjčovna lodí',    icon: 'boat' },
  plavcik:     { label: 'Plavčík',          icon: 'buoy' },
  detske:      { label: 'Dětský koutek',    icon: 'child' },
  nudi:        { label: 'Nudistická pláž',  icon: 'sun' },
  bezbarier:   { label: 'Bezbariérový',     icon: 'wheel' },
  kemp:        { label: 'Kemp',             icon: 'tent' },
  molo:        { label: 'Molo',             icon: 'pier' },
};

const ICONS = {
  wc: '<circle cx="7" cy="5" r="1.6"/><path d="M7 8v12M4.5 10h5M17 8l-3 8h6l-3-8M17 16v4M12 3v18"/>',
  shower: '<path d="M5 21V8a4 4 0 0 1 8 0"/><path d="M9.5 11h7M11 14v1M13.5 15v1M16 14v1M12 18v1M15 18v1"/>',
  cup: '<path d="M5 8h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V8Z"/><path d="M16 9h2a2 2 0 0 1 0 4h-2M8 3v2M11 3v2"/>',
  parking: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3"/>',
  boat: '<path d="M3 15h18l-3 4H6l-3-4Z"/><path d="M12 3v12M12 4l6 9h-6"/>',
  buoy: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="m6.3 6.3 3.2 3.2M14.5 14.5l3.2 3.2M17.7 6.3l-3.2 3.2M9.5 14.5l-3.2 3.2"/>',
  child: '<circle cx="12" cy="5" r="2"/><path d="M12 7v7M8 10h8M9 21l3-7 3 7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  wheel: '<circle cx="10" cy="4" r="1.6"/><path d="M10 7v6h6l2 5"/><path d="M14 17a5 5 0 1 1-6-6"/>',
  tent: '<path d="M3 20 12 4l9 16H3Z"/><path d="M9 20l3-6 3 6"/>',
  pier: '<path d="M3 10h18M6 10v6M12 10v6M18 10v6M3 18c2 1 4 1 6 0s4-1 6 0 4 1 6 0"/>',
  paw: '<circle cx="6.5" cy="10" r="1.6"/><circle cx="17.5" cy="10" r="1.6"/><circle cx="9.5" cy="6" r="1.6"/><circle cx="14.5" cy="6" r="1.6"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5c0 2-2 2-4 1.5C10 19 8 19 8 17Z"/>',
  ticket: '<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6Z"/><path d="M14 7v2M14 11v2M14 15v2"/>',
  temp: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0Z"/><path d="M12 11v5"/>',
  leaf: '<path d="M5 20c0-9 6-15 15-15 0 9-6 15-15 15Z"/><path d="M5 20c3-4.5 6.5-7.5 10.5-10"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  cross: '<path d="m7 7 10 10M17 7 7 17"/>',
  tram: '<rect x="6" y="4" width="12" height="13" rx="3"/><path d="M6 11h12M9.5 21l1-4M14.5 21l-1-4M10 4l2-2 2 2"/><circle cx="9.5" cy="14" r=".6"/><circle cx="14.5" cy="14" r=".6"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="m9 21 2.5-6.5L14 17v4M11.5 14.5 12.5 8l-3.5 2-1 3.5M12.5 8l2.5 3 3 1"/>',
  bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="m6 16 4-7h5l3 7M9 9h3M12 16l3-7"/>',
  dropCheck: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z"/><path d="m9.3 14.2 1.9 1.9 3.6-3.9"/>',
  dropX: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z"/><path d="m10 12.5 4 4M14 12.5l-4 4"/>',
  flask: '<path d="M9 3h6M10 3v6.5L5 18a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8.5V3"/><path d="M7.4 15h9.2"/>',
  drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z"/>',
  pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  locate: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6"/>',
  nav: '<path d="m3 11 18-8-8 18-2-8-8-2Z"/>',
  wave: '<path d="M2 9c2.5 2 5 2 7.5 0s5-2 7.5 0 3.5 1.5 5 0M2 15c2.5 2 5 2 7.5 0s5-2 7.5 0 3.5 1.5 5 0"/>',
  alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17v.5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  depth: '<path d="M12 3v18M8 17l4 4 4-4"/><path d="M3 7c2 1.3 4 1.3 6 0M15 7c2 1.3 4 1.3 6 0"/>',
  bus: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 21v-3M16 21v-3"/><circle cx="8" cy="14.5" r=".8"/><circle cx="16" cy="14.5" r=".8"/>',
  car: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3zM5 11h14"/><circle cx="7.5" cy="13.5" r=".8"/><circle cx="16.5" cy="13.5" r=".8"/>',
};

export function icon(name, cls = 'ic') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function plural(n, one, few, many) {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}

export const fmtTemp = (t) => (t == null ? '–' : `${t.toLocaleString('cs-CZ', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} °C`);
export const fmtDate = (d) => {
  if (!d) return '–';
  const [y, m, dd] = d.split('-').map(Number);
  return `${dd}. ${m}. ${y}`;
};
export const fmtKm = (km) => (km < 10 ? km.toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) : Math.round(km)) + ' km';

export function haversine(a, b) {
  const R = 6371, toR = (x) => (x * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Ilustrace karet: jednoduchá krajina podle typu vody (náhrada za fotky v prototypu).
const PALETTES = {
  rybnik:   { sky: ['#fde7c4', '#cfe8e2'], hill1: '#9cc5a1', hill2: '#5f9a72', water: ['#3f9c98', '#1d6c6e'] },
  lom:      { sky: ['#d7eefa', '#eef7f4'], hill1: '#c9bfae', hill2: '#9d8f7b', water: ['#29b3b0', '#0d7f86'] },
  prehrada: { sky: ['#cde6f5', '#eaf4ee'], hill1: '#8fbf98', hill2: '#3f7a5b', water: ['#3a8fb7', '#1b5f86'] },
  biotop:   { sky: ['#fff1cf', '#e5f3e0'], hill1: '#b5d69a', hill2: '#76a85f', water: ['#5fb7a2', '#2c8574'] },
  piskovna: { sky: ['#fde2c0', '#f6efe1'], hill1: '#e9d3a6', hill2: '#a9c48e', water: ['#40aab6', '#1b7b8d'] },
  jezero:   { sky: ['#d9ecf8', '#f2f7f1'], hill1: '#a5c7a9', hill2: '#527f66', water: ['#2f97c4', '#145e8c'] },
  reka:     { sky: ['#e3f1f7', '#f4f6ee'], hill1: '#a9cba0', hill2: '#5d8f61', water: ['#4c9fb0', '#25707f'] },
  koupaliste: { sky: ['#fde9cc', '#e8f4ee'], hill1: '#b9d8a8', hill2: '#6aa478', water: ['#36a5a8', '#167a80'] },
};

// Sprite se symbolem ilustrace pro každý typ – karty pak jen odkazují přes <use> (menší HTML).
export function artSprite() {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.keys(PALETTES).map((t, i) =>
    art(t, i * 5 + 2, 'sym' + t).replace(/^<svg[^>]*>/, `<symbol id="art-${t}" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice">`).replace(/<\/svg>\s*$/, '</symbol>')).join('')}</svg>`;
}
export const artUse = (type) => `<svg class="art" aria-hidden="true"><use href="#art-${PALETTES[type] ? type : 'rybnik'}"/></svg>`;

export function art(type, seed = 0, id = 'a') {
  const p = PALETTES[type] || PALETTES.rybnik;
  const s = (seed * 9301 + 49297) % 233280 / 233280; // deterministický „náhodný“ posun
  const sunX = 70 + s * 260, sunY = 40 + s * 30;
  const g = `g${id}`;
  let fg = '';
  if (type === 'lom') {
    fg = `<path d="M0 150 L40 92 L80 104 L120 70 L150 118 L150 150Z" fill="${p.hill2}"/><path d="M290 150 L310 96 L350 84 L400 110 L400 150Z" fill="${p.hill2}"/><path d="M120 70 L135 100 L112 98Z M330 90 l12 18 -20 -4Z" fill="#7e705e" opacity=".55"/>`;
  } else if (type === 'biotop' || type === 'rybnik') {
    const reeds = [18, 30, 44, 352, 366, 380].map((x, i) => `<path d="M${x} 186 q ${i % 2 ? 4 : -4} -24 ${i % 2 ? 2 : -2} -40" stroke="#3f6b3f" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="${x + (i % 2 ? 2 : -2)}" cy="146" rx="3" ry="8" fill="#7a5a3a"/>`).join('');
    fg = `<path d="M0 150 Q 100 108 200 140 T 400 128 V150 H0Z" fill="${p.hill2}"/>${reeds}`;
  } else if (type === 'piskovna') {
    fg = `<path d="M0 150 Q 120 120 230 142 T 400 136 V150 H0Z" fill="${p.hill2}"/><path d="M0 186 Q 140 168 260 184 T 400 178 V240 H0Z" fill="#f1dcae"/>`;
  } else {
    const trees = [30, 52, 74, 300, 322, 346, 370].map((x, i) => `<path d="M${x} ${142 - (i % 3) * 6} l11 26 h-22Z" fill="#2f6a4c"/>`).join('');
    fg = `<path d="M0 150 Q 90 112 190 138 T 400 124 V150 H0Z" fill="${p.hill2}"/>${trees}`;
  }
  return `<svg class="art" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><linearGradient id="${g}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient>
<linearGradient id="${g}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.water[0]}"/><stop offset="1" stop-color="${p.water[1]}"/></linearGradient></defs>
<rect width="400" height="240" fill="url(#${g}s)"/>
<circle cx="${sunX.toFixed(0)}" cy="${sunY.toFixed(0)}" r="22" fill="#ffd27a" opacity=".9"/>
<path d="M0 130 Q 80 80 170 112 T 400 96 V150 H0Z" fill="${p.hill1}"/>
${fg}
<rect y="148" width="400" height="92" fill="url(#${g}w)"/>
<path d="M40 176 q 14 -6 28 0 t 28 0 M220 200 q 14 -6 28 0 t 28 0 M150 220 q 10 -4 20 0 t 20 0 M300 168 q 10 -4 20 0 t 20 0" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" fill="none" stroke-linecap="round"/>
${type === 'piskovna' ? '<path d="M0 196 Q 140 178 260 194 T 400 188 V240 H0Z" fill="#f1dcae"/>' : ''}
</svg>`;
}
