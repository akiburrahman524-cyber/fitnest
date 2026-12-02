'use strict';
/* Payment hook (STUB). No payment provider is connected, nothing here can charge anyone.
   To go live later: set PROVIDER, implement startCheckout() to create a hosted checkout session with your gateway,
   and have the gateway's webhook (server side, with a secret key) write plan='plus' + plan_until into the
   Supabase table public.entitlements for that user. The app already reads that table. */
window.Payments = {
  PROVIDER: null,
  configured() { return !!this.PROVIDER; },
  async startCheckout(planId) {
    if (!this.configured()) return { ok: false, reason: 'not_configured', message: 'Payments are not switched on yet. Nothing was charged.' };
    return { ok: false, reason: 'not_implemented', message: 'Checkout is not implemented.' };
  },
  /* Price breakdown. rate=null means "tax not configured": show list price + "plus applicable tax". */
  breakdown(price, tax) {
    const r = tax && typeof tax.rate === 'number' ? tax.rate : null;
    if (r === null) return { net: price, tax: null, total: null, configured: false };
    if (tax.mode === 'inclusive') { const net = price / (1 + r); return { net: round2(net), tax: round2(price - net), total: round2(price), configured: true, mode: 'inclusive' }; }
    const t = price * r; return { net: round2(price), tax: round2(t), total: round2(price + t), configured: true, mode: 'exclusive' };
  }
};
function round2(n) { return Math.round(n * 100) / 100; }
