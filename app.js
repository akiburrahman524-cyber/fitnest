'use strict';
/* FitNest - free, private, local-first fitness tracker. All data stays in this browser (localStorage). */
const KEY = 'fitnest.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const pad = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return dstr(d); };
const today = () => dstr(new Date());
const fmtDay = s => { const t = today(); if (s === t) return 'Today'; if (s === addDays(t, -1)) return 'Yesterday'; return parseD(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }); };

const ACT = [ // name, MET, icon
  ['Walking', 3.5, '🚶'], ['Running', 9.8, '🏃'], ['Cycling', 7.5, '🚴'], ['Swimming', 7, '🏊'], ['Strength training', 5, '🏋️'],
  ['HIIT', 8.5, '🔥'], ['Yoga', 2.8, '🧘'], ['Football / soccer', 7, '⚽'], ['Cricket', 4.8, '🏏'], ['Badminton', 5.5, '🏸'],
  ['Basketball', 6.5, '🏀'], ['Hiking', 6, '🥾'], ['Jump rope', 11, '➰'], ['Dancing', 5, '💃'], ['Stretching', 2.3, '🤸'], ['Other', 4, '⭐']];
const EXE = ['Push-ups', 'Pull-ups', 'Squats', 'Lunges', 'Plank (sec)', 'Sit-ups', 'Burpees', 'Dips', 'Bench press', 'Deadlift', 'Overhead press', 'Barbell row', 'Bicep curl', 'Lat pulldown', 'Leg press', 'Shoulder press'];
const FOODS = [ // name, serving, kcal, protein, carb, fat
  ['Cooked white rice', '1 cup (160g)', 205, 4, 45, 0.4], ['Roti / chapati', '1 piece', 100, 3, 18, 2.5], ['Roti canai', '1 piece', 300, 6, 38, 13], ['Naan', '1 piece', 260, 8, 45, 5],
  ['Dal (lentil curry)', '1 cup', 230, 12, 36, 4], ['Chicken curry', '1 cup', 300, 25, 8, 18], ['Grilled chicken breast', '100g', 165, 31, 0, 3.6], ['Fish curry', '1 cup', 220, 22, 6, 12],
  ['Beef curry', '1 cup', 350, 28, 7, 23], ['Egg (boiled)', '1 large', 78, 6, 0.6, 5], ['Omelette', '2 eggs', 190, 13, 1, 15], ['Nasi lemak', '1 plate', 650, 18, 85, 26],
  ['Mee goreng', '1 plate', 600, 18, 80, 24], ['Biryani (chicken)', '1 plate', 600, 28, 75, 20], ['Khichuri', '1 plate', 400, 14, 62, 11], ['Paratha', '1 piece', 260, 5, 34, 11],
  ['Bread (white)', '1 slice', 75, 2.5, 14, 1], ['Oatmeal', '1 cup cooked', 160, 6, 28, 3], ['Banana', '1 medium', 105, 1.3, 27, 0.4], ['Apple', '1 medium', 95, 0.5, 25, 0.3],
  ['Mango', '1 cup', 100, 1, 25, 0.6], ['Orange', '1 medium', 62, 1.2, 15, 0.2], ['Papaya', '1 cup', 62, 0.7, 16, 0.4], ['Milk (whole)', '1 cup', 150, 8, 12, 8],
  ['Yogurt (plain)', '1 cup', 150, 9, 17, 4], ['Tea with milk & sugar', '1 cup', 70, 1.5, 12, 2], ['Teh tarik', '1 cup', 130, 3, 22, 3.5], ['Coffee, black', '1 cup', 2, 0.3, 0, 0],
  ['Soft drink', '1 can', 140, 0, 39, 0], ['Orange juice', '1 cup', 110, 2, 26, 0.5], ['Peanuts', '30g', 170, 7, 5, 14], ['Almonds', '30g', 175, 6, 6, 15],
  ['Potato (boiled)', '1 medium', 160, 4, 37, 0.2], ['Sweet potato', '1 medium', 112, 2, 26, 0.1], ['Mixed vegetable curry', '1 cup', 130, 4, 15, 6], ['Salad (mixed)', '1 bowl', 60, 2, 10, 1],
  ['Paneer', '100g', 265, 18, 4, 20], ['Tofu', '100g', 76, 8, 2, 5], ['Chickpeas (cooked)', '1 cup', 270, 15, 45, 4], ['Pasta (cooked)', '1 cup', 220, 8, 43, 1.3],
  ['Pizza', '1 slice', 285, 12, 36, 10], ['Burger (beef)', '1 burger', 500, 25, 40, 26], ['French fries', 'medium', 380, 4, 48, 19], ['Fried chicken', '1 piece', 320, 20, 11, 22],
  ['Samosa', '1 piece', 260, 5, 24, 17], ['Biscuit', '1 piece', 50, 0.6, 7, 2], ['Chocolate bar', '40g', 210, 3, 24, 12], ['Ice cream', '1 scoop', 140, 2, 16, 7],
  ['Whey protein shake', '1 scoop', 120, 24, 3, 1.5], ['Peanut butter', '1 tbsp', 95, 4, 3, 8], ['Cheese', '1 slice', 110, 7, 0.5, 9], ['Butter / ghee', '1 tsp', 40, 0, 0, 4.5],
  ['Coconut water', '1 cup', 46, 2, 9, 0.5], ['Dates', '2 pieces', 130, 1, 35, 0.1], ['Boiled corn', '1 ear', 130, 5, 29, 1.8], ['Sandwich (chicken)', '1 sandwich', 350, 22, 35, 12]];
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const DEF = () => ({ v: 1, profile: { name: '', sex: 'male', age: 28, height: 170, weight: 70, activity: 1.4, goal: 'maintain', country: '', pace: 0.5, diet: 'any', target: 0 }, goals: { cal: 2000, water: 2500, steps: 8000, workout: 30 }, units: 'kg', theme: 'auto', logs: {}, habits: [], habitLog: {}, customFoods: [], onboarded: false, consent: null, macroPct: { p: 25, c: 45, f: 30 }, fast: null, fasts: [], lastSync: '' });
let S;
function load() { try { const r = JSON.parse(localStorage.getItem(KEY)); S = Object.assign(DEF(), r || {}); S.profile = Object.assign(DEF().profile, S.profile); S.goals = Object.assign(DEF().goals, S.goals); } catch (e) { S = DEF(); } }
let saveFail = false;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); saveFail = false; } catch (e) { if (!saveFail) toast('Could not save: storage is full or blocked (private mode?)'); saveFail = true; } }
function L(d) { if (!S.logs[d]) S.logs[d] = { water: 0, steps: 0, food: [], sleep: 0, weight: 0, workouts: [] }; return S.logs[d]; }
const Lr = d => S.logs[d] || { water: 0, steps: 0, food: [], sleep: 0, weight: 0, workouts: [] };
const kcalIn = d => Lr(d).food.reduce((a, f) => a + f.kcal, 0);
const kcalOut = d => Lr(d).workouts.reduce((a, w) => a + (w.kcal || 0), 0);
const wMin = d => Lr(d).workouts.reduce((a, w) => a + (w.min || 0), 0);
const kg2u = k => S.units === 'lb' ? k * 2.20462 : k; const u2kg = v => S.units === 'lb' ? v / 2.20462 : v;
const wfmt = k => k ? (Math.round(kg2u(k) * 10) / 10) + ' ' + S.units : '-';
function bmr() { const p = S.profile; return 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'female' ? -161 : 5); }
function suggestCal() { const t = bmr() * S.profile.activity; const pace = S.profile.pace || 0.5; const adj = S.profile.goal === 'lose' ? -(pace * 7700 / 7) : S.profile.goal === 'gain' ? 300 : 0; return Math.max(1200, Math.round((t + adj) / 10) * 10); }
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); }
function applyTheme() { const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches); document.body.classList.toggle('dark', dark); document.querySelector('meta[name=theme-color]').content = dark ? '#0b1118' : '#f4f6f9'; }
function modal(html) { const m = $('#modal'); m.innerHTML = '<div class="sheet">' + html + '</div>'; m.hidden = false; m.onclick = e => { if (e.target === m) closeM(); }; }
function closeM() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

