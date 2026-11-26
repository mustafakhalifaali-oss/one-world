(() => {
  'use strict';
  const READY = 'ONE_WORLD_SERVICE_EXPERIENCE_READY';
  const state = window.ONE_WORLD_SERVICE_EXPERIENCE = window.ONE_WORLD_SERVICE_EXPERIENCE || { services: {}, canonicalServices: 285 };
  state.ready = false;
  state.promise = fetch('/api/services/runtime/options?v=18.2', { cache: 'no-store', headers: { Accept: 'application/json' } })
    .then(r => { if (!r.ok) throw new Error('SERVICE_EXPERIENCE_HTTP_' + r.status); return r.json(); })
    .then(data => {
      const services = Array.isArray(data.services) ? data.services : [];
      for (const exp of services) {
        const id = String(exp?.service?.serviceId || exp?.serviceId || '').trim();
        if (id) state.services[id] = exp;
      }
      state.canonicalServices = Number(data.canonicalServices || 285);
      state.serviceCount = Object.keys(state.services).length;
      state.choiceCount = Object.values(state.services).reduce((n, x) => n + Number(x.optionUniverse?.choiceCount || 0), 0);
      state.groupCount = Object.values(state.services).reduce((n, x) => n + Number(x.optionUniverse?.groupCount || 0), 0);
      state.ready = state.canonicalServices === 285 && state.serviceCount === 285;
      window.dispatchEvent(new CustomEvent(READY, { detail: { canonicalServices: state.canonicalServices, serviceCount: state.serviceCount, groupCount: state.groupCount, choiceCount: state.choiceCount } }));
      return state;
    })
    .catch(error => { state.error = String(error.message || error); console.error('[One World] service experience bootstrap failed:', error); throw error; });
  window.ONE_WORLD_SERVICE_EXPERIENCE_READY = false;
})();
