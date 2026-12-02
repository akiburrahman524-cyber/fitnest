'use strict';
/* FitNest 2: foods, eating guide, Plus features. */
const MEAT = ['chicken_breast', 'chicken_thigh', 'chicken_leg_skin', 'beef_ground', 'beef_stew', 'lamb_cooked', 'goat', 'duck', 'turkey', 'turkey_slice', 'beef_liver', 'pork_cooked', 'pork_belly', 'bacon', 'sausage_pork', 'ham'];
const PORK = ['pork_cooked', 'pork_belly', 'bacon', 'sausage_pork', 'ham', 'beer', 'wine'];
const FISH = ['prawn', 'fish_white', 'mackerel', 'salmon', 'tuna_can', 'sardine', 'squid', 'tuna_fresh'];
const ANIMAL = ['egg', 'egg_raw', 'egg_white', 'milk', 'yogurt', 'cheese_feta', 'cheese_mozz', 'cheese_cheddar', 'paneer', 'butter', 'ghee', 'cream', 'sourcream', 'honey', 'greekyogurt', 'cottage', 'icecream', 'protein_powder'];
function dietOK(keys, diet) {
  if (!diet || diet === 'any') return true;
  const has = l => keys.some(k => l.includes(k));
  if (diet === 'halal') return !has(PORK);
  if (diet === 'pescatarian') return !has(MEAT) && !has(PORK);
  if (diet === 'vegetarian') return !has(MEAT) && !has(PORK) && !has(FISH);
  if (diet === 'vegan') return !has(MEAT) && !has(PORK) && !has(FISH) && !has(ANIMAL);
  return true;
}
const dishKeys = d => d.ing.map(i => i[0]);
const r1 = n => Math.round(n * 10) / 10;
function macroG(kcal, pct) { return { p: Math.round(kcal * pct.p / 100 / 4), c: Math.round(kcal * pct.c / 100 / 4), f: Math.round(kcal * pct.f / 100 / 9) }; }
const nutr = (n, m) => ({ kcal: n.kcal * m, p: n.p * m, c: n.c * m, f: n.f * m, fib: (n.fib || 0) * m, sug: (n.sug || 0) * m, na: (n.na || 0) * m, sat: (n.sat || 0) * m });
function dishList(country) { return DB.dishes.filter(d => !country || d.cc.includes(country)); }
const ingArr = () => Object.entries(DB.ingredients).map(([k, v]) => Object.assign({ key: k }, v));
const cleanName = n => n.replace(/,\s*(raw|all commercial varieties|without salt|NFS)\s*$/i, '').replace(/^(\w)/, c => c.toUpperCase());

/* ---- food search & log ---- */
let FQ = { src: 'dish', q: '', meal: '', all: false, off: null, offErr: '', offBusy: false };
function addFood(meal) {
  FQ.meal = meal || defMeal(); FQ.q = ''; FQ.off = null; FQ.offErr = ''; foodDraw();
}
function foodRows() {
  const q = FQ.q.trim().toLowerCase(), c = S.profile.country, rows = [];
  if (FQ.src === 'mine') return S.customFoods.filter(f => !q || f.name.toLowerCase().includes(q)).map(f => ({ kind: 'custom', name: f.name, sub: f.serving, kcal: f.kcal, badge: 'Yours', f }));
  if (FQ.src === 'dish') {
    let ds = DB.dishes; const mine = c ? dishList(c) : [];
    if (!FQ.all && mine.length && !q) ds = mine; else if (q) ds = ds.filter(d => (d.name + ' ' + d.local + ' ' + d.cc.map(countryName).join(' ')).toLowerCase().includes(q));
    return ds.slice().sort((a, b) => (b.cc.includes(c) ? 1 : 0) - (a.cc.includes(c) ? 1 : 0) || a.name.localeCompare(b.name)).map(d => ({ kind: 'dish', name: d.name, sub: d.serving + ' · ' + d.cc.slice(0, 3).map(countryName).join(', '), kcal: d.n.kcal, badge: 'Estimate', d }));
  }
  if (FQ.src === 'food') return ingArr().filter(i => !q || (i.name + ' ' + i.key).toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 80).map(i => ({ kind: 'ing', name: cleanName(i.name), sub: 'per 100 g · ' + i.cat, kcal: i.per100.kcal, badge: 'USDA', i }));
  if (FQ.src === 'off') return (FQ.off || []).map(p => ({ kind: 'off', name: p.name, sub: (p.brand ? p.brand + ' · ' : '') + 'per 100 g', kcal: p.per100.kcal, badge: 'OFF', p }));
  return rows;
}