/* ---------- state ---------- */
let tab = 'today', day = today(), foodQ = '', histRange = 7, track = null;

/* ---------- views ---------- */
function ring(pct, color, big, small) {
  const r = 62, c = 2 * Math.PI * r, p = Math.min(1, Math.max(0, pct));
  return `<div class="ring"><svg width="150" height="150"><circle cx="75" cy="75" r="${r}" fill="none" stroke="var(--ln)" stroke-width="14"/><circle cx="75" cy="75" r="${r}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/></svg><div class="c"><div class="big">${big}</div><div class="sm mu">${small}</div></div></div>`;
}
function bar(v, g, color) { return `<div class="bar"><i style="width:${Math.min(100, g ? v / g * 100 : 0)}%;${color ? 'background:' + color : ''}"></i></div>`; }
function dayBar() { return `<div class="row sp"><button class="sec sm" data-a="prev" aria-label="Previous day">‹</button><div style="text-align:center"><b>${fmtDay(day)}</b><div class="sm mu">${parseD(day).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</div></div><button class="sec sm" data-a="next" ${day >= today() ? 'disabled' : ''} aria-label="Next day">›</button></div>`; }
function streak() { let n = 0, d = today(); if (!active(d)) d = addDays(d, -1); while (active(d)) { n++; d = addDays(d, -1); } return n; }
function active(d) { const l = S.logs[d]; return !!l && (l.food.length || l.workouts.length || l.water || l.steps || l.sleep || l.weight); }

