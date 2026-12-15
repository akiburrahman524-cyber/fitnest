'use strict';
/* FitNest 2: plans, privacy text, account, onboarding. Loaded after app.js (shares its globals). */
const DB = window.FOODDB;
const IS_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const countryName = c => { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(c); } catch (e) { return c; } };
const countryList = () => DB.countries.map(c => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1]));
const detectCountry = () => { try { const m = (navigator.language || '').match(/[-_]([A-Za-z]{2})$/); const c = m && m[1].toUpperCase(); return c && DB.countries.includes(c) ? c : ''; } catch (e) { return ''; } };
const FAO_URL = 'https://www.fao.org/nutrition/education/dietary-guidelines/regions/countries/en/';

const PRIV_SHORT = 'FitNest has no ads, no analytics and no tracking cookies. Without an account everything you enter stays on this device. If you create an account and use cloud backup, your FitNest data (profile, logs, goals) is stored in our cloud database, readable only by you. Barcode and packaged-food lookups send the barcode or search words to Open Food Facts.';
const PRIV_FULL = `<h2>Privacy notice</h2><div class="sm" style="line-height:1.5">
<p><b>Version ${CFG.PRIVACY_VERSION}.</b> Plain-language summary of what FitNest does with data.</p>
<p><b>Eating out (optional).</b> Only if you tap it, FitNest sends your approximate position (rounded to about 100 m) or the place name you type to OpenStreetMap servers (Overpass and Nominatim) to list food places. FitNest does not store it or send it anywhere else. Map links open Google Maps or Apple Maps, which have their own privacy terms.</p>
<p><b>On your device.</b> Your profile, food, workouts, weight, water, sleep, habits and settings are saved in your browser's local storage on this device. If you do not create an account, this data is never sent to us.</p>
<p><b>If you create an account.</b> We store your email address and a password hash (managed by Supabase Auth) so you can sign in. If you tap "Back up now" or switch on automatic sync (Plus), a copy of your FitNest data is saved to a database table that only your own login can read or change (row-level security). You can delete this cloud copy, or your whole account, from More > Account. Deleting the account removes your login and your cloud copy.</p>
<p><b>Where it is stored.</b> Cloud data is hosted by Supabase in the Asia-Pacific region. Supabase is our data processor. Sending data to another country happens if you live outside that region.</p>
<p><b>Third parties you trigger.</b> Packaged-food search and barcode lookup send the barcode or search words (and the country name you chose) to Open Food Facts, a public database. This only happens when you use that feature. Open Food Facts is user-contributed and can contain mistakes.</p>
<p><b>Location.</b> Only the live tracker asks for location, only while it is open. We keep the distance, not the route.</p>
<p><b>Health data.</b> Weight, food and activity are health-related. We use them only to show you your own numbers. We do not sell or share them, and we do not read your phone or watch sensors.</p>
<p><b>Payments.</b> No payment is taken in this version. When paid plans are switched on, payments will be handled by an external payment provider; FitNest will not see or store card numbers.</p>
<p><b>Your choices.</b> Export (JSON/CSV), erase everything on the device, delete cloud data, delete your account, or just never create one.</p>
<p><b>Not medical advice.</b> Numbers are estimates for general wellness. Talk to a doctor before big changes to diet or exercise, especially if you are under 18, pregnant, have a medical condition or a history of eating disorders.</p>
<p class="mu">This notice describes the app's actual behaviour. It is not legal advice, and the operator should have it reviewed for the countries where the app is offered.</p></div>`;

/* ---- plans / entitlement ---- */
let ENT = { plan: 'free', until: null };
function isPlus() {
  if (CFG.PLUS_OPEN) return true;
  if (IS_LOCAL && localStorage.getItem('fitnest.devplus') === '1') return true;
  if (ENT.plan !== 'plus') return false;
  return !ENT.until || new Date(ENT.until) > new Date();
}
async function refreshEnt() { if (!Cloud.signedIn()) { ENT = { plan: 'free', until: null }; return; } try { const e = await Cloud.entitlement(); ENT = e ? { plan: e.plan, until: e.plan_until } : { plan: 'free', until: null }; } catch (e) { } }
const PLUS_FEATURES = [
  ['Packaged food search and barcode lookup (Open Food Facts)', 'Look up products by name or barcode'],
  ['Personal eating plan builder', 'Day plans from dishes of your country, matched to your calorie target and diet'],
  ['Macro goals in grams', 'Protein, carbs and fat targets with daily progress'],
  ['Intermittent fasting timer', 'Fasting windows with history'],
  ['Weekly report', 'This week compared with last week'],
  ['Automatic cloud sync', 'Your data is saved to your account after each change']];
