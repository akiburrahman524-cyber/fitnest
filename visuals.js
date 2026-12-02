'use strict';
/* FitNest visuals: all icons below are original line drawings made for this app (inline SVG, no external images, no licence needed).
   They are simple pictograms, not photos. */
const svg = (p, s) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const fig = (extra) => `<circle cx="24" cy="9" r="3.5"/>` + extra;
const ACT_ICON = {
  'Walking': `<circle cx="26" cy="9" r="3.5"/><path d="M26 14 L24 27 M24 27 L19 40 M24 27 L31 33 L30 41 M25 18 L18 24 M25 18 L32 23"/>`,
  'Running': `<circle cx="30" cy="9" r="3.5"/><path d="M29 14 L23 26 M23 26 L30 32 L28 41 M23 26 L15 30 L9 38 M28 16 L36 20 L40 16 M28 16 L20 18 L16 24"/>`,
  'Cycling': `<circle cx="11" cy="33" r="7"/><circle cx="37" cy="33" r="7"/><path d="M11 33 L22 33 L28 20 M22 33 L35 20 L37 33 M26 20 H31 M18 18 H24"/>`,
  'Swimming': `<circle cx="34" cy="14" r="3.5"/><path d="M33 19 L22 23 L12 19 M4 36 q5 -4 10 0 t10 0 t10 0 t10 0 M4 30 q5 -4 10 0 t10 0 t10 0 t10 0"/>`,
  'Strength training': `<path d="M8 24 H40"/><rect x="11" y="15" width="4" height="18" rx="1"/><rect x="33" y="15" width="4" height="18" rx="1"/><rect x="6" y="19" width="3" height="10" rx="1"/><rect x="39" y="19" width="3" height="10" rx="1"/>`,
  'HIIT': `<path d="M24 5 C28 14 36 18 36 29 a12 12 0 0 1 -24 0 C12 22 18 20 20 13 C22 18 24 18 24 5 Z"/><path d="M24 27 C27 31 28 33 24 38 C20 33 21 31 24 27"/>`,
  'Yoga': `<circle cx="24" cy="9" r="3.5"/><path d="M24 14 V30 M24 18 L16 10 M24 18 L32 10 M24 30 V42 M24 30 L33 34 L24 37"/>`,
  'Football / soccer': `<circle cx="24" cy="24" r="15"/><path d="M24 17 L30 21 L28 28 H20 L18 21 Z M24 17 V9 M30 21 L38 18 M28 28 L33 35 M20 28 L15 35 M18 21 L10 18"/>`,
  'Cricket': `<path d="M13 37 L31 10 L37 14 L19 41 Z M31 10 L34 5"/><circle cx="37" cy="37" r="4"/>`,
  'Badminton': `<ellipse cx="17" cy="17" rx="9" ry="11" transform="rotate(-35 17 17)"/><path d="M22 26 L34 41 M10 9 L24 25 M13 22 L22 13"/><circle cx="38" cy="10" r="2.5"/><path d="M36 12 L31 17"/>`,
  'Basketball': `<circle cx="24" cy="24" r="15"/><path d="M9 24 H39 M24 9 V39 M13 13 Q20 24 13 35 M35 13 Q28 24 35 35"/>`,
  'Hiking': `<path d="M4 40 L18 14 L26 28 L31 20 L44 40 Z M18 14 L21 20 L16 20"/><path d="M36 6 V16 M36 6 L42 8 L36 10"/>`,
  'Jump rope': `<circle cx="24" cy="9" r="3.5"/><path d="M24 14 V30 M24 18 L14 26 M24 18 L34 26 M24 30 L20 40 M24 30 L28 40 M14 26 Q10 46 24 46 Q38 46 34 26"/>`,
  'Dancing': `<circle cx="24" cy="9" r="3.5"/><path d="M24 14 V28 M24 18 L14 10 M24 18 L34 24 M24 28 L17 40 M24 28 L32 36 L36 42"/>`,
  'Stretching': `<circle cx="24" cy="10" r="3.5"/><path d="M24 15 V30 M24 17 L12 8 M24 17 L36 8 M24 30 L16 42 M24 30 L32 42"/>`,
  'Other': `<path d="M24 5 L29 18 L43 18 L32 27 L36 41 L24 32 L12 41 L16 27 L5 18 L19 18 Z"/>`
};
const ACT_HUE = { 'Walking': 150, 'Running': 15, 'Cycling': 200, 'Swimming': 195, 'Strength training': 260, 'HIIT': 8, 'Yoga': 280, 'Football / soccer': 130, 'Cricket': 90, 'Badminton': 170, 'Basketball': 25, 'Hiking': 110, 'Jump rope': 330, 'Dancing': 310, 'Stretching': 175, 'Other': 45 };
const actIcon = (t, s = 22) => svg(ACT_ICON[t] || ACT_ICON.Other, s);
const actVis = (t, s = 26) => `<div class="vis" style="--h:${ACT_HUE[t] != null ? ACT_HUE[t] : 45}">${actIcon(t, s)}</div>`;