function vToday() {
  const l = Lr(day), g = S.goals, inn = kcalIn(day), out = kcalOut(day);
  const left = g.cal - inn + out;
  const mac = l.food.reduce((a, f) => ({ p: a.p + (f.p || 0), c: a.c + (f.c || 0), f: a.f + (f.f || 0) }), { p: 0, c: 0, f: 0 });
  const hab = S.habits.map(h => `<div class="item"><button class="chk ${(S.habitLog[day] || []).includes(h.id) ? 'on' : ''}" data-a="habit" data-id="${h.id}" aria-label="${esc(h.name)}">${(S.habitLog[day] || []).includes(h.id) ? '✓' : ''}</button><div class="grow">${esc(h.name)}</div><div class="sm mu">🔥 ${habStreak(h.id)}</div></div>`).join('');
  return `<h1>${S.profile.name ? 'Hi, ' + esc(S.profile.name) : 'FitNest'}</h1><div class="sub">${streak() ? '🔥 ' + streak() + '-day streak' : 'Log anything today to start a streak'}</div>
  <div class="card">${dayBar()}</div>
  <div class="card">${ring(inn / Math.max(1, g.cal + out), left < 0 ? 'var(--rd)' : 'var(--ac)', Math.abs(Math.round(left)), left < 0 ? 'kcal over' : 'kcal left')}
   <div class="row sp sm" style="margin-top:10px;text-align:center"><div class="grow"><b>${Math.round(inn)}</b><div class="mu">eaten</div></div><div class="grow"><b>${g.cal}</b><div class="mu">goal</div></div><div class="grow"><b>${Math.round(out)}</b><div class="mu">burned</div></div></div>
   <div class="row sm mu" style="margin-top:8px;justify-content:center;gap:14px"><span>P ${Math.round(mac.p)}g</span><span>C ${Math.round(mac.c)}g</span><span>F ${Math.round(mac.f)}g</span></div></div>
  <div class="grid">
   <div class="card"><h3>💧 Water</h3><div class="big">${l.water}<span class="sm mu"> / ${g.water} ml</span></div>${bar(l.water, g.water, 'var(--ac2)')}<div class="row" style="margin-top:8px;gap:6px"><button class="sec sm" data-a="water" data-v="250">+250</button><button class="sec sm" data-a="water" data-v="500">+500</button><button class="ghost" data-a="water" data-v="-250">−</button></div></div>
   <div class="card"><h3>👟 Steps</h3><div class="big">${l.steps.toLocaleString()}</div><div class="sm mu">goal ${g.steps.toLocaleString()}</div>${bar(l.steps, g.steps, 'var(--wa)')}<div style="margin-top:8px"><button class="sec sm" data-a="steps">Set steps</button></div></div>
   <div class="card"><h3>🏋️ Active</h3><div class="big">${wMin(day)}<span class="sm mu"> / ${g.workout} min</span></div>${bar(wMin(day), g.workout)}<div style="margin-top:8px"><button class="sec sm" data-a="goto" data-t="workouts">Log workout</button></div></div>
   <div class="card"><h3>😴 Sleep</h3><div class="big">${l.sleep || '-'}<span class="sm mu"> h</span></div><div class="sm mu">goal 7-9 h</div><div style="margin-top:8px"><button class="sec sm" data-a="sleep">Set sleep</button></div></div>
  </div>
  <div class="card"><div class="row sp"><h2>⚖️ Weight</h2><b>${wfmt(l.weight)}</b></div><button class="sec sm" data-a="weight">Log weight</button></div>
  <div class="card"><div class="row sp"><h2>Habits</h2><button class="ghost" data-a="addhabit">+ Add</button></div>${hab || '<div class="empty">Add habits like “Stretch 10 min” or “No sugary drinks” and check them off daily.</div>'}</div>`;
}
function habStreak(id) { let n = 0, d = today(); if (!(S.habitLog[d] || []).includes(id)) d = addDays(d, -1); while ((S.habitLog[d] || []).includes(id)) { n++; d = addDays(d, -1); } return n; }

function vWorkouts() {
  const l = Lr(day);
  const list = l.workouts.map(w => `<div class="item"><div style="font-size:24px">${(ACT.find(a => a[0] === w.type) || ACT[15])[2]}</div><div class="grow"><b>${esc(w.name || w.type)}</b><div class="sm mu">${w.min} min · ${Math.round(w.kcal || 0)} kcal${w.dist ? ' · ' + w.dist.toFixed(2) + ' km' : ''}${w.sets && w.sets.length ? ' · ' + w.sets.length + (w.sets.length === 1 ? ' set' : ' sets') : ''}</div>${(w.sets || []).map(s => `<div class="sm mu">${esc(s.ex)}: ${s.reps}${s.w ? ' × ' + s.w + ' kg' : ''}</div>`).join('')}</div><button class="ghost" data-a="delw" data-id="${w.id}" aria-label="Delete">🗑</button></div>`).join('');
  return `<h1>Workouts</h1><div class="card">${dayBar()}</div>
  <div class="grid"><button data-a="addw">+ Log workout</button><button class="sec" data-a="tracker">📍 Live tracker</button></div>
  <div class="card"><div class="row sp"><h2>${fmtDay(day)}</h2><span class="sm mu">${wMin(day)} min · ${Math.round(kcalOut(day))} kcal</span></div>${list || '<div class="empty">No workouts logged. Tap “Log workout” or start a live walk/run.</div>'}</div>`;
}
function vFood() {
  const l = Lr(day), inn = kcalIn(day);
  const byMeal = MEALS.map(m => { const it = l.food.filter(f => f.meal === m); if (!it.length) return ''; return `<div class="card"><div class="row sp"><h2>${m}</h2><span class="sm mu">${Math.round(it.reduce((a, f) => a + f.kcal, 0))} kcal</span></div>${it.map(f => `<div class="item"><div class="grow"><b>${esc(f.name)}</b><div class="sm mu">${f.qty !== 1 ? f.qty + ' × ' : ''}${esc(f.serving || '')} · P${Math.round(f.p)} C${Math.round(f.c)} F${Math.round(f.f)}</div></div><b>${Math.round(f.kcal)}</b><button class="ghost" data-a="delf" data-id="${f.id}" aria-label="Delete">🗑</button></div>`).join('')}</div>`; }).join('');
  return `<h1>Food</h1><div class="card">${dayBar()}</div>
  <div class="card row sp"><div><div class="big">${Math.round(inn)}<span class="sm mu"> / ${S.goals.cal} kcal</span></div></div><button data-a="addfood" data-m="${defMeal()}">+ Add food</button></div>${bar(inn, S.goals.cal)}
  ${byMeal || '<div class="card empty">Nothing logged yet. Search foods and dishes from many countries, or add your own.</div>'}
  <div class="sm mu" style="margin-top:6px">Calories are typical estimates per serving. Your own foods can be saved and reused.</div>`;
}
function defMeal() { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 21 ? 'Dinner' : 'Snacks'; }