const FREE_FEATURES = ['Food diary with dishes from many countries and USDA foods', 'Calorie target and eating guide', 'Workouts, live GPS tracker, water, steps, sleep, weight, habits', 'Charts, export and import, dark mode', 'Optional account with manual cloud backup and restore'];
function money(n) { const p = CFG.PLANS.plus; return p.symbol + ' ' + n.toFixed(2); }
function priceHtml() {
  const p = CFG.PLANS.plus, b = Payments.breakdown(p.price, CFG.TAX);
  if (!b.configured) return `<div class="big">${money(p.price)}<span class="sm mu"> / ${p.period}</span></div><div class="sm mu">plus applicable tax</div>`;
  const incl = b.mode === 'inclusive';
  return `<div class="big">${money(b.total)}<span class="sm mu"> / ${p.period}</span></div><div class="sm mu">${incl ? 'includes' : 'includes'} ${esc(CFG.TAX.label)} ${money(b.tax)} (${money(b.net)} + ${money(b.tax)})</div>`;
}
function paywall(feature) {
  modal(`<h2>${esc(feature || 'FitNest Plus')} is a Plus feature</h2><div class="sm mu" style="margin-bottom:10px">Free keeps all the basics. Plus adds:</div>${PLUS_FEATURES.map(f => `<div class="item"><div style="color:var(--ac)">✓</div><div class="grow"><b class="sm">${f[0]}</b><div class="sm mu">${f[1]}</div></div></div>`).join('')}<div class="row" style="margin-top:12px"><button class="sec grow" data-a="close">Not now</button><button class="grow" data-a="plans">See plans</button></div>`);
}
function plansView() {
  const plus = isPlus();
  const status = plus ? `<div class="card" style="border-color:var(--ac)"><b>You have Plus</b>${ENT.until ? `<div class="sm mu">until ${new Date(ENT.until).toLocaleDateString()}</div>` : CFG.PLUS_OPEN ? '<div class="sm mu">Plus is open to everyone for now.</div>' : '<div class="sm mu">Developer unlock on this device.</div>'}</div>` : '';
  modal(`<h2>Choose your plan</h2>${status}
  <div class="card"><div class="row sp"><h3>FREE</h3><b>${CFG.PLANS.free.price ? '' : 'RM 0'}</b></div>${FREE_FEATURES.map(f => `<div class="item sm"><div style="color:var(--ac)">✓</div><div class="grow">${f}</div></div>`).join('')}</div>
  <div class="card" style="border:2px solid var(--ac)"><div class="row sp"><h3 style="color:var(--ac)">PLUS</h3><div style="text-align:right">${priceHtml()}</div></div><div class="sm mu" style="margin:6px 0">Everything in Free, plus:</div>${PLUS_FEATURES.map(f => `<div class="item sm"><div style="color:var(--ac)">✓</div><div class="grow">${f[0]}</div></div>`).join('')}
  <button style="width:100%;margin-top:10px" data-a="buyplus">${plus ? 'You already have Plus' : 'Get Plus'}</button>
  <div class="sm mu" style="margin-top:8px">${Payments.configured() ? 'Cancel any time.' : 'Billing is not switched on yet, so Plus cannot be bought right now. Nothing will be charged.'}</div></div>
  <div class="sm mu">Prices are shown in Malaysian ringgit before tax. ${CFG.TAX.rate === null ? 'The tax amount will be shown here once it is set up.' : ''}</div>
  ${IS_LOCAL ? `<div class="card sm"><b>Developer (localhost only)</b><div><button class="sec sm" data-a="devplus">${localStorage.getItem('fitnest.devplus') === '1' ? 'Turn off' : 'Turn on'} test Plus</button></div></div>` : ''}
  <button class="sec" style="width:100%;margin-top:8px" data-a="close">Close</button>`);
}

