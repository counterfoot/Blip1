{
// ---------- basics ----------
const VERSION = '1.0.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const DAY = 864e5;
const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const pad = (n) => String(n).padStart(2, '0');
const dateVal = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const timeVal = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fromInputs = (date, time) => { if (!date) return null; const [y, m, d] = date.split('-').map(Number); const [h, mi] = (time || '00:00').split(':').map(Number); return new Date(y, m - 1, d, h, mi).getTime(); };
const fmtTime = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const dayLabel = (t) => { const s = startOfDay(t), today = startOfDay(); if (s === today) return 'Today'; if (s === today + DAY) return 'Tomorrow'; if (s === today - DAY) return 'Yesterday'; return new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
const km = (m) => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' km';
const mins = (s) => s < 3600 ? Math.max(1, Math.round(s / 60)) + ' min' : Math.floor(s / 3600) + ' h ' + Math.round((s % 3600) / 60) + ' min';
function dist(a, b) { const R = 6371e3, r = Math.PI / 180, dLa = (b[1] - a[1]) * r, dLo = (b[0] - a[0]) * r; const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }

// ---------- storage ----------
const KEY = 'blip.data.v1';
const blank = () => ({ places: [], items: [], settings: { orsKey: '', profile: 'driving-car', importSource: 'google' }, meta: { lastBackup: null, imports: {} } });
let S;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = blank(); }
S.settings = Object.assign(blank().settings, S.settings); S.meta = Object.assign(blank().meta, S.meta);
let persisted = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save on this phone: ' + e.message); }
  if (!persisted && navigator.storage?.persist) { persisted = true; navigator.storage.persist().catch(() => {}); }
  refresh();
}
const placeById = (id) => S.places.find(p => p.id === id);
const itemCat = (it) => it.cat || placeById(it.placeId)?.cat || (it.type === 'task' ? 'deadline' : 'other');
const when = (it) => it.type === 'task' ? it.due : it.start;

// ---------- ui helpers ----------
let toastT;
function toast(msg, ms = 3200) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms); }
function hint(msg) { const h = $('#hint'); if (!msg) { h.hidden = true; return; } h.innerHTML = msg; h.hidden = false; }
function openModal(html, onMount) {
  const m = $('#modal'); $('#modalIn').innerHTML = html; m.hidden = false;
  m.onclick = (e) => { if (e.target === m) closeModal(); };
  onMount && onMount($('#modalIn'));
  const f = $('#modalIn input:not([type=file]):not([type=hidden])'); if (f && !f.value && window.innerWidth > 700) f.focus();
}
function closeModal() { $('#modal').hidden = true; $('#modalIn').innerHTML = ''; }
function confirmBox(text, yes, label = 'Delete') {
  openModal(`<h2>Are you sure?</h2><p>${esc(text)}</p><div class="btns"><button class="pill ghost" id="cNo">Cancel</button><button class="pill pink" id="cYes">${esc(label)}</button></div>`, (r) => {
    $('#cNo', r).onclick = closeModal; $('#cYes', r).onclick = () => { closeModal(); yes(); };
  });
}
function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function catPicker(sel) {
  return `<div class="cats" id="catPick">${CATS.map(c => `<button type="button" data-cat="${c.id}" class="${c.id === sel ? 'on' : ''}">${badge(c.id, 32)}<span>${esc(c.label)}</span></button>`).join('')}</div>`;
}
function bindCatPicker(root, onPick) {
  $$('#catPick button', root).forEach(b => b.onclick = () => { $$('#catPick button', root).forEach(x => x.classList.remove('on')); b.classList.add('on'); onPick && onPick(b.dataset.cat); });
  return () => $('#catPick button.on', root)?.dataset.cat || 'other';
}
function passed(title, sub) {
  $('#passedTitle').textContent = title; $('#passedSub').textContent = sub || ''; $('#passed').hidden = false;
  setTimeout(() => $('#passed').hidden = true, 2200);
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [[523, 0], [659, .12], [784, .24], [1047, .38]].forEach(([f, t]) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.25, ac.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t + .4);
      o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .45);
    });
  } catch (e) {}
  navigator.vibrate?.([60, 40, 120]);
}

// ---------- map ----------
let view = null; try { view = JSON.parse(localStorage.getItem('blip.view') || 'null'); } catch (e) {}
const map = new maplibregl.Map({
  container: 'map', style: MAP_STYLE, center: view?.c || [-3.7038, 40.4168], zoom: view?.z ?? 12,
  pitch: view?.p ?? 0, attributionControl: { compact: true, customAttribution: '© OpenStreetMap · OpenFreeMap' }, maxPitch: 70
});
map.on('moveend', () => { try { localStorage.setItem('blip.view', JSON.stringify({ c: map.getCenter().toArray(), z: map.getZoom(), p: map.getPitch() })); } catch (e) {} });
map.on('error', (e) => { if (!navigator.onLine) hint('Offline: showing cached map only'); console.warn(e?.error?.message || e); });
window.addEventListener('online', () => hint(''));
map.on('load', () => {
  map.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'route-case', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 11 } }, 'buildings');
  map.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#b14cff', 'line-width': 6.5 } }, 'buildings');
});

// long-press (touch) or right-click to drop a marker
let lp = null;
map.on('touchstart', (e) => { if (e.originalEvent.touches.length !== 1) return clearTimeout(lp?.t); const p = e.point, ll = e.lngLat; lp = { p, t: setTimeout(() => { navigator.vibrate?.(30); newPlaceAt(ll.lng, ll.lat); }, 600) }; });
map.on('touchmove', (e) => { if (lp && (Math.abs(e.point.x - lp.p.x) > 10 || Math.abs(e.point.y - lp.p.y) > 10)) clearTimeout(lp.t); });
map.on('touchend', () => clearTimeout(lp?.t));
map.on('dragstart', () => { clearTimeout(lp?.t); follow = false; });
map.on('contextmenu', (e) => newPlaceAt(e.lngLat.lng, e.lngLat.lat));
map.on('click', () => { if (!picking) closeSheet(); });

