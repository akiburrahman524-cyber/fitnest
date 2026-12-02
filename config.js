'use strict';
/* FitNest configuration. Nothing here is a secret: the Supabase key below is a public "publishable" key; data access is
   protected by row-level security (each user can only read/write their own rows). */
window.CFG = {
  SUPABASE_URL: 'https://ovqkufkuysqwuwdukphw.supabase.co',
  SUPABASE_KEY: 'sb_publishable_A1cVNdkdryRyBiLnPCQBlQ_0qo09CM4',
  // Plan structure. Prices are the list price BEFORE tax. Billing is not connected yet (see payments.js).
  PLANS: {
    free: { id: 'free', name: 'Free', price: 0 },
    plus: { id: 'plus', name: 'Plus', price: 10.00, currency: 'MYR', symbol: 'RM', period: 'month' }
  },
  // Tax: leave rate null until the operator has confirmed the correct rate and registration for where they sell.
  // Example once confirmed: { label: 'Service tax', rate: 0.08, mode: 'exclusive' }  (mode: 'exclusive' | 'inclusive')
  TAX: { label: 'Tax', rate: null, mode: 'exclusive' },
  // When true, Plus features are open to everyone (e.g. during launch). Keep false for the real paywall.
  PLUS_OPEN: false,
  PRIVACY_VERSION: '2026-12-03',
  OFF_UA: 'FitNest/2.0 (free fitness tracker; https://akiburrahman524-cyber.github.io/fitnest/)'
};