const FOOD_ICON = {
  bowl: `<path d="M6 24 H42 a18 18 0 0 1 -36 0 Z"/><path d="M17 16 q-3 -4 0 -8 M25 16 q-3 -4 0 -8 M33 16 q-3 -4 0 -8"/>`,
  noodle: `<path d="M6 24 H42 a18 18 0 0 1 -36 0 Z"/><path d="M12 20 q4 -4 8 0 t8 0 t8 0 M31 3 L24 20 M37 5 L30 20"/>`,
  flat: `<ellipse cx="24" cy="28" rx="18" ry="9"/><path d="M12 28 q4 -3 8 0 M26 26 q4 -3 8 0 M18 33 q4 -3 8 0"/>`,
  burger: `<path d="M8 20 a16 12 0 0 1 32 0 Z M6 26 H42 M8 31 q4 4 8 0 t8 0 t8 0 t8 0 M8 36 H40 v2 a4 4 0 0 1 -4 4 H12 a4 4 0 0 1 -4 -4 Z"/>`,
  egg: `<path d="M10 26 C7 14 22 8 30 12 C40 14 45 26 37 34 C28 42 12 40 10 26 Z"/><circle cx="24" cy="25" r="6"/>`,
  salad: `<path d="M6 26 H42 a18 16 0 0 1 -36 0 Z M13 26 C11 16 19 12 22 22 M24 26 C22 12 32 8 34 22 M30 26 C34 18 40 18 40 26"/>`,
  meat: `<circle cx="30" cy="17" r="10"/><path d="M23 24 L10 37 M7 35 a3 3 0 1 0 4 4 M11 40 a3 3 0 1 0 4 4"/>`,
  fish: `<ellipse cx="21" cy="24" rx="14" ry="9"/><path d="M35 24 L44 15 V33 Z"/><circle cx="12" cy="22" r="1.5"/>`,
  sushi: `<path d="M8 28 H40 v6 a4 4 0 0 1 -4 4 H12 a4 4 0 0 1 -4 -4 Z M8 28 C12 15 36 15 40 28 M18 18 V28 M28 17 V28"/>`,
  dumpling: `<path d="M5 33 Q24 3 43 33 Z M16 23 V29 M24 19 V29 M32 23 V29"/>`,
  pizza: `<path d="M24 43 L6 12 Q24 4 42 12 Z"/><circle cx="20" cy="18" r="2.5"/><circle cx="29" cy="22" r="2.5"/><circle cx="23" cy="29" r="2"/>`,
  taco: `<path d="M5 35 a19 19 0 0 1 38 0 Z M11 29 q4 -4 8 0 t8 0 t8 0"/>`,
  dessert: `<path d="M16 22 L24 43 L32 22 Z"/><circle cx="24" cy="15" r="9"/>`,
  drink: `<path d="M12 12 H36 L33 43 H15 Z M13 22 H35 M26 3 L30 12"/>`,
  bread: `<path d="M6 32 a18 15 0 0 1 36 0 v9 H6 Z M16 20 L14 28 M25 17 L23 27 M34 20 L32 28"/>`,
  fruit: `<path d="M24 14 C14 8 6 18 10 30 C14 42 20 42 24 40 C28 42 34 42 38 30 C42 18 34 8 24 14 Z M24 14 C24 8 28 5 33 5"/>`,
  veg: `<path d="M8 40 C8 14 24 6 40 8 C42 24 34 40 8 40 Z M8 40 L28 20"/>`,
  dairy: `<path d="M14 12 H34 V43 H14 Z M14 12 L24 5 L34 12 M14 22 H34"/>`,
  nuts: `<path d="M24 6 C35 6 39 17 35 28 C31 39 17 39 13 28 C9 17 13 6 24 6 Z M24 11 V34 M17 18 Q24 22 31 18"/>`,
  grain: `<path d="M24 44 V10 M24 16 q-9 -2 -9 -11 q9 0 9 11 M24 16 q9 -2 9 -11 q-9 0 -9 11 M24 28 q-9 -2 -9 -11 M24 28 q9 -2 9 -11"/>`,
  oil: `<path d="M20 5 H28 V14 L34 22 V43 H14 V22 L20 14 Z M14 30 H34"/>`
};
const FOOD_HUE = { bowl: 35, noodle: 40, flat: 38, burger: 20, egg: 48, salad: 125, meat: 10, fish: 200, sushi: 350, dumpling: 30, pizza: 5, taco: 45, dessert: 320, drink: 190, bread: 33, fruit: 0, veg: 130, dairy: 215, nuts: 28, grain: 50, oil: 55 };
const FOOD_RULES = [['drink', /(^|[^a-z])(teh|tea|coffee|juice|drink|lassi|smoothie|milk tea|beer|wine|soda|cola)([^a-z]|$)/i], ['dessert', /doi|mishti|sticky|dessert|ice cream|cake|pudding|sweet|halwa|kheer|cookie|candy|chocolate/i], ['dumpling', /dumpling|pierogi|momo|gyoza|samosa/i], ['pizza', /pizza|margherita/i], ['taco', /taco|frijoles|burrito|quesadilla/i], ['sushi', /sushi|onigiri|gimbap|sashimi/i], ['noodle', /ramen|noodle|pho\b|laksa|\bmee\b|pad.thai|pancit|pasta|kway|udon|spaghetti|macaroni/i], ['burger', /burger|banh.mi|shawarma|gyro|sandwich|wrap|bratwurst|hot dog/i], ['egg', /omelette|menemen|full.breakfast|\begg|frittata|tortilla/i], ['bread', /toast|baguette|\bbread|bun\b|pao/i], ['salad', /salad|tabbouleh|caprese|gado|som.tam|goi.cuon|ratatouille|sayur|stir.?fry.veg|hummus/i], ['flat', /roti|chapati|paratha|naan|dosa|injera|arepa|pita|pancake|hopper|idli|poha|pitha/i], ['fish', /fish|ilish|ceviche|ikan|prawn|shrimp|seafood|salmon|tuna|sardine|mackerel|squid/i], ['bowl', /rice|nasi|biryani|kabsa|jollof|paella|bibimbap|waakye|chelo|koshari|pilaf|khichuri|congee|porridge|oatmeal|soup|soto|tom.yum|sinigang|borscht|haleem|lentil|dal\b|dhal|curry|stew|pap\b|ugali|oat/i], ['meat', /chicken|beef|lamb|pork|ayam|rendang|bulgogi|asado|kebab|satay|teriyaki|adobo|kung.?pao|nihari|tagine|bhuna|mapo|feijoada|egusi|meat|turkey|duck|steak|sausage|bacon|ham\b|liver|goat/i]];
const CAT_ICON = { 'Cereal Grains and Pasta': 'grain', 'Legumes and Legume Products': 'nuts', 'Poultry Products': 'meat', 'Beef Products': 'meat', 'Lamb, Veal, and Game Products': 'meat', 'Pork Products': 'meat', 'Dairy and Egg Products': 'dairy', 'Finfish and Shellfish Products': 'fish', 'Nut and Seed Products': 'nuts', 'Baked Products': 'bread', 'Vegetables and Vegetable Products': 'veg', 'Fruits and Fruit Juices': 'fruit', 'Fats and Oils': 'oil', 'Sweets': 'dessert', 'Breakfast Cereals': 'grain', 'Sausages and Luncheon Meats': 'meat', 'Spices and Herbs': 'veg', 'Beverages': 'drink', 'Snacks': 'bread' };
function foodKind(name, cat, meal) {
  if (cat && CAT_ICON[cat]) { const n = String(name || ''); if (cat === 'Dairy and Egg Products' && /egg/i.test(n)) return 'egg'; return CAT_ICON[cat]; }
  const n = String(name || ''); for (const [k, re] of FOOD_RULES) if (re.test(n)) return k;
  return meal === 'drink' ? 'drink' : meal === 'dessert' ? 'dessert' : meal === 'breakfast' ? 'egg' : 'bowl';
}
const foodVis = (name, cat, meal, s = 26) => { const k = foodKind(name, cat, meal); return `<div class="vis" style="--h:${FOOD_HUE[k]}">${svg(FOOD_ICON[k], s)}</div>`; };
/* shop-front sign for places found on the map */
const PLACE_HUE = { restaurant: 20, cafe: 35, 'fast food': 5, 'food court': 160 };
const placeVis = (kind, s = 26) => `<div class="vis" style="--h:${PLACE_HUE[kind] != null ? PLACE_HUE[kind] : 20}">${svg('<path d="M6 17 L10 6 H38 L42 17 Z M6 17 q3 5 6 0 q3 5 6 0 q3 5 6 0 q3 5 6 0 q3 5 6 0 q3 5 6 0 M10 23 V42 H38 V23 M19 42 V31 H29 V42"/>', s)}</div>`;
