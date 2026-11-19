(() => {
  'use strict';
  const QC = { 0: '#8a9499', 1: '#1f9d55', 2: '#7cae2f', 3: '#d99a0b', 4: '#e0612b', 5: '#c62f2f' };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const plural = (n, a, b, c) => (n === 1 ? a : n >= 2 && n <= 4 ? b : c);
  const fmtKm = (km) => (km < 10 ? km.toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) : Math.round(km)) + ' km';
  const hav = (a, b) => {
    const R = 6371, t = (x) => (x * Math.PI) / 180;
    const h = Math.sin(t(b.lat - a.lat) / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(t(b.lng - a.lng) / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };

  // ---------- toast ----------
  let toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
  }

  // ---------- oblíbené (jen v prohlížeči) ----------
  const FAV = 'koupacka-oblibene';
  const getFav = () => { try { return JSON.parse(localStorage.getItem(FAV)) || []; } catch { return []; } };
  const setFav = (a) => { try { localStorage.setItem(FAV, JSON.stringify(a)); } catch { /* bez úložiště */ } };
  function syncFav() {
    const f = getFav();
    $$('[data-fav]').forEach((b) => {
      const on = f.includes(b.dataset.fav);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      const sp = b.classList.contains('btn') && b.querySelector('span');
      if (sp) sp.textContent = on ? 'Uloženo' : 'Uložit';
    });
    const c = $('.fav-count'); if (c) { c.textContent = f.length; c.hidden = !f.length; }
    const list = $('[data-favlist]');
    if (list) {
      let n = 0;
      $$('.card', list).forEach((el) => { const on = f.includes(el.dataset.slug); el.hidden = !on; n += on; });
      $('[data-favempty]').hidden = n > 0;
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fav]'); if (!b) return;
    e.preventDefault();
    const f = getFav(), s = b.dataset.fav, i = f.indexOf(s);
    if (i >= 0) { f.splice(i, 1); toast('Odebráno z oblíbených'); } else { f.push(s); toast('Uloženo do oblíbených'); }
    setFav(f); syncFav();
  });

  // ---------- mapa ----------
  const CZ = [[48.55, 12.09], [51.06, 18.86]];
  function baseMap(el) {
    const map = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.5 }).setView([49.8, 15.5], 7);
    if (window.MAPY_KEY) {
      // Produkce: dlaždice Mapy.com (podmínky vyžadují atribuci a logo s odkazem)
      L.tileLayer(`https://api.mapy.com/v1/maptiles/basic/256/{z}/{x}/{y}?apikey=${encodeURIComponent(window.MAPY_KEY)}`, {
        minZoom: 0, maxZoom: 19,
        attribution: '<a href="https://api.mapy.com/copyright" target="_blank" rel="noopener">&copy; Seznam.cz a.s. a další</a>',
      }).addTo(map);
      const Logo = L.Control.extend({
        options: { position: 'bottomleft' },
        onAdd() {
          const a = L.DomUtil.create('a', 'mapy-logo');
          a.href = 'https://mapy.com/'; a.target = '_blank'; a.rel = 'noopener';
          a.innerHTML = '<img src="https://api.mapy.com/img/api/logo.svg" alt="Mapy.com" width="100" height="26">';
          L.DomEvent.disableClickPropagation(a);
          return a;
        },
      });
      new Logo().addTo(map);
    } else {
      // Lokální vývoj bez klíče: veřejné dlaždice OSM (nejsou určené pro ostrý provoz)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19,
      }).addTo(map);
    }
    let fitT;
    // ve skrytém kontejneru (mobilní seznam) mapa nemá rozměry → výřez si jen zapamatujeme a nastavíme po zobrazení
    map.fit = (b, o = {}) => { map._fit = [b, o]; if (el.clientWidth && el.clientHeight) map.fitBounds(b, o); };
    map.refit = () => { map.invalidateSize(); if (map._fit && !map._touched) map.fitBounds(...map._fit); };
    map.on('dragstart', () => { map._touched = true; });
    new ResizeObserver(() => {
      clearTimeout(fitT);
      fitT = setTimeout(map.refit, 80);
    }).observe(el);
    map.on('focus click', () => map.scrollWheelZoom.enable());
    map.on('mouseout', () => map.scrollWheelZoom.disable());
    return map;
  }
  const pin = (q, size = 26) => L.divIcon({ className: '', html: `<div class="mk" style="--qc:${QC[q]};width:${size}px;height:${size}px"></div>`, iconSize: [size, size], iconAnchor: [size / 2, size + 4], popupAnchor: [0, -size] });

  // ---------- explorer (mapa + seznam + filtry) ----------
  // Data všech míst se načtou z /data/mista.json, karty se vykreslují po dávkách (PAGE),
  // aby stránka s 200+ místy nebyla v prohlížeči těžká. Prvních pár karet je v HTML už ze serveru.
  const PAGE = 24;
  const escH = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  let dataP;
  const loadData = (url) => (dataP ||= fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));

  function cardHTML(it, D) {
    const [qs, qc] = D.qual[it.q];
    const media = it.ph
      ? `<img class="art" src="${it.ph.t}" srcset="${it.ph.t} 500w, ${it.ph.s} 1280w" sizes="(max-width: 700px) 92vw, 380px" alt="${escH(it.ph.alt)}" loading="lazy" decoding="async">`
      : `<svg class="art" aria-hidden="true"><use href="#art-${it.t}"/></svg>`;
    return `<article class="card" data-slug="${it.s}">
  <a href="/koupaliste/${it.s}/" class="card-link">
    <div class="card-art">${media}<span class="q-badge q${it.q}" style="--qc:${qc}"><i></i>${qs}</span></div>
    <div class="card-body">
      <div class="card-meta">${escH(it.tl)} · ${escH(it.o)}<span class="card-dist">${it._d != null ? fmtKm(it._d) : ''}</span></div>
      <h3 class="card-title">${escH(it.n)}</h3>
      <p class="card-desc">${escH(it.ds)}</p>
      <ul class="card-facts">
        <li title="Poslední odběr">${D.icons.calendar}${escH(it.dl)}</li>
        <li title="Podíl vyhovujících rozborů za 5 sezón">${D.icons.drop}5 let: ${escH(it.rl)}</li>
        ${it.dog ? `<li>${D.icons.paw}Se psem</li>` : ''}
      </ul>
    </div>
  </a>
  <button class="fav-btn" type="button" data-fav="${it.s}" aria-label="Uložit do oblíbených">${D.icons.heart}</button>
</article>`;
  }

  async function initExplorer(ex) {
    const D0 = ex.dataset;
    const listEl = $('.ex-cards', ex), empty = $('.ex-empty', ex), countEl = $('.ex-count', ex), moreBtn = $('.ex-more', ex);
    const isHome = !D0.presetKraj && !D0.presetType;
    const f = { q: '', kraj: D0.presetKraj || '', okres: D0.presetOkres || '', type: D0.presetType || '', quality: '', sort: 'rec', flags: new Set(), here: null };
    const inp = $('input[name=q]', ex), selKraj = $('select[name=kraj]', ex), selType = $('select[name=type]', ex), selQ = $('select[name=quality]', ex), selSort = $('select[name=sort]', ex);

    let DATA;
    try { DATA = await loadData(D0.src); } catch { toast('Nepodařilo se načíst data míst'); return; }
    const base = DATA.items.filter((it) => (!D0.presetKraj || it.k === D0.presetKraj) && (!D0.presetOkres || it.os === D0.presetOkres) && (!D0.presetType || it.t === D0.presetType));
    const bySlug = new Map(base.map((it) => [it.s, it]));

    // URL parametry → filtry (sdílitelné odkazy)
    const P = new URLSearchParams(location.search);
    if (P.get('q')) { f.q = P.get('q'); inp.value = f.q; }
    if (P.get('kvalita')) { f.quality = P.get('kvalita'); selQ.value = f.quality; }
    if (P.get('typ') && !D0.presetType) { f.type = P.get('typ'); selType.value = f.type; }
    if (P.get('kraj') && selKraj) { f.kraj = P.get('kraj'); selKraj.value = f.kraj; }
    if (P.get('razeni')) { f.sort = P.get('razeni'); selSort.value = f.sort; }
    (P.get('filtr') || '').split(',').filter(Boolean).forEach((a) => f.flags.add(a));
    $$('.chip', ex).forEach((c) => c.setAttribute('aria-pressed', f.flags.has(c.dataset.flag)));
    if ([...P.keys()].length && !location.hash) ex.scrollIntoView();

    // mapa – značky pro všechna místa (i ta, jejichž karta zatím není vykreslená)
    const mapEl = $('.ex-map', ex);
    let map, cluster, here;
    const markers = new Map();
    if (window.L) {
      map = baseMap(mapEl);
      map.fit(CZ);
      cluster = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 42, spiderfyOnMaxZoom: true });
      for (const it of base) {
        const m = L.marker([it.la, it.lo], { icon: pin(it.q), title: it.n, riseOnHover: true });
        m.bindPopup(() => {
          const [qs, qc] = DATA.qual[it.q];
          const img = it.ph ? `<img class="art" src="${it.ph.t}" alt="" loading="lazy">` : `<svg class="art" aria-hidden="true"><use href="#art-${it.t}"/></svg>`;
          return `<a class="pop" href="/koupaliste/${it.s}/"><div class="pop-art">${img}</div><div class="pop-b"><b>${escH(it.n)}</b><span>${escH(it.tl)} · ${escH(it.o)}</span><br><span class="q-badge" style="--qc:${qc}"><i></i>${qs}</span></div></a>`;
        });
        m.on('click', () => reveal(it.s));
        markers.set(it.s, m);
      }
      map.addLayer(cluster);
    }

    let vis = [], shown = PAGE;
    function render() {
      listEl.innerHTML = vis.slice(0, shown).map((it) => cardHTML(it, DATA)).join('');
      const rest = vis.length - shown;
      moreBtn.hidden = rest <= 0;
      if (rest > 0) moreBtn.textContent = `Zobrazit další (${rest})`;
      empty.hidden = vis.length > 0;
      syncFav();
    }
    function highlight(slug) {
      $$('.card', listEl).forEach((c) => c.classList.toggle('hl', c.dataset.slug === slug));
      markers.forEach((m, s) => { const el = m.getElement(); if (el) el.firstChild.classList.toggle('hl', s === slug); });
    }
    function reveal(slug) {
      const i = vis.findIndex((it) => it.s === slug);
      if (i >= shown) { shown = Math.ceil((i + 1) / PAGE) * PAGE; render(); }
      highlight(slug);
      if (matchMedia('(min-width: 901px)').matches) $(`.card[data-slug="${slug}"]`, listEl)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    listEl.addEventListener('mouseover', (e) => { const c = e.target.closest('.card'); if (c) highlight(c.dataset.slug); });
    listEl.addEventListener('mouseleave', () => highlight(null));
    moreBtn.addEventListener('click', () => { shown += PAGE; render(); });
    // automatické dočtení, když se tlačítko „Zobrazit další“ dostane na obrazovku
    new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) && !moreBtn.hidden) { shown += PAGE; render(); } }, { rootMargin: '300px' }).observe(moreBtn);

    function match(it) {
      if (f.q) {
        const words = norm(f.q).split(/\s+/).filter(Boolean);
        if (!words.every((w) => it.x.includes(w))) return false;
      }
      if (f.type && it.t !== f.type) return false;
      if (f.kraj && it.k !== f.kraj) return false;
      if (f.okres && it.os !== f.okres) return false;
      if (f.quality === 'ok' && !(it.q === 1 || it.q === 2)) return false;
      if (f.quality === 'best' && it.q !== 1) return false;
      for (const a of f.flags) if (!it.f.includes(a)) return false;
      return true;
    }

    let first = true;
    function apply() {
      vis = base.filter(match);
      base.forEach((it) => { it._d = f.here ? hav(f.here, { lat: it.la, lng: it.lo }) : null; });
      const rank = (it) => it.q || 6;
      const rel = (it) => (it.r == null ? -1 : it.r);
      const sorters = {
        rec: (a, b) => rank(a) - rank(b) || rel(b) - rel(a),
        near: (a, b) => (f.here ? a._d - b._d : 0),
        rel: (a, b) => rel(b) - rel(a) || rank(a) - rank(b),
        recent: (a, b) => (b.d || '').localeCompare(a.d || ''),
        az: (a, b) => a.n.localeCompare(b.n, 'cs'),
      };
      vis.sort(sorters[f.sort] || sorters.rec);
      shown = PAGE;
      render();
      countEl.innerHTML = `<b>${vis.length}</b> ${plural(vis.length, 'místo', 'místa', 'míst')}`;
      if (cluster) {
        cluster.clearLayers();
        cluster.addLayers(vis.map((it) => markers.get(it.s)));
        if (vis.length && !(first && isHome && !f.q && !f.flags.size && !f.quality && !f.kraj && !f.type)) {
          const pts = vis.map((it) => [it.la, it.lo]);
          if (f.here && f.sort === 'near') pts.splice(3); // ukaž nejbližší okolí
          if (f.here) pts.push([f.here.lat, f.here.lng]);
          map._touched = false;
          map.fit(pts, { padding: [40, 40], maxZoom: 12 });
        }
      }
      first = false;
      if (isHome) {
        const u = new URLSearchParams();
        if (f.q) u.set('q', f.q); if (f.kraj) u.set('kraj', f.kraj); if (f.type) u.set('typ', f.type); if (f.quality) u.set('kvalita', f.quality);
        if (f.flags.size) u.set('filtr', [...f.flags].join(','));
        if (f.sort !== 'rec' && f.sort !== 'near') u.set('razeni', f.sort);
        const s = u.toString();
        history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
      }
    }

    function locate() {
      if (!navigator.geolocation) return toast('Prohlížeč nepodporuje určení polohy');
      toast('Zjišťuji vaši polohu…');
      navigator.geolocation.getCurrentPosition((p) => {
        f.here = { lat: p.coords.latitude, lng: p.coords.longitude };
        f.sort = 'near'; selSort.value = 'near';
        if (map) {
          if (here) here.remove();
          here = L.marker([f.here.lat, f.here.lng], { icon: L.divIcon({ className: '', html: '<div class="mk-here"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), title: 'Vaše poloha' }).addTo(map);
        }
        apply(); toast('Seřazeno podle vzdálenosti');
      }, () => toast('Polohu se nepodařilo zjistit'), { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
    }

    let deb;
    inp.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { f.q = inp.value.trim(); apply(); }, 120); });
    selType.addEventListener('change', () => { f.type = selType.value; apply(); });
    selKraj?.addEventListener('change', () => { f.kraj = selKraj.value; apply(); });
    selQ.addEventListener('change', () => { f.quality = selQ.value; apply(); });
    selSort.addEventListener('change', () => { f.sort = selSort.value; if (f.sort === 'near' && !f.here) locate(); else apply(); });
    $$('.chip', ex).forEach((c) => c.addEventListener('click', () => {
      const a = c.dataset.flag; f.flags.has(a) ? f.flags.delete(a) : f.flags.add(a);
      c.setAttribute('aria-pressed', f.flags.has(a)); apply();
    }));
    $('[data-reset]', ex)?.addEventListener('click', () => {
      f.q = ''; inp.value = ''; f.quality = ''; selQ.value = ''; f.flags.clear();
      if (!D0.presetType) { f.type = ''; selType.value = ''; }
      if (selKraj) { f.kraj = ''; selKraj.value = ''; }
      $$('.chip', ex).forEach((c) => c.setAttribute('aria-pressed', 'false')); apply();
    });
    const tg = $('.ex-toggle', ex);
    tg.addEventListener('click', () => {
      const on = ex.classList.toggle('show-map');
      tg.querySelector('span').textContent = on ? 'Zobrazit seznam' : 'Zobrazit mapu';
      if (map) setTimeout(map.refit, 50);
    });
    $$('a[href*="blizko=1"]').forEach((a) => a.addEventListener('click', (e) => {
      if (location.pathname === '/') { e.preventDefault(); ex.scrollIntoView({ behavior: 'smooth' }); locate(); }
    }));

    apply();
    if (P.get('blizko')) locate();
  }

  // ---------- detail ----------
  const WMO = (c) => (c === 0 ? ['☀️', 'Jasno'] : c <= 2 ? ['⛅', 'Polojasno'] : c === 3 ? ['☁️', 'Zataženo'] : c <= 48 ? ['🌫️', 'Mlha'] : c <= 57 ? ['🌦️', 'Mrholení'] : c <= 67 ? ['🌧️', 'Déšť'] : c <= 77 ? ['❄️', 'Sněžení'] : c <= 82 ? ['🌦️', 'Přeháňky'] : c <= 86 ? ['🌨️', 'Sněhové přeháňky'] : ['⛈️', 'Bouřky']);
  async function weather(d) {
    const box = $('[data-weather]'); if (!box) return;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${d.dataset.lat}&longitude=${d.dataset.lng}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FPrague&forecast_days=5`;
    try {
      const r = await fetch(url); if (!r.ok) throw new Error(r.status);
      const w = await r.json();
      const [ico, txt] = WMO(w.current.weather_code);
      const t = Math.round(w.current.temperature_2m);
      const air = $('[data-air]'); if (air) air.textContent = `${t} °C`;
      box.innerHTML = `<div class="w-now"><span>Teď · ${txt}</span><b>${ico} ${t} °C</b><span>Vítr ${Math.round(w.current.wind_speed_10m)} km/h</span></div>` +
        w.daily.time.map((day, i) => `<div class="w-day"><span>${i ? new Date(day).toLocaleDateString('cs-CZ', { weekday: 'short' }) : 'Dnes'}</span><div class="w-ico" title="${WMO(w.daily.weather_code[i])[1]}">${WMO(w.daily.weather_code[i])[0]}</div><b>${Math.round(w.daily.temperature_2m_max[i])}°</b><span class="muted">${Math.round(w.daily.temperature_2m_min[i])}°</span><br><em>${w.daily.precipitation_probability_max[i] ?? 0} % srážky</em></div>`).join('');
    } catch {
      box.innerHTML = '<p class="muted">Předpověď se nepodařilo načíst.</p>';
      const air = $('[data-air]'); if (air) air.textContent = '–';
    }
  }
  function initDetail(d) {
    const lat = +d.dataset.lat, lng = +d.dataset.lng;
    const el = $('.d-map', d);
    if (el && window.L) {
      const map = baseMap(el);
      let pts = []; try { pts = JSON.parse($('#nearby-data').textContent); } catch { /* */ }
      const main = pts.filter((n) => n.main);
      main.forEach((n) => L.marker([n.lat, n.lng], { icon: pin(n.q, 34), zIndexOffset: 1000 }).addTo(map).bindTooltip(n.name, { direction: 'top', offset: [0, -34] }));
      pts.filter((n) => !n.main).forEach((n) => L.marker([n.lat, n.lng], { icon: pin(n.q, 20), opacity: 0.85 }).addTo(map).bindPopup(`<div class="pop-b"><b><a href="/koupaliste/${n.slug}/">${n.name}</a></b></div>`));
      if (main.length > 1) map.fit(main.map((n) => [n.lat, n.lng]), { padding: [60, 60], maxZoom: 16 });
      else map.setView([lat, lng], 13);
    }
    weather(d);
    $$('[data-copy]').forEach((b) => b.addEventListener('click', () => navigator.clipboard?.writeText(b.dataset.copy).then(() => toast('GPS zkopírováno'))));
    $('[data-share]')?.addEventListener('click', async () => {
      const data = { title: document.title, url: location.href };
      if (navigator.share) { try { await navigator.share(data); } catch { /* zrušeno */ } }
      else { await navigator.clipboard?.writeText(location.href); toast('Odkaz zkopírován'); }
    });
    // zvýraznění aktivní sekce v navigaci
    const links = $$('.jump a');
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-40% 0px -55% 0px' });
    links.forEach((a) => { const t = $(a.getAttribute('href')); if (t) io.observe(t); });
  }

  // ---------- start ----------
  // ---------- odhalování bloků obsahu při posunu ----------
  (function reveal() {
    window.__rv = true; // pojistka v <head> obsah zobrazí sama, pokud tento skript nedoběhne
    const els = $$('[data-reveal]');
    if (!els.length || !document.documentElement.classList.contains('rv')) return;
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((e) => io.observe(e));
  })();

  // ---------- statistiky: napočítání čísel a vyplnění kruhu při zobrazení ----------
  (function kpis() {
    const box = $('.kpis'); if (!box) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const nums = $$('[data-count]', box), rings = $$('.kpi-ring', box);
    const targets = rings.map((r) => r.style.getPropertyValue('--p'));
    nums.forEach((el) => { el.textContent = '0'; });
    rings.forEach((r) => r.style.setProperty('--p', '0'));
    let done = false;
    const finish = () => { // pojistka: skutečné hodnoty vždy, i když animace neproběhne
      nums.forEach((el) => { el.textContent = el.dataset.count; });
      rings.forEach((r, i) => r.style.setProperty('--p', targets[i]));
    };
    const run = () => {
      if (done) return; done = true; io.disconnect();
      rings.forEach((r, i) => requestAnimationFrame(() => r.style.setProperty('--p', targets[i])));
      const t0 = performance.now(), dur = 1100;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        nums.forEach((el) => { el.textContent = Math.round(+el.dataset.count * e); });
        if (k < 1) requestAnimationFrame(step); else finish();
      };
      requestAnimationFrame(step);
      setTimeout(finish, dur + 400);
    };
    // spustit, jakmile je na obrazovce kterákoli dlaždice
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) run(); }, { threshold: 0.01 });
    $$('.kpi', box).forEach((k) => io.observe(k));
    setTimeout(() => { if (!done) { done = true; io.disconnect(); finish(); } }, 2500);
  })();

  $$('.explorer').forEach(initExplorer);
  const det = $('.detail'); if (det) initDetail(det);
  syncFav();
})();
