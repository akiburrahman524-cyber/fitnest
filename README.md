# FitNest

Free fitness and food tracker (installable web app). Live: https://akiburrahman524-cyber.github.io/fitnest/

- Local-first: works with no account. Data in browser localStorage.
- Optional account + cloud backup via Supabase (Free plan). Row-level security: each user reads/writes only their own rows.
- Plans: Free and Plus (RM 10.00/month before tax). **Billing is not connected.** `payments.js` is a stub; `config.js` holds the plan table and the tax setting (rate is `null` until the operator sets it).
- Food data: USDA FoodData Central SR Legacy (public domain, CC0) in `data/fooddb.js`; packaged products via Open Food Facts API (ODbL, user-contributed). Dishes are recipe-based estimates computed from USDA ingredient values (recipe weights are ours, labelled "Estimate").
- Not medical advice. Cannot read watch/phone sensors, HealthKit or Health Connect.

## Going live with payments (not done)
1. Pick a payment provider; set `Payments.PROVIDER`, implement `startCheckout()` to create a hosted checkout.
2. Webhook (server side, secret key) writes `plan='plus'`, `plan_until` into `public.entitlements`.
3. Set `CFG.TAX` after confirming the correct tax and registration. Have the privacy notice reviewed.
4. Optional: SMTP sender for password-reset emails.

## Food guidance (eat less / eat instead)
Per-food flags use the NHS per-100 g "high" cut-offs (fat 17.5 g, saturated fat 5 g, sugars 22.5 g, salt 1.5 g / 600 mg sodium): https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/how-to-read-food-labels/ . Swaps come from the bundled dish list, same meal type, your country and diet. General information, not medical advice. Dish salt is not flagged (recipes omit added salt). Drinks are not flagged.

## Eating out (OpenStreetMap)
Opt-in nearby food places from OpenStreetMap via Overpass (position rounded to ~100 m, nothing stored), matched by cuisine/diet/name tags, with Google/Apple Maps links. No menus, no reviews. Public Overpass servers are free but can be slow or down.

## Visuals
All icons are original inline SVG line drawings made for FitNest (visuals.js): 16 workout pictograms, 21 food-type pictograms, a shop-front sign for map places. No photos, no external images, no AI-generated art, no licence attribution needed. Rendered in colour tiles, light and dark mode.