function rowInfo(r) {
  if (r.kind === 'dish') return { kcal: r.d.n.kcal, p: r.d.n.p, c: r.d.n.c, f: r.d.n.f, serv: '1 serving (' + r.d.serving + ')', mult: 1, unit: '1 × 1 serving (' + r.d.serving + ')', base: r.d.n };
  if (r.kind === 'ing') { const g = r.i.portions.find(p => p[1] > 0); const m = g ? g[1] / 100 : 1, b = r.i.per100; return { kcal: b.kcal * m, p: b.p * m, c: b.c * m, f: b.f * m, serv: g ? g[0] + ' (' + Math.round(g[1]) + ' g)' : '100 g', mult: m, unit: '1 × ' + (g ? g[0] + ' (' + Math.round(g[1]) + ' g)' : '100 g'), base: b }; }
  if (r.kind === 'off') { const m = r.p.serv ? r.p.serv / 100 : 1, b = r.p.per100; return { kcal: b.kcal * m, p: b.p * m, c: b.c * m, f: b.f * m, serv: r.p.serv ? r.p.servTxt + ' (' + r.p.serv + ' g)' : '100 g', mult: m, unit: '1 × ' + (r.p.serv ? r.p.servTxt + ' (' + r.p.serv + ' g)' : '100 g'), base: b }; }
  const f = r.f; return { kcal: f.kcal, p: f.p, c: f.c, f: f.f, serv: '1 ' + f.serving, mult: 1, unit: '1 × 1 ' + f.serving, base: { kcal: f.kcal, p: f.p, c: f.c, f: f.f } };
}
function quickAdd(i) {
  const r = window.__rows[i]; if (!r) return; const x = rowInfo(r), n = nutr(Object.assign({ fib: 0, sug: 0, na: 0 }, x.base), x.mult);
  const src = { dish: 'Estimate', ing: 'USDA', off: 'OFF', custom: 'Custom' }[r.kind];
  L(day).food.push({ id: uid(), meal: FQ.meal, name: r.name, serving: x.unit, qty: 1, kcal: n.kcal, p: n.p, c: n.c, f: n.f, src }); save(); render(); toast('Added to ' + FQ.meal + ': ' + r.name); foodDraw();
}
function foodDraw() {
  const rows = foodRows(), c = S.profile.country, hasC = c && dishList(c).length;
  const tabs = [['dish', 'Dishes'], ['food', 'Foods (USDA)'], ['off', 'Packaged' + (isPlus() ? '' : ' 🔒')], ['mine', 'My foods']];
  let head = '';
  if (FQ.src === 'dish') head = `<div class="sm mu" style="margin:6px 0">${FQ.q ? rows.length + ' results (all countries)' : hasC ? (FQ.all ? 'All countries' : 'Popular in ' + esc(countryName(c))) + ' · ' + rows.length : c ? 'No dish list for ' + esc(countryName(c)) + ' yet. Showing all.' : 'All countries'}</div>${hasC && !FQ.q ? `<button class="chip ${FQ.all ? '' : 'on'}" data-f="scope" data-v="0">${esc(countryName(c))}</button><button class="chip ${FQ.all ? 'on' : ''}" data-f="scope" data-v="1">All countries</button>` : ''}`;
  if (FQ.src === 'food') head = '<div class="sm mu" style="margin:6px 0">Generic foods from the USDA database, values per 100 g. Pick a portion next.</div>';
  if (FQ.src === 'off') head = isPlus() ? `<div class="row" style="margin:6px 0"><input id="f_bc" inputmode="numeric" placeholder="Barcode number" style="flex:1"><button class="sec sm" data-f="bc">Look up</button>${'BarcodeDetector' in window && navigator.mediaDevices ? '<button class="sec sm" data-f="scan">📷</button>' : ''}</div><button class="sec sm" data-f="offsearch" style="width:100%">Search packaged foods${c ? ' (' + esc(countryName(c)) + ')' : ''}</button><div class="sm mu" style="margin-top:6px">Data from Open Food Facts (user-contributed, can contain errors). Uses the internet.</div>${FQ.offBusy ? '<div class="empty">Searching…</div>' : ''}${FQ.offErr ? `<div class="sm" style="color:var(--rd);margin-top:6px">${esc(FQ.offErr)}</div>` : ''}` : `<div class="card" style="text-align:center"><div style="font-size:30px">🔒</div><b>Packaged food search is a Plus feature</b><div class="sm mu">Look up products by name or barcode.</div><button style="margin-top:8px" data-a="plans">See Plus</button></div>`;
  modal(`<h2>Add food</h2><div class="tabs">${MEALS.map(x => `<button class="chip ${FQ.meal === x ? 'on' : ''}" data-f="meal" data-v="${x}">${x}</button>`).join('')}</div>
  <div class="tabs">${tabs.map(t => `<button class="chip ${FQ.src === t[0] ? 'on' : ''}" data-f="src" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>
  ${FQ.src !== 'off' ? `<input id="fq" placeholder="Search…" value="${esc(FQ.q)}" autocomplete="off">` : ''}${head}
  <div id="flist">${rows.slice(0, 60).map((r, i) => { const x = rowInfo(r); return `<div class="item frow" data-f="pick" data-i="${i}" style="cursor:pointer">${foodVis(r.name, r.kind === 'ing' ? r.i.cat : '', r.kind === 'dish' ? r.d.meal : '')}<div class="grow"><b>${esc(r.name)}</b><div class="sm mu">${Math.round(x.kcal)} kcal, ${esc(x.serv)}</div><div class="sm mu">P ${r1(x.p)} g · C ${r1(x.c)} g · F ${r1(x.f)} g <span class="badge ${r.badge}">${r.badge}</span></div></div><button class="plus" data-f="quick" data-i="${i}" aria-label="Add ${esc(r.name)} to ${esc(FQ.meal)}">+</button></div>`; }).join('') || (FQ.src === 'mine' ? '<div class="empty">No saved foods yet. Add a custom food below.</div>' : FQ.src === 'off' ? '' : '<div class="empty">No match.</div>')}</div>
  <div class="sm mu" style="margin-top:8px">${FQ.src === 'dish' ? '"Estimate" means calories were computed from a typical home recipe using USDA ingredient values. Your portion will differ.' : ''}</div>
  <div class="row" style="margin-top:12px"><button class="sec grow" data-a="close">Close</button><button class="grow" data-f="custom">+ Custom food</button></div>`);
  window.__rows = rows;
  const fq = $('#fq'); if (fq) fq.oninput = () => { FQ.q = fq.value; const lst = $('#flist'); const keep = fq.selectionStart; foodDraw(); const n = $('#fq'); n.focus(); n.setSelectionRange(keep, keep); };
}

/* ---- per-food guidance: NHS per-100g "high" cut-offs (traffic-light labels), general guidance only ---- */
const NHS_URL = 'https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/how-to-read-food-labels/';
const HIGH = [['f', 'fat', 17.5, 'g'], ['sat', 'saturated fat', 5, 'g'], ['sug', 'sugars', 22.5, 'g'], ['na', 'salt', 600, 'mg sodium']];
function per100(base, grams) { const k = 100 / grams, o = {}; ['kcal', 'f', 'sat', 'sug', 'na'].forEach(x => o[x] = (base[x] || 0) * k); return o; }
function flagsFor(p100, useSalt) { return HIGH.filter(h => (h[0] !== 'na' || useSalt) && p100[h[0]] > h[2]).map(h => h[0]); }
const FLAGTXT = { f: 'fat', sat: 'saturated fat', sug: 'sugars', na: 'salt' };
function swapsFor(d) {
  const goal = S.profile.goal, c = S.profile.country, diet = S.profile.diet;
  const f0 = flagsFor(per100(d.n, d.grams), false);
  if (goal !== 'lose' && !f0.length) return { list: [], flags: f0 };
  let pool = DB.dishes.filter(x => x.id !== d.id && x.meal === d.meal && dietOK(dishKeys(x), diet));
  const local = c ? pool.filter(x => x.cc.includes(c)) : [];
  const scope = local.length ? 'local' : 'all'; if (local.length) pool = local;
  pool = pool.filter(x => { const fx = flagsFor(per100(x.n, x.grams), false); return fx.length <= f0.length && (goal === 'lose' ? x.n.kcal <= d.n.kcal * 0.85 : fx.length < f0.length || x.n.sat < d.n.sat * 0.7); });
  pool.sort((a, b) => b.n.kcal - a.n.kcal);
  return { list: pool.slice(0, 3), flags: f0, scope, local: local.length };
}
function guidanceHtml(item, base, grams, mult) {
  const isDrink = item.kind === 'ing' ? /Beverages/.test(item.i.cat) : item.kind === 'dish' ? item.d.meal === 'drink' : false;
  const head = '<div class="sm" style="margin-top:10px"><b>Eat less / eat instead</b> <span class="badge">General guidance</span></div>';
  const foot = `<div class="sm mu" style="margin-top:6px">General information, not medical advice. "High" uses the NHS per-100 g label cut-offs (fat over 17.5 g, saturated fat over 5 g, sugars over 22.5 g, salt over 1.5 g) <a href="${NHS_URL}" target="_blank" rel="noopener">NHS</a>. Always talk to a doctor or dietitian about your own needs.</div>`;
  if (!grams || item.kind === 'custom') return head + '<div class="sm mu">Not enough nutrient detail for this food to give guidance.</div>' + foot;
  if (isDrink) return head + '<div class="sm mu">Drinks use different NHS cut-offs, so FitNest does not flag them.</div>' + foot;
  const p = per100(base, grams), fl = flagsFor(p, item.kind !== 'dish');
  let h = head;
  if (fl.length) h += '<div style="margin-top:4px">' + fl.map(k => `<span class="flag">High in ${FLAGTXT[k]}</span>`).join('') + `</div><div class="sm mu">Per 100 g: ${fl.map(k => { const v = p[k]; return FLAGTXT[k] + ' ' + (k === 'na' ? Math.round(v) + ' mg sodium' : r1(v) + ' g'); }).join(', ')}. Have it less often or in smaller portions.</div>`;
  else h += '<div class="sm mu" style="margin-top:4px">Nothing flagged as high per 100 g.</div>';
  if (item.kind === 'dish') h += '<div class="sm mu">Salt is not flagged for dishes because recipes here leave out added salt and sauces.</div>';
  if (item.kind === 'dish') {
    const sw = swapsFor(item.d);
    if (sw.list.length) h += `<div class="sm" style="margin-top:6px"><b>Lighter options${sw.scope === 'local' ? ' in your country list' : ' (all countries)'}</b></div>` + sw.list.map(x => `<div class="sm mu">• ${esc(x.name)}: ${Math.round(x.n.kcal)} kcal per ${esc(x.serving)} (this one ${Math.round(item.d.n.kcal)})</div>`).join('') + '<div class="sm mu">Same meal type, matches your diet setting, from the FitNest list. Estimates.</div>';
    else if (S.profile.goal === 'lose') h += '<div class="sm mu" style="margin-top:6px">No clearly lighter dish of the same type found in the list for your settings.</div>';
  } else if (item.kind === 'ing') h += '<div class="sm mu" style="margin-top:6px">Swaps are shown for dishes only.</div>';
  return h + foot;
}
function qtyView(item) {
  const m = FQ.meal; let base, units = [], label = '', note = '', badge = '', src = '';
  if (item.kind === 'dish') { const d = item.d; base = d.n; units = [['1 serving (' + d.serving + ')', 1]]; [0.5, 1.5, 2].forEach(x => units.push([x + ' servings', x])); note = d.note || ''; badge = 'Estimate (recipe-based). Typical home recipe, USDA ingredient values. Your portion will differ.'; src = 'Estimate'; }
  else if (item.kind === 'ing') { const i = item.i; base = i.per100; units = [['100 g', 1], ['1 g', 0.01]].concat(i.portions.filter(p => p[1] > 0).slice(0, 5).map(p => [p[0] + ' (' + Math.round(p[1]) + ' g)', p[1] / 100])); badge = 'USDA FoodData Central SR Legacy, FDC ID ' + i.fdc + '. Public domain.'; src = 'USDA'; }
  else if (item.kind === 'off') { base = item.p.per100; units = [['100 g', 1], ['1 g', 0.01]]; if (item.p.serv) units.unshift([item.p.servTxt + ' (' + item.p.serv + ' g)', item.p.serv / 100]); badge = 'Open Food Facts (user-contributed, ODbL). Check the label on your pack.'; src = 'OFF'; }
  else { const f = item.f; base = { kcal: f.kcal, p: f.p, c: f.c, f: f.f }; units = [['1 ' + f.serving, 1]]; src = 'Custom'; }
  const unitCount = units.length;
  modal(`<div class="row" style="gap:10px">${foodVis(item.name, item.kind === 'ing' ? item.i.cat : '', item.kind === 'dish' ? item.d.meal : '', 30)}<h2 style="margin:0">${esc(item.name)}</h2></div><div class="sm mu">${esc(badge)}</div>${note ? `<div class="sm" style="margin-top:6px;color:var(--wa)">${esc(note)}</div>` : ''}
  <label>Portion</label><select id="q_u">${units.map((u, i) => `<option value="${i}">${esc(u[0])}</option>`).join('')}</select><label>How many</label><input id="q_n" type="number" inputmode="decimal" step="0.25" value="1">
  <div class="card" id="q_p" style="margin-top:10px"></div><div id="q_g">${guidanceHtml(item, base, item.kind === 'dish' ? item.d.grams : item.kind === 'custom' ? 0 : 100)}</div><div class="row" style="margin-top:12px"><button class="sec grow" id="q_b">Back</button><button class="grow" id="q_ok">Add to ${m}</button></div>`);
  const calc = () => { const mult = units[+$('#q_u').value][1] * num($('#q_n').value); const n = nutr(Object.assign({ fib: 0, sug: 0, na: 0 }, base), mult); $('#q_p').innerHTML = `<div class="row sp"><b class="big">${Math.round(n.kcal)}</b><span class="mu">kcal</span></div><div class="sm mu">Protein ${r1(n.p)} g · Carbs ${r1(n.c)} g · Fat ${r1(n.f)} g${n.fib ? ' · Fibre ' + r1(n.fib) + ' g' : ''}${n.na ? ' · Sodium ' + Math.round(n.na) + ' mg' : ''}${n.sat ? ' · Sat fat ' + r1(n.sat) + ' g' : ''}${n.sug ? ' · Sugars ' + r1(n.sug) + ' g' : ''}</div>`; return { n, mult }; };
  $('#q_u').onchange = calc; $('#q_n').oninput = calc; calc();
  $('#q_b').onclick = foodDraw;
  $('#q_ok').onclick = () => { const { n, mult } = calc(), cnt = num($('#q_n').value); if (cnt <= 0 || cnt > 100 || n.kcal > 20000) return toast('Enter a sensible amount'); const u = units[+$('#q_u').value][0]; L(day).food.push({ id: uid(), meal: m, name: item.name, serving: cnt + ' × ' + u, qty: 1, kcal: n.kcal, p: n.p, c: n.c, f: n.f, src }); save(); closeM(); render(); toast('Added'); };
}
function customFoodForm() {
  modal(`<h2>Custom food</h2><label>Name</label><input id="cn" maxlength="40"><label>Serving (e.g. 1 bowl)</label><input id="cs" value="serving" maxlength="30"><div class="grid"><div><label>Calories</label><input id="ck" type="number" inputmode="decimal"></div><div><label>Protein g</label><input id="cp" type="number" inputmode="decimal"></div><div><label>Carbs g</label><input id="cc" type="number" inputmode="decimal"></div><div><label>Fat g</label><input id="cf" type="number" inputmode="decimal"></div></div><div class="row" style="margin-top:12px"><button class="sec grow" id="cb">Back</button><button class="grow" id="cok">Save & add</button></div>`);
  $('#cb').onclick = foodDraw;
  $('#cok').onclick = () => { const name = $('#cn').value.trim(), kcal = num($('#ck').value); if (!name || kcal <= 0 || kcal > 5000) return toast('Enter a name and calories (1-5000)'); const f = { name, serving: $('#cs').value.trim() || 'serving', kcal, p: num($('#cp').value), c: num($('#cc').value), f: num($('#cf').value) }; S.customFoods.push(f); save(); qtyView({ kind: 'custom', name: f.name, f }); };
}
/* Open Food Facts */
function offMap(p) {
  const n = p.nutriments || {}; const k = n['energy-kcal_100g'] ?? (n['energy_100g'] != null ? n['energy_100g'] / 4.184 : null);
  if (!p.product_name || k == null || !isFinite(k)) return null;
  const sv = parseFloat(p.serving_quantity);
  return { name: p.product_name.slice(0, 80), brand: (p.brands || '').split(',')[0], code: p.code, per100: { kcal: +k, p: +(n.proteins_100g || 0), c: +(n.carbohydrates_100g || 0), f: +(n.fat_100g || 0), fib: +(n.fiber_100g || 0), sug: +(n.sugars_100g || 0), sat: +(n['saturated-fat_100g'] || 0), na: +((n.sodium_100g || 0) * 1000) }, serv: isFinite(sv) && sv > 0 ? sv : 0, servTxt: p.serving_size || 'serving' };
}
const OFF_F = 'code,product_name,brands,nutriments,serving_size,serving_quantity';
async function offFetch(url) { const r = await fetch(url); if (!r.ok) throw new Error('Open Food Facts returned an error (' + r.status + '). Try again in a minute.'); return r.json(); }
async function offBarcode(code) {
  code = code.replace(/\D/g, ''); if (code.length < 6 || code.length > 14) { FQ.offErr = 'Enter the digits of the barcode.'; return foodDraw(); }
  FQ.offBusy = true; FQ.offErr = ''; foodDraw();
  try { const j = await offFetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=' + OFF_F); const m = j.status === 1 && j.product ? offMap(j.product) : null; FQ.offBusy = false; if (!m) { FQ.off = []; FQ.offErr = 'No product with nutrition data found for that barcode.'; return foodDraw(); } FQ.off = [m]; foodDraw(); }
  catch (e) { FQ.offBusy = false; FQ.offErr = /fetch|network/i.test(e.message) ? 'No connection.' : e.message; foodDraw(); }
}
async function offSearch() {
  const q = FQ.q.trim() || ($('#fq') && $('#fq').value.trim()); const t = prompt('Search packaged foods for:', FQ.q || ''); if (t == null) return; FQ.q = t.trim(); if (FQ.q.length < 2) return;
  FQ.offBusy = true; FQ.offErr = ''; foodDraw();
  const c = S.profile.country; let u = 'https://world.openfoodfacts.org/cgi/search.pl?action=process&json=1&page_size=20&search_simple=1&fields=' + OFF_F + '&search_terms=' + encodeURIComponent(FQ.q);
  if (c) u += '&tagtype_0=countries&tag_contains_0=contains&tag_0=' + encodeURIComponent(countryName(c).toLowerCase());
  try { const j = await offFetch(u); FQ.off = (j.products || []).map(offMap).filter(Boolean).slice(0, 20); FQ.offBusy = false; if (!FQ.off.length) FQ.offErr = 'No products found' + (c ? ' for ' + countryName(c) : '') + '. Try other words or scan the barcode.'; foodDraw(); }
  catch (e) { FQ.offBusy = false; FQ.offErr = /fetch|network/i.test(e.message) ? 'No connection.' : e.message; foodDraw(); }
}
let scanStream = null;
async function scanBarcode() {
  try {
    const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    modal('<h2>Scan barcode</h2><video id="sv" playsinline muted style="width:100%;border-radius:12px"></video><div class="sm mu">Point the camera at the barcode.</div><button class="sec" style="width:100%;margin-top:10px" id="sx">Cancel</button>');
    const v = $('#sv'); v.srcObject = scanStream; await v.play(); let live = true; const stop = () => { live = false; scanStream && scanStream.getTracks().forEach(t => t.stop()); scanStream = null; };
    $('#sx').onclick = () => { stop(); foodDraw(); };
    (async function loop() { while (live) { try { const r = await det.detect(v); if (r.length) { stop(); return offBarcode(r[0].rawValue); } } catch (e) { } await new Promise(r => setTimeout(r, 300)); } })();
  } catch (e) { FQ.offErr = 'Camera not available or permission denied. Type the barcode instead.'; foodDraw(); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-f]'); if (!b) return; const a = b.dataset.f;
  if (a === 'meal') { FQ.meal = b.dataset.v; foodDraw(); }
  else if (a === 'src') { if (b.dataset.v === 'off') { FQ.q = ''; } else FQ.q = ''; FQ.src = b.dataset.v; foodDraw(); }
  else if (a === 'scope') { FQ.all = b.dataset.v === '1'; foodDraw(); }
  else if (a === 'quick') quickAdd(+b.dataset.i);
  else if (a === 'pick') qtyView(window.__rows[+b.dataset.i]);
  else if (a === 'custom') customFoodForm();
  else if (a === 'bc') offBarcode($('#f_bc').value);
  else if (a === 'offsearch') offSearch();
  else if (a === 'scan') scanBarcode();
});

/* ---- eating guide ---- */
const planState = { seed: 0 };
function rng(seed) { let s = seed * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
function buildPlan(kcal, seed) {
  const c = S.profile.country, diet = S.profile.diet, r = rng(seed + 1);
  let ds = dishList(c).filter(d => dietOK(dishKeys(d), diet)), world = false;
  const mains = ds.filter(d => d.meal === 'main'); if (mains.length < 3) { ds = DB.dishes.filter(d => dietOK(dishKeys(d), diet)); world = true; }
  const pick = (arr, tgt) => { let best = null; for (let t = 0; t < 40 && arr.length; t++) { const d = arr[Math.floor(r() * arr.length)]; for (const m of [0.5, 0.75, 1, 1.25, 1.5]) { const err = Math.abs(d.n.kcal * m - tgt); if (!best || err < best.err - 1 || (Math.abs(err - best.err) <= 1 && r() < 0.3)) best = { d, m, err }; } } return best; };
  const bf = ds.filter(d => d.meal === 'breakfast'), mn = ds.filter(d => d.meal === 'main'), sn = ds.filter(d => d.meal === 'snack' || d.meal === 'dessert');
  const fruit = ['banana', 'apple', 'orange', 'mango', 'papaya', 'pineapple', 'guava', 'watermelon', 'strawberry'].map(k => DB.ingredients[k]).filter(Boolean);
  const out = []; const slot = (name, frac, arr) => { const tgt = kcal * frac; const p = arr.length ? pick(arr, tgt) : null; if (p) out.push({ slot: name, d: p.d, m: p.m }); else out.push({ slot: name, none: true }); };
  slot('Breakfast', 0.25, bf.length ? bf : mn); slot('Lunch', 0.35, mn); slot('Dinner', 0.3, mn);
  const sn_t = kcal * 0.1; const fr = fruit[Math.floor(r() * fruit.length)]; const g = Math.round(sn_t / fr.per100.kcal * 100 / 10) * 10;
  out.push({ slot: 'Snack', fruit: fr, g: Math.max(50, Math.min(300, g)) });
  return { out, world };
}
function guideView() {
  const p = S.profile, c = p.country, kcal = S.goals.cal, plus = isPlus(), mac = macroG(kcal, S.macroPct);
  const lose = p.goal === 'lose', pace = p.pace || 0.5;
  const plate = c === 'MY' ? `<div class="card"><h2>Your plate (Malaysia)</h2><div class="sm">The Ministry of Health Malaysia plate guide "Suku Suku Separuh":</div><div class="item sm"><b>¼</b><div class="grow">grains or grain products, ideally wholegrain (brown rice, wholemeal bread)</div></div><div class="item sm"><b>¼</b><div class="grow">fish, poultry, meat or egg</div></div><div class="item sm"><b>½</b><div class="grow">fruit and vegetables</div></div><div class="sm mu">Water instead of sweet drinks. Adult plate about 23 cm. Steam, grill or bake more often than frying. Source: <a href="https://jknsarawak.moh.gov.my/hsibu/suku-suku-separuh-panduan-hidangan-sihat-seimbang/" target="_blank" rel="noopener">MOH Malaysia (Hospital Sibu page)</a></div></div>` : `<div class="card"><h2>Official guidance for your country</h2><div class="sm">Each country publishes its own food-based dietary guidelines. The FAO keeps a list: <a href="${FAO_URL}" target="_blank" rel="noopener">FAO dietary guidelines by country</a>. FitNest does not summarise them for countries where we have not checked the source.</div></div>`;
  modal(`<h2>Eating guide</h2>
  <div class="card"><h3>YOUR TARGET</h3><div class="big" style="color:var(--ac)">${kcal} <span class="sm mu">kcal / day</span></div><div class="sm mu">Goal: ${({ lose: 'lose weight', maintain: 'maintain', gain: 'gain' })[p.goal]}${lose ? ' · ' + pace + ' kg / week' : ''}. Estimated from your profile (Mifflin-St Jeor). It is an estimate, not medical advice.</div>
  ${lose ? `<div class="sm" style="margin-top:8px">NHS: aim to lose 0.5 to 1 kg (1 to 2 lb) a week and be active for 150 minutes a week. CDC: gradual loss of about 1 to 2 pounds a week is more likely to be kept off. <a href="https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/tips-to-help-you-lose-weight/" target="_blank" rel="noopener">NHS</a> · <a href="https://www.cdc.gov/healthy-weight-growth/losing-weight/index.html" target="_blank" rel="noopener">CDC</a></div>` : ''}</div>
  <div class="card"><div class="row sp"><h3>MACROS PER DAY ${plus ? '' : '🔒'}</h3>${plus ? '<button class="ghost" data-g="macro">Edit</button>' : ''}</div>${plus ? `<div class="sm">Protein <b>${mac.p} g</b> · Carbs <b>${mac.c} g</b> · Fat <b>${mac.f} g</b> (${S.macroPct.p}/${S.macroPct.c}/${S.macroPct.f} % of calories)</div><div class="sm mu">US Dietary Guidelines ranges for adults: carbs 45-65%, protein 10-35%, fat 20-35% of calories. <a href="https://www.dietaryguidelines.gov/sites/default/files/2020-12/Dietary%5FGuidelines%5Ffor%5FAmericans%5F2020-2025.pdf" target="_blank" rel="noopener">Source</a></div>` : `<div class="sm mu">Gram targets for protein, carbs and fat are part of Plus.</div><button class="sec sm" data-a="plans" style="margin-top:6px">See Plus</button>`}</div>
  ${plate}
  <div class="card"><div class="row sp"><h3>DAY PLAN BUILDER ${plus ? '' : '🔒'}</h3>${plus ? '<button class="ghost" data-g="shuffle">Shuffle</button>' : ''}</div>${plus ? planHtml() : '<div class="sm mu">Builds a day of meals from dishes of your country that adds up to your calorie target, filtered by your eating preference.</div><button class="sec sm" data-a="plans" style="margin-top:6px">See Plus</button>'}</div>
  <div class="sm mu">General wellness information, not medical advice. If you are under 18, pregnant, have a medical condition or a history of eating disorders, ask a health professional before changing how you eat.</div>
  <button class="sec" style="width:100%;margin-top:8px" data-a="close">Close</button>`);
}
function planHtml() {
  const kcal = S.goals.cal, pl = buildPlan(kcal, planState.seed); let tot = 0; window.__plan = pl;
  const rows = pl.out.map((o, i) => { if (o.none) return `<div class="item sm"><b>${o.slot}</b><div class="grow mu">No matching dish for your preference.</div></div>`; if (o.fruit) { const n = nutr(o.fruit.per100, o.g / 100); tot += n.kcal; return `<div class="item"><div class="grow"><b class="sm mu">${o.slot}</b><div><b>${esc(cleanName(o.fruit.name))}</b></div><div class="sm mu">${o.g} g · USDA</div></div><b>${Math.round(n.kcal)}</b></div>`; } const n = nutr(o.d.n, o.m); tot += n.kcal; return `<div class="item"><div class="grow"><b class="sm mu">${o.slot}</b><div><b>${esc(o.d.name)}</b></div><div class="sm mu">${o.m === 1 ? '1' : o.m} × ${esc(o.d.serving)} · Estimate</div></div><b>${Math.round(n.kcal)}</b></div>`; }).join('');
  return `${rows}<div class="row sp" style="margin-top:6px"><b>Total</b><b>${Math.round(tot)} kcal</b></div>${pl.world ? '<div class="sm mu">We have few dishes for your country with this preference, so dishes from other countries are mixed in.</div>' : ''}<div class="sm mu">Dish values are recipe-based estimates. Portions are scaled to land near your target; real portions differ.</div><button style="width:100%;margin-top:8px" data-g="logplan">Add this plan to today</button>`;
}
function macroEdit() {
  const m = S.macroPct; modal(`<h2>Macro split</h2><div class="sm mu">Share of calories. Must add up to 100. Suggested ranges (US Dietary Guidelines, adults): carbs 45-65, protein 10-35, fat 20-35.</div><div class="grid"><div><label>Protein %</label><input id="m_p" type="number" value="${m.p}"></div><div><label>Carbs %</label><input id="m_c" type="number" value="${m.c}"></div><div><label>Fat %</label><input id="m_f" type="number" value="${m.f}"></div></div><div class="row" style="margin-top:12px"><button class="sec grow" id="m_x">Back</button><button class="grow" id="m_ok">Save</button></div>`);
  $('#m_x').onclick = guideView; $('#m_ok').onclick = () => { const p = num($('#m_p').value), c = num($('#m_c').value), f = num($('#m_f').value); if (Math.round(p + c + f) !== 100) return toast('Must add up to 100'); if (p < 5 || c < 10 || f < 10) return toast('Each share looks too low'); S.macroPct = { p, c, f }; save(); guideView(); };
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-g]'); if (!b) return; const a = b.dataset.g;
  if (a === 'guide') guideView(); else if (a === 'macro') macroEdit(); else if (a === 'shuffle') { planState.seed++; guideView(); }
  else if (a === 'logplan') { const pl = window.__plan; pl.out.forEach(o => { if (o.none) return; const meal = o.slot === 'Snack' ? 'Snacks' : o.slot; if (o.fruit) { const n = nutr(o.fruit.per100, o.g / 100); L(day).food.push({ id: uid(), meal, name: cleanName(o.fruit.name), serving: o.g + ' g', qty: 1, kcal: n.kcal, p: n.p, c: n.c, f: n.f, src: 'USDA' }); } else { const n = nutr(o.d.n, o.m); L(day).food.push({ id: uid(), meal, name: o.d.name, serving: o.m + ' × ' + o.d.serving, qty: 1, kcal: n.kcal, p: n.p, c: n.c, f: n.f, src: 'Estimate' }); } }); save(); closeM(); render(); toast('Plan added to ' + fmtDay(day)); }
  else if (a === 'fast') fastView(); else if (a === 'report') reportView();
  else if (a === 'fstart') { S.fast = { start: Date.now(), hrs: +b.dataset.h }; save(); fastView(); render(); }
  else if (a === 'fend') { const f = S.fast; if (!f) return; S.fasts.unshift({ start: f.start, end: Date.now(), hrs: f.hrs }); S.fasts = S.fasts.slice(0, 30); S.fast = null; save(); fastView(); render(); }
});

/* ---- fasting (Plus) ---- */
function fastView() {
  if (!isPlus()) return paywall('Fasting timer');
  const f = S.fast, el = f ? (Date.now() - f.start) / 3600000 : 0, hh = h => Math.floor(h) + 'h ' + Math.round((h % 1) * 60) + 'm';
  modal(`<h2>Fasting timer</h2>${f ? `<div class="card" style="text-align:center"><div class="sm mu">Fasting for</div><div class="timer">${hh(el)}</div><div class="sm mu">goal ${f.hrs} h · ${el >= f.hrs ? 'goal reached' : hh(f.hrs - el) + ' to go'}</div>${bar(el, f.hrs)}<button class="dng" style="margin-top:10px" data-g="fend">End fast</button></div>` : `<div class="sm mu">Pick a window and start when you stop eating.</div><div class="grid" style="margin-top:8px">${[12, 14, 16, 18].map(h => `<button class="sec" data-g="fstart" data-h="${h}">${h}:${24 - h}</button>`).join('')}</div>`}
  <div class="card"><h3>RECENT</h3>${S.fasts.slice(0, 8).map(x => `<div class="item sm"><div class="grow">${new Date(x.start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div><div>${hh((x.end - x.start) / 3600000)} <span class="mu">of ${x.hrs} h</span></div></div>`).join('') || '<div class="empty">No fasts yet.</div>'}</div>
  <div class="sm mu">A timer only. Fasting is not suitable for everyone: skip it if you are under 18, pregnant, underweight, have diabetes or a history of eating disorders, unless a doctor agrees.</div><button class="sec" style="width:100%;margin-top:8px" data-a="close">Close</button>`);
}

/* ---- weekly report (Plus) ---- */
function reportView() {
  if (!isPlus()) return paywall('Weekly report');
  const t = today(), wk = n => Array.from({ length: 7 }, (_, i) => addDays(t, -(i + n * 7)));
  const stat = days => { const act = days.filter(active), lg = days.filter(d => Lr(d).food.length); const kc = lg.map(kcalIn), avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0; const pr = lg.map(d => Lr(d).food.reduce((a, f) => a + f.p, 0));
    const ws = days.filter(d => Lr(d).weight).sort(); return { act: act.length, foodDays: lg.length, kcal: avg(kc), prot: avg(pr), steps: avg(days.map(d => Lr(d).steps).filter(x => x > 0)), mins: days.reduce((a, d) => a + wMin(d), 0), wo: days.reduce((a, d) => a + Lr(d).workouts.length, 0), w0: ws.length ? Lr(ws[0]).weight : 0, w1: ws.length ? Lr(ws[ws.length - 1]).weight : 0, water: avg(days.map(d => Lr(d).water).filter(x => x > 0)) }; };
  const a = stat(wk(0)), b = stat(wk(1)), dl = (x, y) => y ? (x - y > 0 ? '▲ ' : x - y < 0 ? '▼ ' : '= ') + Math.abs(Math.round(x - y)) : '';
  const row = (l, x, y, u) => `<div class="item sm"><div class="grow">${l}</div><b>${x}${u || ''}</b><span class="mu" style="min-width:70px;text-align:right">${y ? dl(x, y) : ''}</span></div>`;
  modal(`<h2>Weekly report</h2><div class="sm mu">Last 7 days (including today) vs the 7 days before.</div><div class="card">${row('Days active', a.act, b.act, '/7')}${row('Days with food logged', a.foodDays, b.foodDays, '/7')}${row('Avg calories (logged days)', a.kcal, b.kcal)}${row('Avg protein g (logged days)', a.prot, b.prot)}${row('Workouts', a.wo, b.wo)}${row('Active minutes', a.mins, b.mins)}${row('Avg steps (entered)', a.steps, b.steps)}${row('Avg water ml (entered)', a.water, b.water)}<div class="item sm"><div class="grow">Weight change this week</div><b>${a.w0 && a.w1 && a.w0 !== a.w1 ? (kg2u(a.w1 - a.w0) > 0 ? '+' : '') + r1(kg2u(a.w1 - a.w0)) + ' ' + S.units : '-'}</b></div></div><div class="sm mu">Calorie goal ${S.goals.cal}. Averages only count days you logged. Weekly weight swings of a kilo or so are normal water changes.</div><button class="sec" style="width:100%;margin-top:8px" data-a="close">Close</button>`);
}

/* ---- screen wrappers ---- */
const _vFood = vFood, _vToday = vToday, _vMore = vMore;
vFood = function () {
  let h = _vFood(); const c = S.profile.country;
  const extra = `<div class="grid" style="margin:10px 0"><button class="sec" data-g="guide">🥗 Eating guide</button><button class="sec" data-g="report">📊 Weekly report${isPlus() ? '' : ' 🔒'}</button><button class="sec" data-e="eatout" style="grid-column:1/-1">🍽 Eating out near me</button></div><div class="sm mu">Showing foods for: <b>${c ? esc(countryName(c)) : 'all countries'}</b> (change in More)</div>`;
  return h.replace(/<\/div>\s*<div class="card row sp">/, '</div>' + extra + '<div class="card row sp">');
};
vToday = function () {
  let h = _vToday(); const plus = isPlus(), l = Lr(day);
  if (plus) { const mac = macroG(S.goals.cal, S.macroPct), t = l.food.reduce((a, f) => ({ p: a.p + f.p, c: a.c + f.c, f: a.f + f.f }), { p: 0, c: 0, f: 0 });
    const m = (n, v, g, col) => `<div class="sm"><div class="row sp"><span>${n}</span><span class="mu">${Math.round(v)} / ${g} g</span></div>${bar(v, g, col)}</div>`;
    const extra = `<div class="card"><h2>Macro goals</h2>${m('Protein', t.p, mac.p, 'var(--ac2)')}${m('Carbs', t.c, mac.c, 'var(--wa)')}${m('Fat', t.f, mac.f, '#a855f7')}</div><div class="card"><div class="row sp"><h2>⏱ Fasting</h2><button class="sec sm" data-g="fast">${S.fast ? Math.floor((Date.now() - S.fast.start) / 3600000) + ' h in' : 'Open'}</button></div></div>`;
    h = h.replace('<div class="grid">', extra + '<div class="grid">');
  } else h = h.replace('<div class="grid">', `<div class="card row sp" style="border-color:var(--ac)"><div><b>FitNest Plus</b><div class="sm mu">Barcode lookup, macro goals, meal plans, fasting</div></div><button class="sec sm" data-a="plans">See Plus</button></div><div class="grid">`);
  return h;
};
vMore = function () {
  let h = _vMore(); const p = S.profile;
  const countryCard = `<div class="card"><h2>Country and food</h2><label>Country or region</label><select id="s_country"><option value="">All countries</option>${countryList().map(c => `<option value="${c[0]}" ${p.country === c[0] ? 'selected' : ''}>${esc(c[1])}</option>`).join('')}</select><label>Eating preference</label><select id="s_diet">${[['any', 'No preference'], ['halal', 'Halal (no pork or alcohol)'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan'], ['pescatarian', 'Pescatarian']].map(d => `<option value="${d[0]}" ${p.diet === d[0] ? 'selected' : ''}>${d[1]}</option>`).join('')}</select><div class="sm mu" style="margin-top:6px" id="s_cinfo">${cInfo(p.country)}</div>
  <div class="sm mu" style="margin-top:6px">Food data: USDA FoodData Central (public domain); packaged products from Open Food Facts (ODbL, user-contributed). Dish values are recipe-based estimates.</div></div>`;
  const acct = Cloud.signedIn() ? accountCard() : accountCard() + planCardNoAccount();
  return h.replace('<h1>Profile & goals</h1>', '<h1>Profile & goals</h1>' + acct + countryCard);
};
document.addEventListener('change', e => {
  if (e.target.id === 's_country') { S.profile.country = e.target.value; save(); $('#s_cinfo').innerHTML = cInfo(S.profile.country); toast('Country saved'); }
  if (e.target.id === 's_diet') { S.profile.diet = e.target.value; save(); toast('Saved'); }
});

/* ---- start ---- */
(async function start() {
  applyTheme(); render();
  if (!S.onboarded) onboard();
  if (Cloud.signedIn()) { await refreshEnt(); render(); }
})();
