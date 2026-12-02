'use strict';
/* Optional account + cloud backup via Supabase (REST). Local-first: the app works fully without an account. */
window.Cloud = (() => {
  const C = window.CFG, SK = 'fitnest.session.v1';
  let sess = null; try { sess = JSON.parse(localStorage.getItem(SK)); } catch (e) { }
  const save = () => { try { sess ? localStorage.setItem(SK, JSON.stringify(sess)) : localStorage.removeItem(SK); } catch (e) { } };
  const H = (auth) => Object.assign({ apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' }, auth && sess ? { Authorization: 'Bearer ' + sess.access_token } : {});
  async function req(path, opt, auth) {
    let r = await fetch(C.SUPABASE_URL + path, Object.assign({ headers: H(auth) }, opt));
    if (r.status === 401 && auth && sess && sess.refresh_token) { if (await refresh()) r = await fetch(C.SUPABASE_URL + path, Object.assign({ headers: H(auth) }, opt)); }
    let j = null; try { j = await r.json(); } catch (e) { }
    if (!r.ok) { const m = (j && (j.msg || j.error_description || j.message || j.error)) || ('HTTP ' + r.status); const err = new Error(m); err.status = r.status; throw err; }
    return j;
  }
  async function refresh() {
    try { const r = await fetch(C.SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: H(false), body: JSON.stringify({ refresh_token: sess.refresh_token }) });
      if (!r.ok) { sess = null; save(); return false; } setSess(await r.json()); return true; } catch (e) { return false; }
  }
  function setSess(j) { sess = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: { id: j.user.id, email: j.user.email } }; save(); }
  return {
    user: () => sess && sess.user, signedIn: () => !!sess,
    async signUp(email, password, meta) {
      const j = await req('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password, data: meta || {} }) }, false);
      if (j && j.access_token) { setSess(j); return { ok: true }; }
      return { ok: false, needsConfirm: true };
    },
    async signIn(email, password) { const j = await req('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }, false); setSess(j); return { ok: true }; },
    signOut() { sess = null; save(); },
    async push(data) { const u = sess.user.id; await req('/rest/v1/user_data?on_conflict=user_id', { method: 'POST', headers: Object.assign(H(true), { Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify({ user_id: u, data, updated_at: new Date().toISOString() }) }, true); return new Date().toISOString(); },
    async pull() { const j = await req('/rest/v1/user_data?select=data,updated_at&limit=1', {}, true); return j && j[0] ? j[0] : null; },
    async entitlement() { const j = await req('/rest/v1/entitlements?select=plan,plan_until&limit=1', {}, true); return j && j[0] ? j[0] : null; },
    async deleteCloudData() { await req('/rest/v1/user_data?user_id=eq.' + sess.user.id, { method: 'DELETE', headers: Object.assign(H(true), { Prefer: 'return=minimal' }) }, true); },
    async deleteAccount() { await req('/rest/v1/rpc/delete_my_account', { method: 'POST', body: '{}' }, true); sess = null; save(); }
  };
})();