// ---------- blips ----------
let markers = [], filter = new Set(), tempMarker = null;
function placeStats(p) {
  const now = Date.now(), t0 = startOfDay(), its = S.items.filter(i => i.placeId === p.id);
  const up = its.filter(i => i.type === 'task' ? !i.done : (i.end || i.start) >= now);
  const today = up.some(i => { const w = when(i); return w && w >= t0 && w < t0 + DAY; });
  return { up, today };
}
function renderBlips() {
  markers.forEach(m => m.remove()); markers = [];
  for (const p of S.places) {
    if (filter.size && !filter.has(p.cat)) continue;
    const st = placeStats(p), el = document.createElement('div');
    el.className = 'blip' + (st.today ? ' today' : '');
    el.innerHTML = badge(p.cat, 30) + (st.up.length ? `<span class="cnt">${st.up.length}</span>` : '');
    el.title = p.name;
    el.addEventListener('click', (e) => { e.stopPropagation(); showPlace(p.id); });
    markers.push(new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -6] }).setLngLat([p.lng, p.lat]).addTo(map));
  }
}
function setTemp(lng, lat) {
  tempMarker?.remove(); if (lng == null) { tempMarker = null; return; }
  const el = document.createElement('div'); el.className = 'blip temp'; el.innerHTML = badge('other', 30);
  tempMarker = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -6] }).setLngLat([lng, lat]).addTo(map);
}
function renderRail() {
  const used = [...new Set(S.places.map(p => p.cat))];
  const list = CATS.filter(c => used.includes(c.id));
  $('#railList').innerHTML = `<button class="all ${filter.size ? '' : 'on'}" data-c="">ALL</button>` +
    list.map(c => `<button data-c="${c.id}" class="${filter.has(c.id) ? 'on' : ''}" aria-label="${esc(c.label)}" title="${esc(c.label)}">${badge(c.id, 28)}</button>`).join('');
  $$('#railList button').forEach(b => b.onclick = () => {
    const c = b.dataset.c; if (!c) filter.clear(); else filter.has(c) ? filter.delete(c) : filter.add(c);
    renderRail(); renderBlips();
  });
}
$('#railToggle').onclick = () => $('#rail').classList.toggle('open');