function chart(vals, labels, color, goal, unit) { // bar chart svg
  const W = 320, H = 130, n = vals.length, mx = Math.max(goal || 0, ...vals, 1), bw = W / n;
  let s = `<svg viewBox="0 0 ${W} ${H + 18}" width="100%" role="img">`;
  if (goal) { const y = H - goal / mx * H; s += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="var(--mu)" stroke-dasharray="4 4" opacity=".6"/>`; }
  vals.forEach((v, i) => { const h = v / mx * H; s += `<rect x="${i * bw + bw * .15}" y="${H - h}" width="${bw * .7}" height="${h}" rx="3" fill="${color}"/>`; if (n <= 14 || i % 5 === 0) s += `<text x="${i * bw + bw / 2}" y="${H + 13}" text-anchor="middle">${labels[i]}</text>`; });
  return s + '</svg>';
}
function line(pts, color) {
  if (pts.length < 2) return '<div class="empty">Log weight on at least two days to see a trend.</div>';
  const W = 320, H = 120, ys = pts.map(p => p.v), mn = Math.min(...ys) - 1, mx = Math.max(...ys) + 1, xs = pts.map((p, i) => i / (pts.length - 1) * (W - 20) + 10);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + xs[i].toFixed(1) + ' ' + (H - (p.v - mn) / (mx - mn) * (H - 14) - 4).toFixed(1)).join(' ');
  return `<svg viewBox="0 0 ${W} ${H + 16}" width="100%"><path d="${d}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((p, i) => `<circle cx="${xs[i]}" cy="${H - (p.v - mn) / (mx - mn) * (H - 14) - 4}" r="3.5" fill="${color}"/>`).join('')}<text x="4" y="${H + 13}">${pts[0].d.slice(5)}</text><text x="${W - 4}" y="${H + 13}" text-anchor="end">${pts[pts.length - 1].d.slice(5)}</text></svg>`;
}
function vProgress() {
  const days = []; for (let i = histRange - 1; i >= 0; i--) days.push(addDays(today(), -i));
  const lab = days.map(d => parseD(d).toLocaleDateString(undefined, histRange <= 7 ? { weekday: 'narrow' } : { day: 'numeric' }));
  const avg = a => { const f = a.filter(x => x > 0); return f.length ? Math.round(f.reduce((x, y) => x + y, 0) / f.length) : 0; };
  const cal = days.map(kcalIn), st = days.map(d => Lr(d).steps), wt = days.map(d => Lr(d).water), mn = days.map(wMin);
  const wpts = Object.keys(S.logs).filter(d => S.logs[d].weight && d >= addDays(today(), -Math.max(histRange, 30) + 1)).sort().map(d => ({ d, v: kg2u(S.logs[d].weight) }));
  const act = days.filter(active).length, wk = days.reduce((a, d) => a + Lr(d).workouts.length, 0);
  return `<h1>Progress</h1><div class="tabs">${[7, 14, 30].map(n => `<button class="chip ${histRange === n ? 'on' : ''}" data-a="range" data-n="${n}">${n} days</button>`).join('')}</div>
  <div class="grid"><div class="card"><h3>Days active</h3><div class="big">${act}/${histRange}</div></div><div class="card"><h3>Workouts</h3><div class="big">${wk}</div></div><div class="card"><h3>Avg calories</h3><div class="big">${avg(cal)}</div></div><div class="card"><h3>Best streak now</h3><div class="big">🔥 ${streak()}</div></div></div>
  <div class="card"><h2>Calories eaten</h2>${chart(cal, lab, 'var(--ac)', S.goals.cal)}</div>
  <div class="card"><h2>Steps</h2><div class="sm mu">avg ${avg(st).toLocaleString()}</div>${chart(st, lab, 'var(--wa)', S.goals.steps)}</div>
  <div class="card"><h2>Active minutes</h2><div class="sm mu">avg ${avg(mn)} min</div>${chart(mn, lab, 'var(--ac2)', S.goals.workout)}</div>
  <div class="card"><h2>Water (ml)</h2>${chart(wt, lab, '#06b6d4', S.goals.water)}</div>
  <div class="card"><div class="row sp"><h2>Weight (${S.units})</h2><span class="sm mu">${wpts.length ? 'latest ' + wpts[wpts.length - 1].v.toFixed(1) : ''}</span></div>${line(wpts, 'var(--ac)')}</div>`;
}
function vMore() {
  const p = S.profile, g = S.goals;
  return `<h1>Profile & goals</h1><div class="card">
  <label>Name (optional)</label><input id="p_name" value="${esc(p.name)}" maxlength="30">
  <div class="grid" style="margin-top:4px"><div><label>Sex</label><select id="p_sex"><option value="male" ${p.sex === 'male' ? 'selected' : ''}>Male</option><option value="female" ${p.sex === 'female' ? 'selected' : ''}>Female</option></select></div><div><label>Age</label><input id="p_age" type="number" inputmode="numeric" value="${p.age}"></div>
  <div><label>Height (cm)</label><input id="p_h" type="number" inputmode="decimal" value="${p.height}"></div><div><label>Weight (${S.units})</label><input id="p_w" type="number" inputmode="decimal" step="0.1" value="${Math.round(kg2u(p.weight) * 10) / 10}"></div></div>
  <label>Activity level (outside workouts)</label><select id="p_act">${[[1.2, 'Mostly sitting'], [1.4, 'Light activity'], [1.55, 'Moderately active'], [1.75, 'Very active']].map(a => `<option value="${a[0]}" ${p.activity == a[0] ? 'selected' : ''}>${a[1]}</option>`).join('')}</select>
  <label>Goal</label><select id="p_goal"><option value="lose" ${p.goal === 'lose' ? 'selected' : ''}>Lose weight</option><option value="maintain" ${p.goal === 'maintain' ? 'selected' : ''}>Maintain</option><option value="gain" ${p.goal === 'gain' ? 'selected' : ''}>Build muscle / gain</option></select>
  <div class="sm mu" style="margin-top:8px">Suggested daily calories: <b>${suggestCal()}</b> (Mifflin-St Jeor estimate, a guide not medical advice).</div>
  <div class="row" style="margin-top:8px"><button class="sec" data-a="usesug">Use suggestion</button><button data-a="saveprof">Save profile</button></div></div>
  <div class="card"><h2>Daily goals</h2><div class="grid"><div><label>Calories</label><input id="g_cal" type="number" inputmode="numeric" value="${g.cal}"></div><div><label>Water (ml)</label><input id="g_water" type="number" inputmode="numeric" value="${g.water}"></div><div><label>Steps</label><input id="g_steps" type="number" inputmode="numeric" value="${g.steps}"></div><div><label>Active min</label><input id="g_workout" type="number" inputmode="numeric" value="${g.workout}"></div></div><button style="margin-top:10px" data-a="savegoals">Save goals</button></div>
  <div class="card"><h2>App</h2><label>Weight unit</label><select id="s_units"><option value="kg" ${S.units === 'kg' ? 'selected' : ''}>Kilograms</option><option value="lb" ${S.units === 'lb' ? 'selected' : ''}>Pounds</option></select>
  <label>Theme</label><select id="s_theme">${['auto', 'light', 'dark'].map(t => `<option ${S.theme === t ? 'selected' : ''}>${t}</option>`).join('')}</select><button class="sec" style="margin-top:10px" data-a="saveapp">Apply</button></div>
  <div class="card"><h2>Your data</h2><div class="sm mu" style="margin-bottom:8px">Your data is stored on this device. Without an account it never leaves it. Export a backup regularly: clearing browser data deletes it.</div>
  <div class="row" style="flex-wrap:wrap"><button class="sec" data-a="expjson">Backup (JSON)</button><button class="sec" data-a="expcsv">Export CSV</button><button class="sec" data-a="impjson">Restore backup</button><button class="dng" data-a="wipe">Erase all</button></div><input id="file" type="file" accept="application/json" hidden></div>
  <div class="card"><h2>Privacy</h2><div class="sm">${PRIV_SHORT}</div><button class="sec sm" style="margin-top:8px" data-a="privacy">Read full privacy notice</button></div>
  <div class="card"><h2>Install</h2><div class="sm">iPhone: Safari → Share → Add to Home Screen. Android: browser menu → Install app. Works offline once opened.</div></div>
  <div class="card sm mu">FitNest gives estimates for general wellness and is not medical advice. Talk to a doctor before big changes to diet or exercise.<br>It cannot read watch or phone step sensors; enter steps manually.</div>`;
}

/* ---------- render ---------- */
function render() {
  const v = { today: vToday, workouts: vWorkouts, food: vFood, progress: vProgress, more: vMore }[tab]();
  const nav = [['today', '🏠', 'Today'], ['workouts', '🏋️', 'Workouts'], ['food', '🍽️', 'Food'], ['progress', '📈', 'Progress'], ['more', '⚙️', 'More']];
  $('#app').innerHTML = v + `<div class="nav"><div>${nav.map(n => `<button class="${tab === n[0] ? 'on' : ''}" data-a="goto" data-t="${n[0]}"><span>${n[1]}</span>${n[2]}</button>`).join('')}</div></div>`;
}
function go(t) { tab = t; render(); window.scrollTo(0, 0); }

/* ---------- forms ---------- */
function formNum(title, label, val, ok, step) {
  modal(`<h2>${title}</h2><label>${label}</label><input id="f1" type="number" inputmode="decimal" step="${step || 1}" value="${val || ''}" autofocus><div class="row" style="margin-top:12px"><button class="sec grow" data-a="close">Cancel</button><button class="grow" id="fok">Save</button></div>`);
  $('#fok').onclick = () => { ok(num($('#f1').value)); closeM(); render(); };
  setTimeout(() => { const i = $('#f1'); i && i.focus(); }, 50);
}
function addWorkout() {
  let type = 'Running', sets = [];
  const draw = () => {
    modal(`<h2>Log workout</h2><div class="tabs" style="flex-wrap:wrap;overflow:visible">${ACT.map(a => `<button class="chip ${type === a[0] ? 'on' : ''}" data-t="${a[0]}">${a[2]} ${a[0]}</button>`).join('')}</div>
    <div class="grid"><div><label>Duration (min)</label><input id="w_min" type="number" inputmode="numeric" value="${draw.min || 30}"></div><div><label>Distance km (optional)</label><input id="w_dist" type="number" inputmode="decimal" step="0.01" value="${draw.dist || ''}"></div></div>
    <label>Name / note (optional)</label><input id="w_name" maxlength="40" value="${esc(draw.nm || '')}">
    ${type === 'Strength training' ? `<div class="card" style="margin:10px 0"><h3>Sets</h3>${sets.map((s, i) => `<div class="item sm"><div class="grow">${esc(s.ex)}: ${s.reps}${s.w ? ' × ' + s.w + ' kg' : ''}</div><button class="ghost" data-d="${i}">✕</button></div>`).join('')}
      <div class="grid" style="margin-top:6px"><div><label>Exercise</label><input id="s_ex" list="exl" placeholder="e.g. Squats"><datalist id="exl">${EXE.map(e => `<option value="${e}">`).join('')}</datalist></div><div><label>Reps</label><input id="s_r" type="number" inputmode="numeric"></div><div><label>Weight kg</label><input id="s_w" type="number" inputmode="decimal"></div><div style="align-self:end"><button class="sec" id="s_add" style="width:100%">Add set</button></div></div></div>` : ''}
    <div class="sm mu" style="margin-top:8px">Calories are estimated from activity type, time and your weight (MET method).</div>
    <div class="row" style="margin-top:12px"><button class="sec grow" data-a="close">Cancel</button><button class="grow" id="w_ok">Save</button></div>`);
    const keep = () => { draw.min = $('#w_min').value; draw.dist = $('#w_dist').value; draw.nm = $('#w_name').value; };
    document.querySelectorAll('#modal .chip').forEach(c => c.onclick = () => { keep(); type = c.dataset.t; draw(); });
    document.querySelectorAll('#modal [data-d]').forEach(b => b.onclick = () => { keep(); sets.splice(+b.dataset.d, 1); draw(); });
    const sa = $('#s_add'); if (sa) sa.onclick = () => { const ex = $('#s_ex').value.trim(), r = num($('#s_r').value); if (!ex || !r) return toast('Enter exercise and reps'); keep(); sets.push({ ex, reps: r, w: num($('#s_w').value) }); draw(); };
    $('#w_ok').onclick = () => {
      const min = Math.round(num($('#w_min').value)); if (min <= 0 || min > 1440) return toast('Enter minutes between 1 and 1440');
      const met = ACT.find(a => a[0] === type)[1]; keep();
      L(day).workouts.push({ id: uid(), type, name: draw.nm || type, min, kcal: Math.round(met * S.profile.weight * min / 60), dist: num(draw.dist) || undefined, sets: sets.slice() });
      save(); closeM(); render(); toast('Workout saved'); draw.min = draw.dist = draw.nm = '';
    };
  };
  draw.min = draw.dist = draw.nm = ''; draw();
}
function addFood(meal) {
  let q = '', m = meal || defMeal();
  const all = () => S.customFoods.map(f => Object.assign({ custom: 1 }, f)).concat(FOODS.map(f => ({ name: f[0], serving: f[1], kcal: f[2], p: f[3], c: f[4], f: f[5] })));
  const recent = () => { const seen = {}, out = []; Object.keys(S.logs).sort().reverse().slice(0, 14).forEach(d => S.logs[d].food.forEach(f => { if (!seen[f.name] && out.length < 6) { seen[f.name] = 1; out.push({ name: f.name, serving: f.serving, kcal: f.kcal / (f.qty || 1), p: f.p / (f.qty || 1), c: f.c / (f.qty || 1), f: f.f / (f.qty || 1) }); } })); return out; };
  const draw = () => {
    const list = q ? all().filter(f => f.name.toLowerCase().includes(q.toLowerCase())) : recent();
    modal(`<h2>Add food</h2><div class="tabs">${MEALS.map(x => `<button class="chip ${m === x ? 'on' : ''}" data-m="${x}">${x}</button>`).join('')}</div><input id="fq" placeholder="Search foods…" value="${esc(q)}" autocomplete="off">
    <div class="sm mu" style="margin:8px 0 2px">${q ? list.length + ' results' : 'Recent'}</div>
    ${list.slice(0, 40).map((f, i) => `<div class="item" data-i="${i}" style="cursor:pointer"><div class="grow"><b>${esc(f.name)}${f.custom ? ' ★' : ''}</b><div class="sm mu">${esc(f.serving)} · P${f.p} C${f.c} F${f.f}</div></div><b>${Math.round(f.kcal)}</b></div>`).join('') || (q ? '<div class="empty">No match. Add it as a custom food.</div>' : '<div class="empty">Search above to find a food.</div>')}
    <div class="row" style="margin-top:12px"><button class="sec grow" data-a="close">Close</button><button class="grow" id="fc">+ Custom food</button></div>`);
    const fq = $('#fq'); fq.oninput = () => { q = fq.value; draw(); const n = $('#fq'); n.focus(); n.setSelectionRange(q.length, q.length); };
    document.querySelectorAll('#modal [data-m]').forEach(c => c.onclick = () => { m = c.dataset.m; draw(); });
    document.querySelectorAll('#modal .item').forEach(it => it.onclick = () => qty(list[+it.dataset.i]));
    $('#fc').onclick = () => custom();
  };
  const qty = f => {
    modal(`<h2>${esc(f.name)}</h2><div class="sm mu">${esc(f.serving)} = ${Math.round(f.kcal)} kcal</div><label>Servings</label><input id="fqty" type="number" inputmode="decimal" step="0.25" value="1"><div class="sm mu" id="fprev" style="margin-top:8px"></div><div class="row" style="margin-top:12px"><button class="sec grow" id="fback">Back</button><button class="grow" id="fadd">Add to ${m}</button></div>`);
    const pv = () => { const n = num($('#fqty').value); $('#fprev').textContent = Math.round(f.kcal * n) + ' kcal'; }; $('#fqty').oninput = pv; pv();
    $('#fback').onclick = draw;
    $('#fadd').onclick = () => { const n = num($('#fqty').value); if (n <= 0 || n > 50) return toast('Enter servings between 0.1 and 50'); L(day).food.push({ id: uid(), meal: m, name: f.name, serving: f.serving, qty: n, kcal: f.kcal * n, p: f.p * n, c: f.c * n, f: f.f * n }); save(); closeM(); render(); toast('Added'); };
  };
  const custom = () => {
    modal(`<h2>Custom food</h2><label>Name</label><input id="cn" maxlength="40"><label>Serving (e.g. 1 bowl)</label><input id="cs" value="1 serving" maxlength="30"><div class="grid"><div><label>Calories</label><input id="ck" type="number" inputmode="decimal"></div><div><label>Protein g</label><input id="cp" type="number" inputmode="decimal"></div><div><label>Carbs g</label><input id="cc" type="number" inputmode="decimal"></div><div><label>Fat g</label><input id="cf" type="number" inputmode="decimal"></div></div><div class="row" style="margin-top:12px"><button class="sec grow" id="cb">Back</button><button class="grow" id="cok">Save & add</button></div>`);
    $('#cb').onclick = draw;
    $('#cok').onclick = () => { const name = $('#cn').value.trim(), kcal = num($('#ck').value); if (!name || kcal <= 0 || kcal > 5000) return toast('Enter a name and calories (1-5000)'); const f = { name, serving: $('#cs').value.trim() || '1 serving', kcal, p: num($('#cp').value), c: num($('#cc').value), f: num($('#cf').value) }; S.customFoods.push(f); save(); qty(f); };
  };
  draw();
}
function liveTracker() {
  if (!track) track = { type: 'Running', on: false, t0: 0, acc: 0, dist: 0, last: null, id: null, tick: null, gps: true, err: '' };
  const T = track;
  const fmtT = s => pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(Math.floor(s % 60));
  const el = () => T.acc + (T.on ? (Date.now() - T.t0) / 1000 : 0);
  const draw = () => {
    modal(`<h2>Live tracker</h2><div class="tabs">${['Walking', 'Running', 'Cycling', 'Hiking'].map(x => `<button class="chip ${T.type === x ? 'on' : ''}" data-t="${x}" ${T.on || T.acc ? 'disabled' : ''}>${x}</button>`).join('')}</div>
    <div class="timer" id="tt">${fmtT(el())}</div><div class="row sp" style="text-align:center"><div class="grow"><div class="big" id="td">${T.dist.toFixed(2)}</div><div class="sm mu">km</div></div><div class="grow"><div class="big" id="tp">${pace(el())}</div><div class="sm mu">min/km</div></div></div>
    <div class="sm mu" id="te" style="margin:10px 0">${T.err || 'GPS distance works while this screen stays open and the browser has location permission. Without GPS the timer still works.'}</div>
    <div class="row">${!T.on ? `<button class="grow" id="tg">${T.acc ? 'Resume' : 'Start'}</button>` : `<button class="grow sec" id="tg">Pause</button>`}<button class="grow ${T.acc || T.on ? '' : 'sec'}" id="tf" ${T.acc || T.on ? '' : 'disabled'}>Finish & save</button></div><button class="ghost" style="width:100%;margin-top:8px" data-a="trclose">Close (keeps running)</button>`);
    document.querySelectorAll('#modal .chip').forEach(c => c.onclick = () => { T.type = c.dataset.t; draw(); });
    $('#tg').onclick = () => { if (T.on) stop(); else start(); draw(); };
    $('#tf').onclick = finish;
  };
  const pace = s => T.dist > 0.02 ? (() => { const p = s / 60 / T.dist; return Math.floor(p) + ':' + pad(Math.round((p % 1) * 60) % 60); })() : '--';
  const hav = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dl = r(b.lat - a.lat), dn = r(b.lon - a.lon), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const start = () => {
    T.on = true; T.t0 = Date.now(); T.last = null; T.err = '';
    if (navigator.geolocation) T.id = navigator.geolocation.watchPosition(p => { if (p.coords.accuracy > 40) return; const c = { lat: p.coords.latitude, lon: p.coords.longitude }; if (T.last) { const d = hav(T.last, c); if (d > 0.003 && d < 0.5) { T.dist += d; T.last = c; } } else T.last = c; }, e => { T.err = e.code === 1 ? 'Location permission denied: timer only. Enable location for this site to track distance.' : 'GPS unavailable: timer only.'; }, { enableHighAccuracy: true, maximumAge: 2000 });
    else T.err = 'GPS not supported here: timer only.';
    clearInterval(T.tick); T.tick = setInterval(() => { const t = $('#tt'); if (t) { t.textContent = fmtT(el()); $('#td').textContent = T.dist.toFixed(2); $('#tp').textContent = pace(el()); if (T.err) $('#te').textContent = T.err; } }, 1000);
  };
  const stop = () => { T.acc = el(); T.on = false; if (T.id != null) navigator.geolocation.clearWatch(T.id); T.id = null; clearInterval(T.tick); };
  const finish = () => { if (T.on) stop(); const min = Math.max(1, Math.round(T.acc / 60)); const met = ACT.find(a => a[0] === T.type)[1]; L(day === today() ? day : today()).workouts.push({ id: uid(), type: T.type, name: T.type + ' (tracked)', min, kcal: Math.round(met * S.profile.weight * min / 60), dist: +T.dist.toFixed(2) }); save(); track = null; closeM(); render(); toast('Saved ' + min + ' min'); };
  draw();
}

/* ---------- export / import ---------- */
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function exportCSV() {
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const rows = [['date', 'type', 'name', 'value1', 'value2', 'value3']];
  Object.keys(S.logs).sort().forEach(d => { const l = S.logs[d]; if (l.weight) rows.push([d, 'weight_kg', '', l.weight]); if (l.water) rows.push([d, 'water_ml', '', l.water]); if (l.steps) rows.push([d, 'steps', '', l.steps]); if (l.sleep) rows.push([d, 'sleep_h', '', l.sleep]); l.food.forEach(f => rows.push([d, 'food:' + f.meal, f.name, Math.round(f.kcal), Math.round(f.p), Math.round(f.c) + '/' + Math.round(f.f)])); l.workouts.forEach(w => rows.push([d, 'workout', w.name, w.min + ' min', Math.round(w.kcal) + ' kcal', w.dist || ''])); });
  download('fitnest-export.csv', rows.map(r => r.map(q).join(',')).join('\n'), 'text/csv');
}
function validImport(o) { return o && typeof o === 'object' && o.logs && typeof o.logs === 'object' && o.profile && o.goals && Array.isArray(o.habits); }

/* ---------- events ---------- */
function onboard() {
  modal(`<h2>Welcome to FitNest 👋</h2><div class="sm mu" style="margin-bottom:8px">Free forever. No account, no ads. Your data stays on this phone. Set up in 20 seconds (you can change it later).</div>
  <div class="grid"><div><label>Sex</label><select id="o_sex"><option value="male">Male</option><option value="female">Female</option></select></div><div><label>Age</label><input id="o_age" type="number" inputmode="numeric" value="25"></div><div><label>Height (cm)</label><input id="o_h" type="number" inputmode="decimal" value="170"></div><div><label>Weight (kg)</label><input id="o_w" type="number" inputmode="decimal" value="70"></div></div>
  <label>Goal</label><select id="o_goal"><option value="lose">Lose weight</option><option value="maintain" selected>Maintain</option><option value="gain">Build muscle / gain</option></select>
  <button style="width:100%;margin-top:14px" id="o_ok">Start</button><button class="ghost" style="width:100%" id="o_skip">Skip, use defaults</button>`);
  $('#o_ok').onclick = () => { const a = num($('#o_age').value), h = num($('#o_h').value), w = num($('#o_w').value); if (a < 10 || a > 100 || h < 100 || h > 250 || w < 25 || w > 300) return toast('Check age, height and weight'); Object.assign(S.profile, { sex: $('#o_sex').value, age: a, height: h, weight: w, goal: $('#o_goal').value }); S.goals.cal = suggestCal(); S.onboarded = true; save(); closeM(); render(); };
  $('#o_skip').onclick = () => { S.onboarded = true; save(); closeM(); render(); };
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, l = () => L(day);
  switch (a) {
    case 'goto': go(b.dataset.t); break;
    case 'close': closeM(); break;
    case 'prev': day = addDays(day, -1); render(); break;
    case 'next': if (day < today()) { day = addDays(day, 1); render(); } break;
    case 'water': { const v = l().water + num(b.dataset.v); l().water = Math.max(0, Math.min(20000, v)); save(); render(); break; }
    case 'steps': formNum('Steps', 'Total steps for ' + fmtDay(day), Lr(day).steps || '', v => { l().steps = Math.max(0, Math.min(200000, Math.round(v))); save(); }); break;
    case 'sleep': formNum('Sleep', 'Hours slept (night ending ' + fmtDay(day) + ')', Lr(day).sleep || '', v => { l().sleep = Math.max(0, Math.min(24, Math.round(v * 10) / 10)); save(); }, 0.25); break;
    case 'weight': formNum('Weight', 'Weight (' + S.units + ')', Lr(day).weight ? Math.round(kg2u(Lr(day).weight) * 10) / 10 : '', v => { if (v <= 0) return; const k = Math.round(u2kg(v) * 10) / 10; if (k < 20 || k > 400) return toast('Enter a realistic weight'); l().weight = k; if (day === today()) S.profile.weight = k; save(); }, 0.1); break;
    case 'addhabit': modal('<h2>New habit</h2><label>Name</label><input id="hn" maxlength="40" placeholder="e.g. Stretch 10 minutes"><div class="row" style="margin-top:12px"><button class="sec grow" data-a="close">Cancel</button><button class="grow" id="hok">Add</button></div>'); $('#hok').onclick = () => { const n = $('#hn').value.trim(); if (!n) return; S.habits.push({ id: uid(), name: n }); save(); closeM(); render(); }; break;
    case 'habit': { const id = b.dataset.id, s = S.habitLog[day] || (S.habitLog[day] = []), i = s.indexOf(id); i < 0 ? s.push(id) : s.splice(i, 1); save(); render(); break; }
    case 'addw': addWorkout(); break;
    case 'tracker': liveTracker(); break;
    case 'trclose': closeM(); break;
    case 'delw': if (confirm('Delete this workout?')) { l().workouts = l().workouts.filter(w => w.id !== b.dataset.id); save(); render(); } break;
    case 'addfood': addFood(b.dataset.m); break;
    case 'delf': l().food = l().food.filter(f => f.id !== b.dataset.id); save(); render(); break;
    case 'range': histRange = +b.dataset.n; render(); break;
    case 'usesug': S.goals.cal = suggestCal(); save(); render(); toast('Calorie goal set to ' + S.goals.cal); break;
    case 'saveprof': { const age = num($('#p_age').value), h = num($('#p_h').value), w = u2kg(num($('#p_w').value)); if (age < 10 || age > 100 || h < 100 || h > 250 || w < 25 || w > 300) return toast('Check age, height and weight'); Object.assign(S.profile, { name: $('#p_name').value.trim().slice(0, 30), sex: $('#p_sex').value, age, height: h, weight: Math.round(w * 10) / 10, activity: num($('#p_act').value), goal: $('#p_goal').value }); save(); render(); toast('Profile saved'); break; }
    case 'savegoals': { const g = { cal: num($('#g_cal').value), water: num($('#g_water').value), steps: num($('#g_steps').value), workout: num($('#g_workout').value) }; if (g.cal < 800 || g.cal > 8000 || g.water < 200 || g.steps < 100 || g.workout < 1) return toast('Check your goal values'); Object.assign(S.goals, g); save(); toast('Goals saved'); render(); break; }
    case 'saveapp': S.units = $('#s_units').value; S.theme = $('#s_theme').value; save(); applyTheme(); render(); toast('Applied'); break;
    case 'expjson': download('fitnest-backup-' + today() + '.json', JSON.stringify(S), 'application/json'); break;
    case 'expcsv': exportCSV(); break;
    case 'impjson': $('#file').click(); break;
    case 'wipe': if (confirm('Erase ALL FitNest data on this device? This cannot be undone.') && confirm('Really erase everything? Export a backup first if unsure.')) { localStorage.removeItem(KEY); load(); S.onboarded = true; save(); applyTheme(); render(); toast('All data erased'); } break;
  }
});
document.addEventListener('change', e => {
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  const r = new FileReader(); r.onload = () => { try { const o = JSON.parse(r.result); if (!validImport(o)) throw 0; if (!confirm('Replace current data with this backup?')) return; S = Object.assign(DEF(), o); save(); applyTheme(); render(); toast('Backup restored'); } catch (x) { toast('That file is not a valid FitNest backup'); } }; r.readAsText(e.target.files[0]); e.target.value = '';
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && day !== today() && tab === 'today' && !$('#modal').innerHTML) { /* keep viewed day */ } });
load(); applyTheme(); render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