/* ---- account ---- */
function accountCard() {
  const u = Cloud.user();
  if (!u) return `<div class="card"><h2>Account</h2><div class="sm mu" style="margin-bottom:8px">Optional. An account lets you back up and restore your data and use it on more than one device. FitNest works fully without one.</div><div class="row"><button data-a="signup">Create account</button><button class="sec" data-a="login">Log in</button></div></div>`;
  return `<div class="card"><h2>Account</h2><div class="sm">Signed in as <b>${esc(u.email)}</b></div><div class="sm mu">Plan: ${isPlus() ? 'Plus' : 'Free'} · Last cloud backup: ${S.lastSync ? new Date(S.lastSync).toLocaleString() : 'never'}</div>
  <div class="row" style="flex-wrap:wrap;margin-top:8px"><button class="sec sm" data-a="cbackup">Back up now</button><button class="sec sm" data-a="crestore">Restore from cloud</button><button class="sec sm" data-a="logout">Log out</button></div>
  <div class="row" style="flex-wrap:wrap;margin-top:8px"><button class="ghost" data-a="cdelcloud">Delete cloud data</button><button class="ghost" style="color:var(--rd)" data-a="cdelacct">Delete my account</button></div></div>
  <div class="card"><div class="row sp"><div><h2>Plan</h2><div class="sm mu">${isPlus() ? 'You have Plus.' : 'You are on Free.'}</div></div><button class="sec" data-a="plans">${isPlus() ? 'View plans' : 'See Plus'}</button></div></div>`;
}
function planCardNoAccount() { return Cloud.signedIn() ? '' : `<div class="card"><div class="row sp"><div><h2>Plan</h2><div class="sm mu">You are on Free.</div></div><button class="sec" data-a="plans">See Plus</button></div></div>`; }
function authForm(mode, after) {
  const up = mode === 'signup';
  modal(`<h2>${up ? 'Create account' : 'Log in'}</h2>
  <label>Email</label><input id="a_e" type="email" autocomplete="email" inputmode="email"><label>Password${up ? ' (at least 8 characters)' : ''}</label><input id="a_p" type="password" autocomplete="${up ? 'new-password' : 'current-password'}">
  ${up ? `<label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px"><input id="a_c" type="checkbox" style="width:22px;min-height:22px;margin-top:2px"><span>I have read the <a href="#" data-a="privacy">privacy notice</a> and agree that my FitNest data is stored in my account when I back it up.</span></label>` : '<div class="sm mu" style="margin-top:8px">Forgot your password? Password reset by email is not available yet. You can still use the app without an account, or create a new account.</div>'}
  <div class="sm" id="a_err" style="color:var(--rd);margin-top:8px"></div>
  <div class="row" style="margin-top:12px"><button class="sec grow" id="a_x">${after ? 'Back' : 'Cancel'}</button><button class="grow" id="a_ok">${up ? 'Create account' : 'Log in'}</button></div>
  <button class="ghost" style="width:100%" id="a_sw">${up ? 'I already have an account' : 'Create a new account'}</button>`);
  $('#a_x').onclick = () => after ? after('back') : closeM();
  $('#a_sw').onclick = () => authForm(up ? 'login' : 'signup', after);
  $('#a_ok').onclick = async () => {
    const e = $('#a_e').value.trim(), p = $('#a_p').value, err = $('#a_err');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return err.textContent = 'Enter a valid email address.';
    if (up && p.length < 8) return err.textContent = 'Password must be at least 8 characters.';
    if (up && !$('#a_c').checked) return err.textContent = 'Please confirm you have read the privacy notice.';
    $('#a_ok').disabled = true; err.style.color = 'var(--mu)'; err.textContent = 'Please wait…';
    try {
      if (up) { const r = await Cloud.signUp(e, p, { privacy_version: CFG.PRIVACY_VERSION, consented_at: new Date().toISOString() }); if (!r.ok) { err.style.color = 'var(--rd)'; err.textContent = 'Account created but needs email confirmation, which is not available. Please try a different email or contact support.'; $('#a_ok').disabled = false; return; } }
      else await Cloud.signIn(e, p);
      await refreshEnt();
      if (!up) { const c = await Cloud.pull(); if (c && c.data && validImport(c.data)) { if (confirm('A cloud backup from ' + new Date(c.updated_at).toLocaleString() + ' was found. Replace this device\'s data with it?\n\nOK = use cloud backup\nCancel = keep this device\'s data (and it will replace the cloud copy only when you back up)')) { S = Object.assign(DEF(), c.data); S.onboarded = true; save(); applyTheme(); } } }
      else { try { S.lastSync = await Cloud.push(S); save(); } catch (x) { } }
      toast(up ? 'Account created' : 'Logged in'); after ? after('ok') : (closeM(), render());
    } catch (x) { err.style.color = 'var(--rd)'; err.textContent = /invalid login/i.test(x.message) ? 'Wrong email or password.' : /already registered|already been registered/i.test(x.message) ? 'That email already has an account. Try logging in.' : /network|fetch/i.test(x.message) ? 'No connection. Check your internet and try again.' : x.message; $('#a_ok').disabled = false; }
  };
}
let syncT = null;
const _save = save;
save = function () { _save(); if (Cloud.signedIn() && isPlus() && !saveFail) { clearTimeout(syncT); syncT = setTimeout(async () => { try { S.lastSync = await Cloud.push(S); _save(); } catch (e) { } }, 4000); } };

/* ---- onboarding ---- */
const OB = { step: 0, goal: 'lose', country: '', sex: 'male', age: 28, height: 170, weight: 70, target: 0, activity: 1.4, pace: 0.5, diet: 'any', c13: false, priv: false };
const OB_STEPS = ['welcome', 'goal', 'country', 'body', 'activity', 'diet', 'target', 'consent', 'account', 'plan'];
function onboard() { OB.country = S.profile.country || detectCountry(); OB.step = 0; obDraw(); }
function obCalc() {
  const bm = 10 * OB.weight + 6.25 * OB.height - 5 * OB.age + (OB.sex === 'female' ? -161 : 5), tdee = bm * OB.activity;
  const adj = OB.goal === 'lose' ? -(OB.pace * 7700 / 7) : OB.goal === 'gain' ? 300 : 0; const raw = tdee + adj, kcal = Math.max(1200, Math.round(raw / 10) * 10);
  return { tdee: Math.round(tdee), kcal, floored: raw < 1200 };
}
function obHintText() { const m = []; if (!OB.c13) m.push('"I am 13 or older"'); if (!OB.priv) m.push('"I have read the privacy notice"'); return m.length ? 'Tick ' + m.join(' and ') + ' to continue.' : ''; }
function obDraw() {
  const st = OB_STEPS[OB.step], n = OB_STEPS.length - 1;
  const head = OB.step > 0 ? `<div class="row sp" style="margin-bottom:6px"><button class="ghost" data-ob="back">‹ Back</button><div class="sm mu">${OB.step} of ${n}</div></div><div class="bar" style="margin:0 0 12px"><i style="width:${OB.step / n * 100}%"></i></div>` : '';
  const next = (label, dis) => `<button style="width:100%;margin-top:14px" data-ob="next" ${dis ? 'disabled' : ''}>${label || 'Continue'}</button>`;
  let h = '';
  if (st === 'welcome') h = `<div style="text-align:center;padding:10px 0"><img src="icons/icon-192.png" width="84" height="84" alt="" style="border-radius:20px"><h2 style="font-size:28px;margin:12px 0 0.67em">Welcome to FitNest</h2><div class="mu" style="margin:6px 0 16px">A free fitness and food tracker with foods from many countries. No ads. Your data is yours.</div></div>
    <div class="card sm"><div class="item"><div>🍽️</div><div class="grow">Dishes and foods from countries around the world, with calories and macros</div></div><div class="item"><div>🎯</div><div class="grow">A calorie target built around your goal and pace</div></div><div class="item"><div>🔒</div><div class="grow">Works without an account. Nothing leaves your device unless you choose</div></div></div>
    ${next('Get started')}<button class="ghost" style="width:100%" data-ob="login">I already have an account</button>`;
  if (st === 'goal') h = `<h2>What is your main goal?</h2><div class="sub">You can change this any time.</div>${[['lose', '🔻', 'Lose weight'], ['maintain', '⚖️', 'Maintain my weight'], ['gain', '💪', 'Gain weight / build muscle'], ['eat', '🥗', 'Eat healthier']].map(g => `<button class="opt ${OB.goal === g[0] ? 'on' : ''}" data-ob="goal" data-v="${g[0]}"><span>${g[1]}</span>${g[2]}</button>`).join('')}${next()}`;
  if (st === 'country') h = `<h2>Where do you live?</h2><div class="sub">We show dishes and foods people commonly eat there first. You can still search every country.</div><label>Country or region</label><select id="ob_c"><option value="">Choose…</option>${countryList().map(c => `<option value="${c[0]}" ${OB.country === c[0] ? 'selected' : ''}>${esc(c[1])}</option>`).join('')}</select><div class="sm mu" id="ob_cn" style="margin-top:8px">${cInfo(OB.country)}</div>${next()}`;
  if (st === 'body') h = `<h2>About you</h2><div class="sub">Used only to estimate calories. Estimates are not medical advice.</div><div class="grid"><div><label>Sex (for the calorie formula)</label><select id="ob_sex"><option value="male" ${OB.sex === 'male' ? 'selected' : ''}>Male</option><option value="female" ${OB.sex === 'female' ? 'selected' : ''}>Female</option></select></div><div><label>Age</label><input id="ob_age" type="number" inputmode="numeric" value="${OB.age}"></div><div><label>Height (cm)</label><input id="ob_h" type="number" inputmode="decimal" value="${OB.height}"></div><div><label>Weight (kg)</label><input id="ob_w" type="number" inputmode="decimal" value="${OB.weight}"></div></div>${OB.goal === 'lose' || OB.goal === 'gain' ? `<label>Goal weight (kg, optional)</label><input id="ob_t" type="number" inputmode="decimal" value="${OB.target || ''}">` : ''}<div class="sm" id="ob_err" style="color:var(--rd);margin-top:8px"></div>${next()}`;
  if (st === 'activity') h = `<h2>How active are you?</h2><div class="sub">Outside of workouts you log.</div>${[[1.2, 'Mostly sitting', 'Desk job, little walking'], [1.4, 'Lightly active', 'Some walking or standing'], [1.55, 'Moderately active', 'On your feet a lot, or exercise most days'], [1.75, 'Very active', 'Physical job or hard training']].map(a => `<button class="opt ${OB.activity == a[0] ? 'on' : ''}" data-ob="act" data-v="${a[0]}"><div><b>${a[1]}</b><div class="sm mu">${a[2]}</div></div></button>`).join('')}${OB.goal === 'lose' ? `<h3 style="margin-top:14px">Weekly pace</h3><div class="tabs">${[0.25, 0.5, 0.75].map(p => `<button class="chip ${OB.pace === p ? 'on' : ''}" data-ob="pace" data-v="${p}">${p} kg / week</button>`).join('')}</div><div class="sm mu">The NHS suggests aiming for 0.5 to 1 kg a week. Slower is fine.</div>` : ''}${next()}`;
  if (st === 'diet') h = `<h2>Any eating preference?</h2><div class="sub">Used to filter meal suggestions. It does not change your logging.</div>${[['any', 'No preference'], ['halal', 'Halal (no pork or alcohol)'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan'], ['pescatarian', 'Pescatarian (fish, no meat)']].map(d => `<button class="opt ${OB.diet === d[0] ? 'on' : ''}" data-ob="diet" data-v="${d[0]}">${d[1]}</button>`).join('')}<div class="sm mu" style="margin-top:8px">Halal here means the dish contains no pork or alcohol. It does not certify how meat was prepared.</div>${next()}`;
  if (st === 'target') { const c = obCalc(), mac = macroG(c.kcal, S.macroPct); const wk = (OB.goal === 'lose' && OB.target && OB.target < OB.weight) ? Math.ceil((OB.weight - OB.target) / OB.pace) : (OB.goal === 'gain' && OB.target > OB.weight ? Math.ceil((OB.target - OB.weight) / 0.25) : 0);
    h = `<h2>Your daily target</h2><div class="card" style="text-align:center"><div class="big" style="font-size:44px;color:var(--ac)">${c.kcal}</div><div class="mu">calories per day</div><div class="sm mu" style="margin-top:6px">Protein ${mac.p} g · Carbs ${mac.c} g · Fat ${mac.f} g</div></div>
    <div class="sm mu" style="line-height:1.5">Estimated daily energy use: about ${c.tdee} kcal (Mifflin-St Jeor formula). ${OB.goal === 'lose' ? `Target is that minus about ${Math.round(OB.pace * 7700 / 7)} kcal a day for ${OB.pace} kg a week (a rule of thumb: about 7,700 kcal per kg; real results vary).` : ''}${wk ? ` At that pace, ${OB.target} kg would take roughly ${wk} weeks. This is a rough estimate, not a promise.` : ''}${c.floored ? ' Your pace would go below 1,200 kcal, so the target is held at 1,200. Very low calorie plans should be supervised by a health professional.' : ''}</div>
    ${OB.age < 18 ? '<div class="sm" style="color:var(--wa);margin-top:8px">You are under 18: weight-loss targets are not suitable for growing bodies. Please talk to a doctor or dietitian.</div>' : ''}${next()}`; }
  if (st === 'consent') h = `<h2>Privacy and permissions</h2><div class="sm mu" style="margin-bottom:8px">${PRIV_SHORT}</div><button class="sec sm" data-a="privacy">Read the full notice</button>
    <label class="chk-l"><input id="ob_13" type="checkbox" ${OB.c13 ? 'checked' : ''}><span>I am 13 or older.</span></label>
    <label class="chk-l"><input id="ob_pr" type="checkbox" ${OB.priv ? 'checked' : ''}><span>I have read the privacy notice and I agree to FitNest storing my entries on this device.</span></label>
    <div class="card sm" style="margin-top:10px"><b>Permissions</b><div class="item"><div>📍</div><div class="grow">Location: only if you open the live tracker. Your browser will ask then. Optional.</div></div><div class="item"><div>📷</div><div class="grow">Camera: only if you scan a barcode (Plus). Optional.</div></div><div class="item"><div>🔔</div><div class="grow">No notifications, no contacts, no health-sensor access.</div></div></div><div class="sm mu" id="ob_hint" style="margin:10px 0 0">${obHintText()}</div>${next('Agree and continue', !(OB.c13 && OB.priv))}`;
  if (st === 'account') h = `<h2>Save your progress?</h2><div class="sub">An account is optional. It lets you back up your data and use it on another device.</div><button style="width:100%" data-ob="signup">Create account</button><button class="sec" style="width:100%;margin-top:8px" data-ob="login">Log in</button><button class="ghost" style="width:100%;margin-top:8px" data-ob="next">Continue without an account</button><div class="sm mu" style="margin-top:8px">You can create one later in More.</div>`;
  if (st === 'plan') h = `<h2>Pick a plan</h2><div class="sub">Free has everything you need to log food and training.</div>
    <div class="card"><h3>FREE</h3>${FREE_FEATURES.map(f => `<div class="item sm"><div style="color:var(--ac)">✓</div><div class="grow">${f}</div></div>`).join('')}</div>
    <div class="card" style="border:2px solid var(--ac)"><div class="row sp"><h3 style="color:var(--ac)">PLUS</h3><div style="text-align:right">${priceHtml()}</div></div>${PLUS_FEATURES.map(f => `<div class="item sm"><div style="color:var(--ac)">✓</div><div class="grow">${f[0]}</div></div>`).join('')}<div class="sm mu" style="margin-top:8px">${Payments.configured() ? 'Cancel any time.' : 'Billing is not switched on yet. Plus cannot be bought right now and nothing will be charged.'}</div></div>
    <button style="width:100%" data-ob="finish">Continue with Free</button><button class="sec" style="width:100%;margin-top:8px" data-ob="plus">Get Plus</button>`;
  const m = $('#modal'); m.innerHTML = '<div class="sheet full">' + head + h + '</div>'; m.hidden = false; m.onclick = null;
  m.querySelector('.sheet').scrollTop = 0;
  const c = $('#ob_c'); if (c) c.onchange = () => { OB.country = c.value; $('#ob_cn').innerHTML = cInfo(OB.country); };
  ['ob_13', 'ob_pr'].forEach(id => { const x = $('#' + id); if (x) x.onchange = () => { OB.c13 = $('#ob_13').checked; OB.priv = $('#ob_pr').checked; document.querySelector('[data-ob=next]').disabled = !(OB.c13 && OB.priv); const hh = $('#ob_hint'); if (hh) hh.textContent = obHintText(); }; });
}
function cInfo(c) { if (!c) return ''; const n = DB.dishes.filter(d => d.cc.includes(c)).length; return n ? `${n} dishes from ${esc(countryName(c))} are in our list, plus USDA foods.` : `We do not have a dish list for ${esc(countryName(c))} yet. You will see general USDA foods, can search packaged foods (Plus), and can add your own foods.`; }
function obNext() {
  const st = OB_STEPS[OB.step];
  if (st === 'country' && !OB.country) return toast('Please choose a country');
  if (st === 'body') {
    const a = num($('#ob_age').value), h = num($('#ob_h').value), w = num($('#ob_w').value), t = $('#ob_t') ? num($('#ob_t').value) : 0, e = $('#ob_err');
    if (a < 13 || a > 100 || h < 100 || h > 250 || w < 25 || w > 300) return e.textContent = 'Please check age (13-100), height (100-250 cm) and weight (25-300 kg).';
    if (t && (t < 25 || t > 300)) return e.textContent = 'Goal weight looks wrong.';
    Object.assign(OB, { sex: $('#ob_sex').value, age: a, height: h, weight: w, target: t });
  }
  OB.step++; obDraw();
}
function obFinish(openPlans) {
  const c = obCalc();
  Object.assign(S.profile, { sex: OB.sex, age: OB.age, height: OB.height, weight: OB.weight, activity: OB.activity, goal: OB.goal === 'eat' ? 'maintain' : OB.goal, country: OB.country, pace: OB.pace, diet: OB.diet, target: OB.target });
  S.goals.cal = c.kcal; S.onboarded = true; S.consent = { v: CFG.PRIVACY_VERSION, at: new Date().toISOString(), over13: true };
  _save(); closeM(); applyTheme(); render(); if (openPlans) plansView();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ob]'); if (!b) return; const a = b.dataset.ob;
  if (a === 'back') { OB.step = Math.max(0, OB.step - 1); obDraw(); }
  else if (a === 'next') obNext();
  else if (a === 'goal') { OB.goal = b.dataset.v; obDraw(); }
  else if (a === 'act') { OB.activity = +b.dataset.v; obDraw(); }
  else if (a === 'pace') { OB.pace = +b.dataset.v; obDraw(); }
  else if (a === 'diet') { OB.diet = b.dataset.v; obDraw(); }
  else if (a === 'login' || a === 'signup') { if (a === 'signup' && !(OB.c13 && OB.priv) && OB.step < 7) { OB.step = OB_STEPS.indexOf('consent'); return obDraw(), toast('Please review privacy first'); } authForm(a, r => { if (r === 'ok') { if (S.onboarded && Cloud.signedIn() && a === 'login') { closeM(); render(); } else { OB.step = OB_STEPS.indexOf('plan'); obDraw(); } } else obDraw(); }); }
  else if (a === 'finish') obFinish(false);
  else if (a === 'plus') obFinish(true);
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  try {
    switch (a) {
      case 'privacy': { e.preventDefault(); let o = document.getElementById('priv'); if (!o) { o = document.createElement('div'); o.id = 'priv'; document.body.appendChild(o); } o.innerHTML = '<div class="sheet">' + PRIV_FULL + '<button style="width:100%;margin-top:10px" id="pv_x">Close</button></div>'; o.style.display = 'flex'; o.onclick = ev => { if (ev.target === o || ev.target.id === 'pv_x') o.style.display = 'none'; }; break; }
      case 'plans': plansView(); break;
      case 'buyplus': { const r = await Payments.startCheckout('plus'); toast(r.message); break; }
      case 'devplus': localStorage.setItem('fitnest.devplus', localStorage.getItem('fitnest.devplus') === '1' ? '0' : '1'); plansView(); render(); break;
      case 'signup': authForm('signup'); break;
      case 'login': authForm('login'); break;
      case 'logout': Cloud.signOut(); ENT = { plan: 'free', until: null }; render(); toast('Logged out. Your data stays on this device.'); break;
      case 'cbackup': toast('Backing up…'); S.lastSync = await Cloud.push(S); _save(); render(); toast('Backed up'); break;
      case 'crestore': { const c = await Cloud.pull(); if (!c || !validImport(c.data)) return toast('No cloud backup found'); if (confirm('Replace this device\'s data with the cloud backup from ' + new Date(c.updated_at).toLocaleString() + '?')) { S = Object.assign(DEF(), c.data); S.onboarded = true; _save(); applyTheme(); render(); toast('Restored'); } break; }
      case 'cdelcloud': if (confirm('Delete your cloud copy? Data on this device stays.')) { await Cloud.deleteCloudData(); S.lastSync = ''; _save(); render(); toast('Cloud data deleted'); } break;
      case 'cdelacct': if (confirm('Delete your account and cloud data permanently? Data on this device stays.') && confirm('This cannot be undone. Delete the account?')) { try { await Cloud.deleteAccount(); ENT = { plan: 'free', until: null }; S.lastSync = ''; _save(); render(); toast('Account deleted'); } catch (x) { toast('Could not delete: ' + x.message); } } break;
    }
  } catch (x) { toast(/fetch|network/i.test(x.message) ? 'No connection. Try again.' : x.message); }
});