// ---------- GPS ----------
let me = null, meMarker = null, follow = false, heading = 0, gpsWarned = false, firstFix = true;
function meEl() {
  const el = document.createElement('div'); el.className = 'me';
  el.innerHTML = `<svg viewBox="0 0 24 24" width="30" height="30"><path d="M12 2l7.5 19-7.5-4.2L4.5 21z" fill="#fff" stroke="#151a2b" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  return el;
}
function startGPS() {
  if (!navigator.geolocation) return toast('This browser has no GPS access');
  navigator.geolocation.watchPosition((pos) => {
    const { longitude, latitude, heading: h, speed } = pos.coords;
    me = [longitude, latitude];
    if (h != null && !isNaN(h) && (speed ?? 1) > 0.7) heading = h;
    if (!meMarker) meMarker = new maplibregl.Marker({ element: meEl(), rotationAlignment: 'map', pitchAlignment: 'map' }).setLngLat(me).addTo(map);
    meMarker.setLngLat(me).setRotation(heading);
    if (firstFix) { firstFix = false; if (!view) map.jumpTo({ center: me, zoom: 15 }); }
    if (follow) map.easeTo({ center: me, bearing: map.getPitch() > 0 ? heading : map.getBearing(), duration: 600 });
    if (route && dist(me, route.to) < 40) { toast('Destination reached: ' + route.name); passed('Destination reached', route.name); clearRoute(); }
  }, (err) => { if (!gpsWarned) { gpsWarned = true; toast(err.code === 1 ? 'Location blocked. Allow it in Chrome site settings to use GPS.' : 'GPS not available right now'); } },
  { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 });
}

// ---------- routing ----------
let route = null;
async function routeTo(lng, lat, name) {
  if (!me) { toast('Waiting for your GPS position…'); return; }
  hint('Calculating route…');
  try {
    let geom, d, s;
    if (S.settings.orsKey) {
      const u = `https://api.openrouteservice.org/v2/directions/${S.settings.profile}?api_key=${encodeURIComponent(S.settings.orsKey)}&start=${me[0]},${me[1]}&end=${lng},${lat}`;
      const r = await fetch(u); if (!r.ok) throw new Error(r.status === 403 || r.status === 401 ? 'Routing key rejected. Check it in Settings.' : 'Routing error ' + r.status);
      const j = await r.json(); const f = j.features[0]; geom = f.geometry; d = f.properties.summary.distance; s = f.properties.summary.duration;
    } else {
      const prof = S.settings.profile === 'foot-walking' ? 'foot' : 'driving';
      const r = await fetch(`https://router.project-osrm.org/route/v1/${prof}/${me[0]},${me[1]};${lng},${lat}?overview=full&geometries=geojson`);
      if (!r.ok) throw new Error('Routing error ' + r.status);
      const j = await r.json(); const x = j.routes[0]; geom = x.geometry; d = x.distance; s = x.duration;
    }
    map.getSource('route').setData({ type: 'Feature', geometry: geom, properties: {} });
    route = { to: [lng, lat], name };
    $('#routeDist').textContent = km(d); $('#routeTime').textContent = mins(s) + ' · ' + name;
    $('#routeChip').hidden = false; hint('');
    const b = new maplibregl.LngLatBounds(); geom.coordinates.forEach(c => b.extend(c));
    map.fitBounds(b, { padding: { top: 140, bottom: 90, left: 60, right: 60 }, duration: 800 });
    closeSheet();
  } catch (e) { hint(''); toast(e.message || 'Could not get a route'); }
}
function clearRoute() { route = null; map.getSource('route')?.setData({ type: 'FeatureCollection', features: [] }); $('#routeChip').hidden = true; }
function driveTo(lng, lat, app = 'google') {
  const url = app === 'waze' ? `https://waze.com/ul?ll=${lat},${lng}&navigate=yes` : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${S.settings.profile === 'foot-walking' ? 'walking' : 'driving'}`;
  window.open(url, '_blank');
}
$('#routeClear').onclick = clearRoute;
$('#routeDrive').onclick = () => route && driveTo(route.to[0], route.to[1]);

// ---------- geocoding (Photon / OpenStreetMap) ----------
const OSM_CAT = { restaurant: 'restaurant', fast_food: 'restaurant', cafe: 'coffee', bar: 'coffee', pub: 'coffee', bank: 'bank', atm: 'bank', pharmacy: 'pharmacy', hospital: 'health', clinic: 'health', doctors: 'health', dentist: 'health', fuel: 'fuel', parking: 'parking', veterinary: 'pet', supermarket: 'supermarket', convenience: 'supermarket', hairdresser: 'hair', clothes: 'shopping', mall: 'shopping', fitness_centre: 'gym', sports_centre: 'gym', aerodrome: 'airport', terminal: 'airport', car_repair: 'mechanic', tyres: 'mechanic', car: 'car', hotel: 'hotel', hostel: 'hotel', townhall: 'paperwork', post_office: 'paperwork', courthouse: 'paperwork', raceway: 'track' };
function photonLabel(f) {
  const p = f.properties; const street = [p.street, p.housenumber].filter(Boolean).join(' ');
  const name = p.name || street || p.city || 'Dropped pin';
  const addr = [p.name ? street : '', p.postcode, p.city || p.district].filter(Boolean).join(', ');
  let cat = OSM_CAT[p.osm_value] || null;
  if (p.osm_key === 'railway' || p.osm_value === 'station') cat = /subway|metro/i.test(JSON.stringify(p)) ? 'metro' : 'train';
  if (p.osm_key === 'aeroway') cat = 'airport';
  return { name, addr, cat, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] };
}
async function reverse(lng, lat) {
  try { const r = await fetch(`https://photon.komoot.io/reverse?lon=${lng}&lat=${lat}`); const j = await r.json(); return j.features?.[0] ? photonLabel(j.features[0]) : null; } catch (e) { return null; }
}
async function search(q) {
  const c = me || map.getCenter().toArray();
  const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lon=${c[0]}&lat=${c[1]}&limit=8`);
  if (!r.ok) throw new Error('Search failed');
  return (await r.json()).features.map(photonLabel);
}

// ---------- place flows ----------
let picking = false;
function addMenu() {
  openModal(`<h2>Add marker</h2>
    <div class="btns" style="flex-direction:column">
      <button class="pill pink" id="aHere">At my location</button>
      <button class="pill" id="aPick">Pick on map</button>
      <button class="pill" id="aSearch">Search address or place</button>
    </div><p class="note">Tip: long-press anywhere on the map to drop a marker there.</p>`, (r) => {
    $('#aHere', r).onclick = () => { closeModal(); if (!me) return toast('Waiting for your GPS position…'); newPlaceAt(me[0], me[1]); };
    $('#aPick', r).onclick = () => { closeModal(); startPicking(); };
    $('#aSearch', r).onclick = () => { closeModal(); searchModal(''); };
  });
}
function startPicking(onDone) {
  picking = true; $('#reticle').hidden = false; closeSheet();
  hint(`Move the map under the circle<div class="btns"><button class="pill ghost mini" id="pkNo">Cancel</button><button class="pill pink mini" id="pkOk">Place here</button></div>`);
  $('#pkNo').onclick = stopPicking;
  $('#pkOk').onclick = () => { const c = map.getCenter(); stopPicking(); (onDone || newPlaceAt)(c.lng, c.lat); };
}
function stopPicking() { picking = false; $('#reticle').hidden = true; hint(''); }
async function newPlaceAt(lng, lat, pre) {
  setTemp(lng, lat);
  placeForm({ lng, lat, name: pre?.name || '', addr: pre?.addr || 'Looking up address…', cat: pre?.cat || 'other' });
  if (!pre) {
    const g = await reverse(lng, lat);
    const n = $('#pfName'), a = $('#pfAddr');
    if (a) a.value = g ? [g.name !== g.addr ? g.name : '', g.addr].filter(Boolean).join(', ') : '';
    if (n && !n.value && g?.name) n.placeholder = g.name;
    if (g?.cat && $('#catPick')) { const b = $(`#catPick [data-cat="${g.cat}"]`); if (b && $('#catPick .on')?.dataset.cat === 'other') b.click(); }
  }
}
function placeForm(p, onSaved) {
  const edit = !!p.id;
  openModal(`<h2>${edit ? 'Edit place' : 'New place'}</h2>
    <label for="pfName">Name</label><input id="pfName" value="${esc(p.name)}" placeholder="e.g. Office, Mum's house, Jarama">
    <label for="pfAddr">Address</label><input id="pfAddr" value="${esc(p.addr || '')}">
    <label>Category</label>${catPicker(p.cat || 'other')}
    <label for="pfNotes">Notes</label><textarea id="pfNotes">${esc(p.notes || '')}</textarea>
    <div class="btns"><button class="pill ghost" id="pfCancel">Cancel</button>${edit ? '<button class="pill" id="pfMove">Move pin</button>' : ''}<button class="pill pink" id="pfSave">Save place</button></div>`, (r) => {
    const getCat = bindCatPicker(r);
    $('#pfCancel', r).onclick = () => { closeModal(); setTemp(null); };
    if (edit) $('#pfMove', r).onclick = () => { closeModal(); map.flyTo({ center: [p.lng, p.lat], zoom: Math.max(map.getZoom(), 16) }); startPicking((lng, lat) => { const x = placeById(p.id); x.lng = lng; x.lat = lat; save(); toast('Pin moved'); }); };
    $('#pfSave', r).onclick = () => {
      const name = $('#pfName', r).value.trim() || $('#pfName', r).placeholder.replace(/^e\.g\..*/, '') || 'Unnamed place';
      const data = { name, addr: $('#pfAddr', r).value.trim(), cat: getCat(), notes: $('#pfNotes', r).value.trim() };
      let place;
      if (edit) { place = Object.assign(placeById(p.id), data); }
      else { place = { id: uid(), lng: p.lng, lat: p.lat, created: Date.now(), ...data }; S.places.push(place); }
      closeModal(); setTemp(null); save(); toast(edit ? 'Place updated' : 'Place saved');
      onSaved ? onSaved(place) : showPlace(place.id);
    };
  });
}
function searchModal(q, onPick) {
  openModal(`<h2>Search</h2><input id="sq" type="search" placeholder="Address, business or landmark" value="${esc(q)}" enterkeyhint="search">
    <div class="results" id="sres"><p class="note">Results near you come first.</p></div>`, (r) => {
    const inp = $('#sq', r); let t;
    const run = async () => {
      const v = inp.value.trim(); if (v.length < 3) return;
      const local = S.places.filter(p => (p.name + ' ' + p.addr).toLowerCase().includes(v.toLowerCase())).slice(0, 4);
      let res = []; try { res = await search(v); } catch (e) { $('#sres', r).innerHTML = '<p class="note">Search is not reachable right now.</p>'; return; }
      $('#sres', r).innerHTML = local.map((p, i) => `<button data-l="${i}">${badge(p.cat, 30)}<span><b>${esc(p.name)}</b><br><small>Saved place</small></span></button>`).join('') +
        res.map((x, i) => `<button data-i="${i}">${badge(x.cat || 'other', 30)}<span><b>${esc(x.name)}</b><br><small>${esc(x.addr)}</small></span></button>`).join('') || '<p class="note">Nothing found.</p>';
      $$('#sres [data-l]', r).forEach(b => b.onclick = () => { const p = local[+b.dataset.l]; closeModal(); if (onPick) return onPick(p, true); map.flyTo({ center: [p.lng, p.lat], zoom: 16 }); showPlace(p.id); });
      $$('#sres [data-i]', r).forEach(b => b.onclick = () => {
        const x = res[+b.dataset.i]; closeModal();
        map.flyTo({ center: [x.lng, x.lat], zoom: 16 });
        if (onPick) pendingPick = onPick;
        newPlaceAt(x.lng, x.lat, x);
      });
    };
    inp.oninput = () => { clearTimeout(t); t = setTimeout(run, 450); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') { clearTimeout(t); run(); } };
    if (q) run();
  });
}
let pendingPick = null;

// ---------- place sheet ----------
let sheetId = null;
function closeSheet() { $('#sheet').hidden = true; document.body.classList.remove('sheet-open'); sheetId = null; }
function itemLine(i) {
  const w = when(i);
  const t = i.type === 'task' ? (w ? 'Due ' + dayLabel(w) + (i.dueTime ? ' ' + fmtTime(w) : '') : 'No due date') : dayLabel(i.start) + (i.allDay ? ' · all day' : ' · ' + fmtTime(i.start));
  return t;
}
function showPlace(id) {
  const p = placeById(id); if (!p) return;
  sheetId = id; const st = placeStats(p);
  const list = st.up.sort((a, b) => (when(a) || 9e15) - (when(b) || 9e15)).slice(0, 6);
  $('#sheet').innerHTML = `<div class="hd">${badge(p.cat, 44)}<div class="main"><h3>${esc(p.name)}</h3><div class="sub">${esc(p.addr || CAT[p.cat]?.label || '')}${me ? ' · ' + km(dist(me, [p.lng, p.lat])) : ''}</div></div><button class="x" id="shX" aria-label="Close">×</button></div>
    ${p.notes ? `<p class="note">${esc(p.notes)}</p>` : ''}
    <div class="btns"><button class="pill pink" id="shRoute">Set destination</button><button class="pill" id="shDrive">Drive</button><button class="pill" id="shWaze">Waze</button></div>
    ${list.length ? `<div style="margin-top:8px">${list.map(i => `<div class="row" data-id="${i.id}">${badge(itemCat(i), 26)}<div class="main"><div class="t">${esc(i.title)}</div><div class="m">${esc(itemLine(i))}</div></div></div>`).join('')}</div>` : ''}
    <div class="btns"><button class="pill" id="shEv">+ Event</button><button class="pill" id="shTask">+ Task</button><button class="pill ghost" id="shEdit">Edit</button><button class="pill ghost danger" id="shDel">Delete</button></div>`;
  $('#sheet').hidden = false; document.body.classList.add('sheet-open');
  $('#shX').onclick = closeSheet;
  $('#shRoute').onclick = () => routeTo(p.lng, p.lat, p.name);
  $('#shDrive').onclick = () => driveTo(p.lng, p.lat);
  $('#shWaze').onclick = () => driveTo(p.lng, p.lat, 'waze');
  $('#shEv').onclick = () => itemForm({ type: 'event', placeId: p.id });
  $('#shTask').onclick = () => itemForm({ type: 'task', placeId: p.id });
  $('#shEdit').onclick = () => placeForm(p);
  $('#shDel').onclick = () => confirmBox(`Delete “${p.name}”? Events and tasks there will keep their details but lose the map pin.`, () => {
    S.places = S.places.filter(x => x.id !== p.id); S.items.forEach(i => { if (i.placeId === p.id) i.placeId = null; }); closeSheet(); save();
  });
  $$('#sheet .row').forEach(r => r.onclick = () => itemForm(S.items.find(i => i.id === r.dataset.id)));
}

// ---------- events & tasks ----------
const REMIND = [['', 'No reminder'], ['0', 'At the time'], ['10', '10 min before'], ['30', '30 min before'], ['60', '1 hour before'], ['120', '2 hours before'], ['1440', '1 day before']];
function itemForm(it) {
  const edit = !!it.id, x = edit ? it : Object.assign({ type: 'event', placeId: null, title: '', cat: null, remind: it.type === 'task' ? null : 30 }, it);
  const nextHour = (() => { const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); return d.getTime(); })();
  const st = x.start || nextHour, en = x.end || st + 3600e3;
  const places = S.places.slice().sort((a, b) => a.name.localeCompare(b.name));
  openModal(`<h2>${edit ? 'Edit' : 'New'} <span id="ifKind">${x.type}</span></h2>
    <div class="seg" id="ifType"><button type="button" data-t="event">Event</button><button type="button" data-t="task">Task</button></div>
    <label for="ifTitle">Title</label><input id="ifTitle" value="${esc(x.title)}" placeholder="What is it?">
    <label for="ifPlace">Place</label>
    <div style="display:flex;gap:8px"><select id="ifPlace"><option value="">No place${x.type === 'task' ? ' (goes to to-do list)' : ''}</option>${places.map(p => `<option value="${p.id}" ${p.id === x.placeId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select><button type="button" class="pill mini" id="ifNewPlace">New</button></div>
    ${x.locText && !x.placeId ? `<p class="note">Calendar location: ${esc(x.locText)}</p>` : ''}
    <div id="evF"><div class="two"><div><label for="ifDate">Date</label><input type="date" id="ifDate" value="${dateVal(st)}"></div><div><label for="ifAll">All day</label><select id="ifAll"><option value="0">No</option><option value="1" ${x.allDay ? 'selected' : ''}>Yes</option></select></div></div>
      <div class="two"><div><label for="ifStart">Start</label><input type="time" id="ifStart" value="${timeVal(st)}"></div><div><label for="ifEnd">End</label><input type="time" id="ifEnd" value="${timeVal(en)}"></div></div></div>
    <div id="tkF"><div class="two"><div><label for="ifDue">Due date (optional)</label><input type="date" id="ifDue" value="${x.due ? dateVal(x.due) : ''}"></div><div><label for="ifDueT">Time (optional)</label><input type="time" id="ifDueT" value="${x.due && x.dueTime ? timeVal(x.due) : ''}"></div></div></div>
    <label for="ifRem">Reminder</label><select id="ifRem">${REMIND.map(([v, l]) => `<option value="${v}" ${String(x.remind ?? '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label>Icon <small>(empty = use the place's)</small></label>${catPicker(x.cat || '')}
    <label for="ifNotes">Notes</label><textarea id="ifNotes">${esc(x.notes || '')}</textarea>
    ${x.source ? `<p class="note">Imported from ${x.source === 'google' ? 'Google' : 'Outlook'}. A new import of the same calendar replaces it.</p>` : ''}
    <div class="btns">${edit ? '<button class="pill ghost danger" id="ifDel">Delete</button><button class="pill ghost" id="ifIcs">Add to phone calendar</button>' : ''}<button class="pill ghost" id="ifCancel">Cancel</button><button class="pill pink" id="ifSave">Save</button></div>`, (r) => {
    let type = x.type, cat = x.cat || null;
    const setType = (t) => { type = t; $$('#ifType button', r).forEach(b => b.classList.toggle('on', b.dataset.t === t)); $('#evF', r).hidden = t !== 'event'; $('#tkF', r).hidden = t !== 'task'; $('#ifKind', r).textContent = t; };
    setType(type);
    $$('#ifType button', r).forEach(b => b.onclick = () => setType(b.dataset.t));
    bindCatPicker(r, (c) => cat = c);
    const syncAll = () => { const a = $('#ifAll', r).value === '1'; $('#ifStart', r).disabled = a; $('#ifEnd', r).disabled = a; }; $('#ifAll', r).onchange = syncAll; syncAll();
    $('#ifNewPlace', r).onclick = () => {
      const keep = collect(); closeModal(); addPlaceThen((pl) => itemForm({ ...(edit ? it : {}), ...keep, placeId: pl.id, id: edit ? it.id : undefined, _draft: true }), x.locText);
    };
    $('#ifCancel', r).onclick = closeModal;
    function collect() {
      const o = { type, title: $('#ifTitle', r).value.trim(), placeId: $('#ifPlace', r).value || null, cat, notes: $('#ifNotes', r).value.trim(), remind: $('#ifRem', r).value === '' ? null : +$('#ifRem', r).value };
      if (type === 'event') { o.allDay = $('#ifAll', r).value === '1'; o.start = fromInputs($('#ifDate', r).value, o.allDay ? '00:00' : $('#ifStart', r).value); o.end = o.allDay ? o.start + DAY - 1 : fromInputs($('#ifDate', r).value, $('#ifEnd', r).value); if (o.end < o.start) o.end += DAY; o.due = null; }
      else { o.dueTime = !!$('#ifDueT', r).value; o.due = fromInputs($('#ifDue', r).value, $('#ifDueT', r).value || '09:00'); o.start = o.end = null; }
      return o;
    }
    $('#ifSave', r).onclick = () => {
      const o = collect(); if (!o.title) { $('#ifTitle', r).focus(); return toast('Give it a title'); }
      if (o.type === 'event' && !o.start) return toast('Pick a date');
      const existing = it.id && S.items.find(i => i.id === it.id);
      if (existing) { Object.assign(existing, o); if (existing.notifiedFor !== fireAt(existing)) existing.notifiedFor = null; }
      else S.items.push({ id: uid(), created: Date.now(), done: false, ...o });
      closeModal(); save(); toast('Saved');
      if (o.remind != null && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
      if (sheetId) showPlace(sheetId);
    };
    if (edit) {
      $('#ifDel', r).onclick = () => confirmBox(`Delete “${it.title}”?`, () => { S.items = S.items.filter(i => i.id !== it.id); save(); if (sheetId) showPlace(sheetId); });
      $('#ifIcs', r).onclick = () => { const o = { ...it, ...collect() }; if (!when(o)) return toast('Add a date first'); const p = placeById(o.placeId); download((o.title || 'event').replace(/[^\w -]/g, '') + '.ics', ICS.build(o, p ? p.name + (p.addr ? ', ' + p.addr : '') : o.locText, o.remind), 'text/calendar'); };
    }
  });
}
function addPlaceThen(cb, q) {
  openModal(`<h2>New place</h2><div class="btns" style="flex-direction:column">
    <button class="pill pink" id="npHere">At my location</button><button class="pill" id="npSearch">Search address or place</button><button class="pill" id="npPick">Pick on map</button></div>`, (r) => {
    const done = (pl) => cb(pl);
    $('#npHere', r).onclick = () => { closeModal(); if (!me) return toast('Waiting for your GPS position…'); setTemp(me[0], me[1]); placeForm({ lng: me[0], lat: me[1], name: '', addr: '', cat: 'other' }, done); };
    $('#npSearch', r).onclick = () => { closeModal(); searchModal(q || '', (p) => done(p)); };
    $('#npPick', r).onclick = () => { closeModal(); setTab('map'); startPicking((lng, lat) => { setTemp(lng, lat); placeForm({ lng, lat, name: '', addr: '', cat: 'other' }, done); }); };
  });
}
// When a search result is saved as a new place during a "pick place" flow, hand it back.
const _placeForm = placeForm;
placeForm = function (p, onSaved) { const pp = pendingPick; pendingPick = null; return _placeForm(p, onSaved || pp || undefined); };

function toggleDone(id) {
  const i = S.items.find(x => x.id === id); if (!i) return;
  i.done = !i.done; i.doneAt = i.done ? Date.now() : null; save();
  if (i.done) passed('Mission passed', i.title);
}

// ---------- panels ----------
let tab = 'map';
function setTab(t) {
  tab = t; $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  if (t === 'map') { $('#panel').hidden = true; return; }
  closeSheet(); stopPicking(); $('#panel').hidden = false; renderPanel(); $('#panel').scrollTop = 0;
}
$$('#tabs button').forEach(b => b.onclick = () => setTab(b.dataset.tab));
$('#btnSettings').onclick = () => setTab('settings');
function renderPanel() { ({ agenda: renderAgenda, todo: renderTodo, places: renderPlaces, settings: renderSettings })[tab]?.(); }

function rowHTML(i) {
  const p = placeById(i.placeId), w = when(i), late = i.type === 'task' && !i.done && w && w < Date.now();
  const time = i.type === 'event' ? (i.allDay ? 'All day' : fmtTime(i.start) + (i.end ? '–' + fmtTime(i.end) : '')) : (w ? (late ? 'Overdue · ' : 'Due ') + dayLabel(w) + (i.dueTime ? ' ' + fmtTime(w) : '') : '');
  const src = i.source ? `<span class="tag">${i.source === 'google' ? 'Google' : 'Outlook'}</span> ` : '';
  return `<div class="row ${i.done ? 'done' : ''}" data-id="${i.id}">
    ${i.type === 'task' ? `<button class="chk" data-done="${i.id}" aria-label="Mark done">${i.done ? '✓' : ''}</button>` : ''}
    ${badge(itemCat(i), 30)}
    <div class="main" data-edit="${i.id}"><div class="t">${esc(i.title)}</div><div class="m">${src}${late ? '<span class="tag late">Late</span> ' : ''}${esc(time)}${p ? ' · ' + esc(p.name) : i.locText ? ' · ' + esc(i.locText) : ''}</div></div>
    ${p ? `<button class="pill mini" data-go="${p.id}">Map</button>` : i.locText ? `<button class="pill mini" data-placeit="${i.id}">Place it</button>` : ''}
  </div>`;
}
function bindRows(root) {
  $$('[data-done]', root).forEach(b => b.onclick = (e) => { e.stopPropagation(); toggleDone(b.dataset.done); });
  $$('[data-edit]', root).forEach(b => b.onclick = () => itemForm(S.items.find(i => i.id === b.dataset.edit)));
  $$('[data-go]', root).forEach(b => b.onclick = () => { const p = placeById(b.dataset.go); setTab('map'); map.flyTo({ center: [p.lng, p.lat], zoom: 16 }); showPlace(p.id); });
  $$('[data-placeit]', root).forEach(b => b.onclick = () => {
    const it = S.items.find(i => i.id === b.dataset.placeit);
    addPlaceThen((pl) => { S.items.forEach(i => { if (i.locText && i.locText === it.locText) i.placeId = pl.id; }); save(); toast('Linked to ' + pl.name); }, it.locText);
  });
}
function renderAgenda() {
  const t0 = startOfDay(), until = t0 + 31 * DAY;
  const overdue = S.items.filter(i => i.type === 'task' && !i.done && i.due && i.due < t0);
  const list = S.items.filter(i => { const w = when(i); return w && w >= t0 && w < until; }).sort((a, b) => when(a) - when(b));
  const groups = {}; list.forEach(i => (groups[startOfDay(when(i))] ||= []).push(i));
  $('#panelIn').innerHTML = `<h2>Agenda</h2><div class="toolbar"><button class="pill pink" id="agEv">+ Event</button><button class="pill" id="agTk">+ Task</button></div>
    ${overdue.length ? `<h3>Overdue</h3>${overdue.map(rowHTML).join('')}` : ''}
    ${Object.keys(groups).map(k => `<h3>${dayLabel(+k)}${+k === t0 ? ' <span class="tag today">Now</span>' : ''}</h3>${groups[k].map(rowHTML).join('')}`).join('') || '<p class="empty">Nothing in the next 30 days. Add an event, or import your Google or Outlook calendar in Settings.</p>'}`;
  $('#agEv').onclick = () => itemForm({ type: 'event' }); $('#agTk').onclick = () => itemForm({ type: 'task' });
  bindRows($('#panelIn'));
}
function renderTodo() {
  const open = S.items.filter(i => i.type === 'task' && !i.done).sort((a, b) => (a.due || 9e15) - (b.due || 9e15));
  const noPlace = open.filter(i => !i.placeId), atPlace = open.filter(i => i.placeId);
  const done = S.items.filter(i => i.type === 'task' && i.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 15);
  $('#panelIn').innerHTML = `<h2>To-do</h2><div class="toolbar"><button class="pill pink" id="tdAdd">+ Task</button></div>
    <h3>Pending · no place</h3>${noPlace.map(rowHTML).join('') || '<p class="empty">All clear.</p>'}
    ${atPlace.length ? `<h3>On the map</h3>${atPlace.map(rowHTML).join('')}` : ''}
    ${done.length ? `<h3>Completed</h3>${done.map(rowHTML).join('')}` : ''}`;
  $('#tdAdd').onclick = () => itemForm({ type: 'task' });
  bindRows($('#panelIn'));
}
function renderPlaces() {
  $('#panelIn').innerHTML = `<h2>Places</h2><div class="toolbar"><button class="pill pink" id="plAdd">+ Add place</button></div>
    <input id="plQ" type="search" placeholder="Filter saved places">
    <div id="plList"></div>`;
  const draw = () => {
    const q = $('#plQ').value.toLowerCase();
    const ps = S.places.filter(p => !q || (p.name + ' ' + p.addr + ' ' + (CAT[p.cat]?.label || '')).toLowerCase().includes(q)).sort((a, b) => (CAT[a.cat]?.label || '').localeCompare(CAT[b.cat]?.label || '') || a.name.localeCompare(b.name));
    $('#plList').innerHTML = ps.map(p => `<div class="row" data-p="${p.id}">${badge(p.cat, 34)}<div class="main"><div class="t">${esc(p.name)}</div><div class="m">${esc(CAT[p.cat]?.label || '')}${p.addr ? ' · ' + esc(p.addr) : ''}${me ? ' · ' + km(dist(me, [p.lng, p.lat])) : ''}</div></div></div>`).join('') || '<p class="empty">No places yet. Long-press on the map or tap Add marker to save your first one.</p>';
    $$('#plList [data-p]').forEach(r => r.onclick = () => { const p = placeById(r.dataset.p); setTab('map'); map.flyTo({ center: [p.lng, p.lat], zoom: 16 }); showPlace(p.id); });
  };
  $('#plQ').oninput = draw; draw();
  $('#plAdd').onclick = () => { setTab('map'); addMenu(); };
}
function renderSettings() {
  const lb = S.meta.lastBackup, imp = S.meta.imports;
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  $('#panelIn').innerHTML = `<h2>Settings</h2>
    <h3>Routing</h3>
    <label for="sKey">openrouteservice key</label>
    <div style="display:flex;gap:8px"><input id="sKey" type="password" autocomplete="off" value="${esc(S.settings.orsKey)}" placeholder="Paste your key"><button class="pill mini" id="sKeyShow">Show</button></div>
    <p class="note">${S.settings.orsKey ? 'Key saved on this phone.' : 'Without a key, routes use the free OSRM demo server, which is fine for testing but less reliable.'}</p>
    <label>Travel mode</label><div class="seg" id="sProf"><button data-p="driving-car">Car</button><button data-p="foot-walking">Walking</button></div>

    <h3>Calendars</h3>
    <p class="note">Your app is the main source. Calendar imports add events next to your own; importing the same calendar again replaces the previous import.</p>
    <div class="seg" id="sSrc"><button data-s="google">Google</button><button data-s="outlook">Outlook</button></div>
    <label for="sIcs">Import .ics file</label><input type="file" id="sIcs" accept=".ics,text/calendar">
    <details class="note"><summary>How to get the file</summary>
      <p><b>Google:</b> on a computer, open calendar.google.com → Settings (gear) → Import &amp; export → Export. Unzip it and send the .ics to your phone.</p>
      <p><b>Outlook:</b> on outlook.com or Outlook on the web → Settings → Calendar → Shared calendars → Publish a calendar → copy the ICS link and open it in Chrome to download the file. Work accounts may have this switched off.</p></details>
    ${Object.entries(imp).map(([k, v]) => `<div class="row"><div class="main"><div class="t">${k === 'google' ? 'Google' : 'Outlook'}</div><div class="m">${v.count} events · imported ${dayLabel(v.at)}</div></div><button class="pill mini danger" data-rmimp="${k}">Remove</button></div>`).join('')}

    <h3>Reminders</h3>
    <p class="note">Status: ${perm === 'granted' ? 'notifications on' : perm === 'denied' ? 'blocked in Chrome settings' : perm === 'unsupported' ? 'not supported here' : 'not enabled yet'}. In this web version, reminders fire while the app is open or recently used. For an alarm that always rings, open an event and tap “Add to phone calendar”.</p>
    ${perm === 'default' ? '<button class="pill" id="sNotif">Enable notifications</button>' : ''}
    <button class="pill ghost" id="sTest">Test reminder</button>

    <h3>Backup</h3>
    <p class="note">Everything is stored only on this phone. Last backup: <b>${lb ? dayLabel(lb) + ' ' + fmtTime(lb) : 'never'}</b> · ${S.places.length} places · ${S.items.length} events and tasks.</p>
    <div class="btns"><button class="pill pink" id="sExport">Export backup</button><label class="pill" style="margin:0;color:#fff;font-size:17px;letter-spacing:.02em">Restore backup<input type="file" id="sImport" accept=".json,application/json" hidden></label></div>

    <h3>About</h3><p class="note">Blip ${VERSION} · Map data © OpenStreetMap contributors · Tiles: OpenFreeMap · Search: Photon · Routing: openrouteservice / OSRM.</p>`;
  $('#sKeyShow').onclick = () => { const k = $('#sKey'); k.type = k.type === 'password' ? 'text' : 'password'; };
  $('#sKey').onchange = () => { S.settings.orsKey = $('#sKey').value.trim(); save(); toast(S.settings.orsKey ? 'Routing key saved' : 'Routing key removed'); renderSettings(); };
  const segSet = (sel, attr, val) => $$(sel + ' button').forEach(b => b.classList.toggle('on', b.dataset[attr] === val));
  segSet('#sProf', 'p', S.settings.profile); segSet('#sSrc', 's', S.settings.importSource);
  $$('#sProf button').forEach(b => b.onclick = () => { S.settings.profile = b.dataset.p; save(); segSet('#sProf', 'p', b.dataset.p); });
  $$('#sSrc button').forEach(b => b.onclick = () => { S.settings.importSource = b.dataset.s; save(); segSet('#sSrc', 's', b.dataset.s); });
  $('#sIcs').onchange = async (e) => { const f = e.target.files[0]; if (f) importICS(await f.text(), S.settings.importSource); e.target.value = ''; };
  $$('[data-rmimp]').forEach(b => b.onclick = () => confirmBox(`Remove all events imported from ${b.dataset.rmimp}?`, () => { S.items = S.items.filter(i => i.source !== b.dataset.rmimp); delete S.meta.imports[b.dataset.rmimp]; save(); renderSettings(); }, 'Remove'));
  $('#sNotif') && ($('#sNotif').onclick = async () => { await Notification.requestPermission(); renderSettings(); });
  $('#sTest').onclick = () => setTimeout(() => notify('Test reminder', 'This is how reminders look.'), 300);
  $('#sExport').onclick = () => { S.meta.lastBackup = Date.now(); save(); download(`blip-backup-${dateVal(Date.now())}.json`, JSON.stringify({ app: 'blip', version: VERSION, exported: new Date().toISOString(), data: S }, null, 1), 'application/json'); renderSettings(); };
  $('#sImport').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const j = JSON.parse(await f.text()); const d = j.data || j; if (!Array.isArray(d.places) || !Array.isArray(d.items)) throw new Error('Not a Blip backup');
      confirmBox(`Replace everything on this phone with the backup (${d.places.length} places, ${d.items.length} items)?`, () => { S = Object.assign(blank(), d); S.settings = Object.assign(blank().settings, d.settings); S.meta = Object.assign(blank().meta, d.meta); save(); toast('Backup restored'); renderSettings(); }, 'Restore');
    } catch (err) { toast('Could not read that file: ' + err.message); }
  };
}

// ---------- calendar import ----------
function importICS(text, source) {
  let evs; try { evs = ICS.parse(text); } catch (e) { return toast('That file could not be read'); }
  if (!evs.length) return toast('No events found in that file');
  const from = startOfDay() - 30 * DAY, to = startOfDay() + 120 * DAY;
  const occ = ICS.expand(evs, from, to);
  const old = new Map(S.items.filter(i => i.source === source).map(i => [i.extId, i]));
  S.items = S.items.filter(i => i.source !== source);
  const byName = S.places.map(p => [p.name.toLowerCase(), p.id]).filter(([n]) => n.length > 2);
  for (const e of occ) {
    const extId = (e.uid || e.title) + '|' + e.occ, prev = old.get(extId);
    const loc = (e.loc || '').toLowerCase();
    const match = loc && byName.find(([n]) => loc.includes(n));
    S.items.push({
      id: prev?.id || uid(), extId, source, type: 'event', title: e.title || '(no title)', start: e.start, end: e.end || e.start + 3600e3, allDay: !!e.allDay,
      locText: e.loc || '', placeId: prev?.placeId || (match ? match[1] : null), cat: prev?.cat || null, notes: e.notes || '',
      remind: prev ? prev.remind : (e.allDay ? null : 30), notifiedFor: prev?.notifiedFor || null
    });
  }
  S.meta.imports[source] = { at: Date.now(), count: occ.length };
  save(); toast(`Imported ${occ.length} events from ${source === 'google' ? 'Google' : 'Outlook'}`); if (tab === 'settings') renderSettings();
}

// ---------- reminders ----------
function fireAt(i) { const w = when(i); if (i.remind == null || !w || i.done) return null; if (i.type === 'task' && !i.dueTime && i.remind < 1440) return w; return w - i.remind * 60e3; }
async function notify(title, body) {
  toast('⏰ ' + title + (body ? ' — ' + body : ''), 6000); navigator.vibrate?.([200, 100, 200]);
  try { if ('Notification' in window && Notification.permission === 'granted') { const reg = await navigator.serviceWorker?.getRegistration(); reg ? reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: title }) : new Notification(title, { body }); } } catch (e) {}
}
function tickReminders() {
  const now = Date.now(); let changed = false;
  for (const i of S.items) {
    const f = fireAt(i); if (f == null || i.notifiedFor === f) continue;
    if (f <= now && now - f < 3 * 3600e3) {
      const p = placeById(i.placeId), w = when(i);
      notify(i.title, [w ? (i.type === 'task' ? 'Due ' : '') + dayLabel(w) + ' ' + fmtTime(w) : '', p?.name].filter(Boolean).join(' · '));
      i.notifiedFor = f; changed = true;
    }
  }
  if (changed) save();
}

