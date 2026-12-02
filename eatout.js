'use strict';
/* FitNest: Eating out. Nearby places from OpenStreetMap (Overpass), matched to a craving by cuisine, diet and name tags.
   OSM has no menus or reviews: this finds likely places, then hands off to the user's map app. No account, no tracking, nothing stored but a short in-session cache. */
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const KEYMAP = [
  [/ramen|udon|soba|noodle|laksa|pho|mee\b/i, ['ramen', 'noodle', 'japanese', 'udon', 'soba']],
  [/salad|vegetable|veggie|greens|bowl/i, ['salad', 'vegetarian', 'vegan']],
  [/chicken|egg|rice|nasi|rendang/i, ['chicken', 'chicken_rice', 'breakfast']],
  [/sushi|sashimi|japanese|teriyaki/i, ['sushi', 'japanese']],
  [/burger|fries/i, ['burger']], [/pizza|pasta|italian/i, ['pizza', 'italian']],
  [/curry|biryani|roti|dosa|indian|tandoori/i, ['indian', 'curry', 'bangladeshi', 'pakistani']],
  [/korean|kimchi|bibimbap/i, ['korean']], [/thai|tom yum/i, ['thai']], [/chinese|dim sum|dumpling/i, ['chinese', 'dim_sum']],
  [/fish|seafood|prawn|grill/i, ['seafood', 'fish', 'grill', 'bbq']], [/coffee|cafe|tea/i, ['coffee_shop', 'cafe', 'tea']], [/vegan|vegetarian|plant/i, ['vegan', 'vegetarian']]
];
let EO = { lat: null, lon: null, q: '', busy: false, msg: '', res: null, city: '', consent: false };
const eoDist = (a, b, c, d) => { const R = 6371000, t = x => x * Math.PI / 180, dl = t(c - a), dn = t(d - b), h = Math.sin(dl / 2) ** 2 + Math.cos(t(a)) * Math.cos(t(c)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
function eoTerms(q) { const t = new Set(); KEYMAP.forEach(([re, l]) => { if (re.test(q)) l.forEach(x => t.add(x)); }); return [...t]; }
function eoWords(q) { return q.toLowerCase().split(/[^a-z0-9\u00c0-\uffff]+/).filter(w => w.length > 2 && !['with', 'and', 'the', 'near', 'food'].includes(w)); }
function eoMatch(t, q, terms, words) {
  const cu = (t.cuisine || '').toLowerCase().split(/[;,]/).map(s => s.trim()), nm = (t.name || '').toLowerCase(), why = [];
  const hit = cu.filter(c => terms.some(x => c.includes(x)));
  if (hit.length) why.push('cuisine tag: ' + hit.join(', '));
  if (words.some(w => nm.includes(w))) why.push('name matches');
  if (/vegetarian|vegan|salad|plant/i.test(q) && (['yes', 'only'].includes(t['diet:vegetarian']) || ['yes', 'only'].includes(t['diet:vegan']))) why.push('vegetarian/vegan tag');
  return why;
}
function eoDiet(t) { const o = []; if (t['diet:halal'] === 'yes') o.push('halal tagged'); if (['yes', 'only'].includes(t['diet:vegetarian'])) o.push('vegetarian tagged'); if (['yes', 'only'].includes(t['diet:vegan'])) o.push('vegan tagged'); if (t['diet:kosher'] === 'yes') o.push('kosher tagged'); return o; }
async function eoOverpass(lat, lon, r) {
  const ql = `[out:json][timeout:20];nwr["amenity"~"^(restaurant|fast_food|cafe|food_court)$"](around:${r},${lat},${lon});out tags center 400;`;
  const one = async url => { const ac = new AbortController(), to = setTimeout(() => ac.abort(), 28000); try { const res = await fetch(url + '?data=' + encodeURIComponent(ql), { signal: ac.signal }); if (!res.ok) throw new Error('busy ' + res.status); return (await res.json()).elements || []; } finally { clearTimeout(to); } };
  try { return await Promise.any(OVERPASS.map(one)); } catch (e) { throw new Error('The free OpenStreetMap servers are busy or unreachable. Try again in a minute.'); }
}
function eoDishes(q) {
  const w = eoWords(q); if (!w.length) return [];
  return DB.dishes.filter(d => dietOK(dishKeys(d), S.profile.diet) && w.some(x => (d.name + ' ' + d.local).toLowerCase().includes(x))).slice(0, 3);
}
function eoMapLinks(p, q) {
  const nm = encodeURIComponent(p.name || 'restaurant');
  return `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((p.name || '') + ' ' + p.lat + ',' + p.lon)}" target="_blank" rel="noopener">Google Maps</a> · <a href="https://maps.apple.com/?q=${nm}&ll=${p.lat},${p.lon}" target="_blank" rel="noopener">Apple Maps</a>`;
}
function eoView() {
  const diet = S.profile.diet && S.profile.diet !== 'any' ? S.profile.diet : '';
  let h = `<h2>🍽 Eating out</h2><div class="sm mu">Find places near you that may serve what you want, then open them in your map app for menu, photos and reviews.</div>
  <label>What do you want to eat?</label><input id="eo_q" placeholder="e.g. ramen, salad, chicken and egg" value="${esc(EO.q)}" autocomplete="off">
  ${diet ? `<div class="sm mu" style="margin-top:4px">Your diet setting: <b>${esc(diet)}</b>. Places are matched by their map tags. A place with no diet tag may still be suitable, so always ask the restaurant.</div>` : ''}
  <div class="card" style="margin-top:10px"><div class="sm"><b>Privacy</b></div><div class="sm mu">Tapping "Use my location" asks your browser for permission once. Your position (rounded to about 100 m) is sent to the free OpenStreetMap Overpass servers to list food places nearby. FitNest does not store it, track you, or send it anywhere else. Or type a place name instead (sent to OpenStreetMap Nominatim).</div></div>
  <div class="row" style="margin-top:10px"><button class="grow" data-e="geo">📍 Use my location</button></div>
  <div class="row" style="margin-top:8px"><input id="eo_c" class="grow" placeholder="Or type a city or area" value="${esc(EO.city)}"><button class="sec" data-e="city">Search</button></div>
  <div class="sm mu" style="margin-top:6px">${EO.busy ? 'Searching…' : esc(EO.msg)}</div><div id="eo_r">${EO.res ? eoResHtml() : ''}</div>
  <div class="sm mu" style="margin-top:10px">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> (ODbL). Volunteer-made, so some places are missing or have no cuisine tags. FitNest cannot see menus, prices or reviews, and cannot confirm allergen or halal status. General information, not medical advice.</div>
  <div class="row" style="margin-top:12px"><button class="sec grow" data-a="close">Close</button></div>`;
  modal(h);
  const q = $('#eo_q'); if (q) q.oninput = () => { EO.q = q.value; };
  const c = $('#eo_c'); if (c) c.oninput = () => { EO.city = c.value; };
}
function eoResHtml() {
  const R = EO.res, q = EO.q.trim();
  let h = '';
  const ds = eoDishes(q);
  if (ds.length) h += `<div class="card"><div class="sm"><b>Typical dishes like this</b> <span class="badge Estimate">Estimate</span></div>${ds.map(d => { const fl = flagsFor(per100(d.n, d.grams), false); return `<div class="sm mu">• ${esc(d.name)}: ${Math.round(d.n.kcal)} kcal per ${esc(d.serving)}${fl.length ? ' · high in ' + fl.map(k => FLAGTXT[k]).join(', ') : ''}</div>`; }).join('')}<div class="sm mu">From the FitNest dish list (home-style recipe estimates, not any restaurant's menu). Restaurant portions and recipes differ.</div></div>`;
  const gq = encodeURIComponent((q || 'restaurant') + ' near ' + EO.lat + ',' + EO.lon);
  h += `<div style="margin:8px 0"><a href="https://www.google.com/maps/search/?api=1&query=${gq}" target="_blank" rel="noopener"><button class="sec" style="width:100%">Search "${esc(q || 'restaurants')}" in Google Maps (menus and reviews)</button></a></div>`;
  h += `<div class="sm"><b>${R.match.length} likely match${R.match.length === 1 ? '' : 'es'}</b> <span class="mu">of ${R.total} food places within ${R.r / 1000} km</span></div>${R.capped ? '<div class="sm mu">Very busy area: the list is capped, so some places may be missing.</div>' : ''}`;
  const row = p => `<div class="item">${placeVis(p.kind)}<div class="grow"><b>${esc(p.name || 'Unnamed place')}</b> <span class="sm mu">${p.d < 1000 ? Math.round(p.d / 10) * 10 + ' m' : (p.d / 1000).toFixed(1) + ' km'} · ${esc(p.kind)}</span><div class="sm mu">${esc((p.cuisine || 'cuisine not tagged').replace(/;/g, ', '))}${p.why.length ? ' · ' + esc(p.why.join(', ')) : ''}</div>${p.diet.length ? `<div class="sm" style="color:var(--ac)">${esc(p.diet.join(', '))}</div>` : ''}${p.hours ? `<div class="sm mu">Hours (from map): ${esc(p.hours)}</div>` : ''}<div class="sm">${eoMapLinks(p, q)}</div></div></div>`;
  h += R.match.slice(0, 20).map(row).join('') || '<div class="sm mu" style="margin:6px 0">No place here is tagged for that. OpenStreetMap often lacks cuisine tags, so try the Google Maps search above.</div>';
  if (!R.match.length || R.match.length < 5) { const others = R.all.filter(p => !p.why.length).slice(0, 5); if (others.length) h += '<div class="sm mu" style="margin-top:8px">Other food places nearby (not matched to your search):</div>' + others.map(row).join(''); }
  return h;
}
async function eoRun(lat, lon) {
  const q = ($('#eo_q') ? $('#eo_q').value : EO.q).trim(); EO.q = q;
  EO.lat = Math.round(lat * 1000) / 1000; EO.lon = Math.round(lon * 1000) / 1000; EO.busy = true; EO.msg = ''; EO.res = null; eoView();
  const key = 'fitnest.eo.' + EO.lat + ',' + EO.lon; let els = null;
  try { const c = JSON.parse(sessionStorage.getItem(key)); if (c && Date.now() - c.t < 600000) els = c.e; } catch (e) { }
  try {
    if (!els) { els = await eoOverpass(EO.lat, EO.lon, 1000); try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), e: els })); } catch (e) { } }
    const terms = eoTerms(q), words = eoWords(q);
    const all = els.map(e => { const t = e.tags || {}, la = e.lat != null ? e.lat : e.center && e.center.lat, lo = e.lon != null ? e.lon : e.center && e.center.lon; if (la == null || !t.name) return null; return { name: t.name, kind: (t.amenity || '').replace('_', ' '), cuisine: t.cuisine || '', hours: t.opening_hours || '', diet: eoDiet(t), lat: la, lon: lo, d: eoDist(EO.lat, EO.lon, la, lo), why: q ? eoMatch(t, q, terms, words) : [] }; }).filter(Boolean).sort((a, b) => a.d - b.d);
    EO.res = { all, match: all.filter(p => p.why.length).sort((a, b) => b.why.length - a.why.length || a.d - b.d), total: all.length, r: 1000, capped: els.length >= 400 }; EO.msg = all.length ? '' : 'No named food places found in this area on OpenStreetMap.';
  } catch (e) { EO.msg = e.message; }
  EO.busy = false; eoView();
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-e]'); if (!b) return; const a = b.dataset.e;
  if (a === 'eatout') { eoView(); return; }
  if (a === 'geo') {
    if (!navigator.geolocation) { EO.msg = 'This browser cannot share location. Type a place instead.'; return eoView(); }
    EO.q = $('#eo_q') ? $('#eo_q').value : EO.q; EO.msg = 'Waiting for your permission…'; eoView();
    navigator.geolocation.getCurrentPosition(p => eoRun(p.coords.latitude, p.coords.longitude), er => { EO.msg = er.code === 1 ? 'Location permission was declined. You can type a place instead.' : 'Could not get your location. Type a place instead.'; eoView(); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
  } else if (a === 'city') {
    const c = $('#eo_c').value.trim(); EO.city = c; EO.q = $('#eo_q').value; if (!c) { EO.msg = 'Type a city or area first.'; return eoView(); }
    EO.busy = true; EO.msg = ''; eoView();
    try { const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(c)); const j = await r.json(); if (!j.length) { EO.busy = false; EO.msg = 'Place not found.'; return eoView(); } eoRun(+j[0].lat, +j[0].lon); }
    catch (er) { EO.busy = false; EO.msg = 'Could not look up that place. Check your connection.'; eoView(); }
  }
});
