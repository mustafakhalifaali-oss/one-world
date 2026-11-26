(function(){
  const TOKEN_KEY = 'owm_v2_session_token';

  window.OWM_V2 = {
    getToken(){ return localStorage.getItem(TOKEN_KEY) || ''; },
    setToken(t){ if(t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); },

    async req(path, opts = {}){
      const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
      const tok = this.getToken();
      if(tok) headers['Authorization'] = `Bearer ${tok}`;
      const res = await fetch(path, Object.assign({}, opts, { headers }));
      const data = await res.json().catch(() => ({}));
      if(!res.ok || data.ok === false){
        throw new Error(data?.error?.message || `HTTP ${res.status}`);
      }
      return data;
    },

    health(){ return this.req('/api/v2/health'); },
    plans(){ return this.req('/api/v2/subscriptions/plans'); },
    register(payload){ return this.req('/api/v2/auth/register', { method: 'POST', body: JSON.stringify(payload) }); },
    async login(payload){
      const d = await this.req('/api/v2/auth/login', { method: 'POST', body: JSON.stringify(payload) });
      if(d.token) this.setToken(d.token);
      return d;
    },
    me(){ return this.req('/api/v2/me'); },
    preparePayment(payload){ return this.req('/api/v2/payments/prepare', { method: 'POST', body: JSON.stringify(payload) }); }
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const page = document.body?.dataset?.page || '';
    if(!['account', 'money', 'workspace'].includes(page)) return;
    try {
      const h = await window.OWM_V2.health();
      const target = document.querySelector('main') || document.body;
      if(target && !document.getElementById('owmV2LiveStatusBar')){
        const bar = document.createElement('div');
        bar.id = 'owmV2LiveStatusBar';
        bar.style.cssText = 'margin:10px 0;padding:10px 14px;border-radius:14px;background:rgba(15,23,42,0.88);border:1px solid rgba(45,212,191,0.35);color:#e2e8f0;font-size:0.78rem;display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;';
        const pgState = h?.storage?.postgresConnected ? 'PostgreSQL: Connected' : 'Storage: Local Fallback';
        const payState = `Payments: ${h?.payments?.mode || 'staging_hold'}`;
        bar.innerHTML = `<span>● <b>One World Matrix API v2</b></span><span>${pgState}</span><span>${payState}</span>`;
        target.prepend(bar);
      }
    } catch (_) {}
  });
})();