// ---------- actions & refresh ----------
let is3D = (view?.p ?? 0) > 0; $('#lbl3d').textContent = is3D ? '2D view' : '3D view';
$$('#actions button').forEach(b => b.onclick = () => {
  const a = b.dataset.act;
  if (a === 'recenter') { if (!me) return toast('Waiting for your GPS position…'); follow = true; map.easeTo({ center: me, zoom: Math.max(map.getZoom(), 15.5), duration: 700 }); toast('Following your position. Drag the map to stop.', 2000); }
  if (a === '3d') { is3D = !is3D; map.easeTo({ pitch: is3D ? 58 : 0, bearing: is3D ? map.getBearing() : 0, duration: 700 }); $('#lbl3d').textContent = is3D ? '2D view' : '3D view'; }
  if (a === 'search') searchModal('');
  if (a === 'add') addMenu();
});
function refresh() {
  renderBlips(); renderRail();
  const n = S.items.filter(i => i.type === 'task' && !i.done && !i.placeId).length; $('#todoCount').textContent = n || '';
  if (tab !== 'map' && tab !== 'settings') renderPanel();
  if (sheetId) placeById(sheetId) ? showPlace(sheetId) : closeSheet();
}
function clock() { $('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (picking) stopPicking(); else if (tab !== 'map') setTab('map'); else closeSheet(); } });
window.addEventListener('popstate', () => { if (!$('#modal').hidden) closeModal(); });

clock(); setInterval(clock, 15e3);
refresh(); startGPS();
tickReminders(); setInterval(tickReminders, 20e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tickReminders(); });
if (S.places.length + S.items.length > 5 && (!S.meta.lastBackup || Date.now() - S.meta.lastBackup > 14 * DAY)) setTimeout(() => toast('Tip: no backup in the last 2 weeks. Settings → Export backup.', 5000), 4000);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
