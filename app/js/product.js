(function () {
  'use strict';

  const state = {
    token: localStorage.getItem('one_world_token') || '',
    user: null
  };

  async function api(path, options = {}) {
    const headers = {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      ...(options.headers || {})
    };

    const response = await fetch(path, {
      ...options,
      headers,
      cache: 'no-store'
    });

    let data = {};
    try {
      data = await response.json();
    } catch (_) {}

    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }

    return data;
  }

  function esc(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function getSearchInput() {
    return document.querySelector('#globalSearch');
  }

  function getSearchResults() {
    return document.querySelector('#searchResults');
  }

  function showSearchResults() {
    const node = getSearchResults();
    if (node) node.hidden = false;
  }

  function renderSearchResults(payload) {
    const node = getSearchResults();
    if (!node) return;

    showSearchResults();

    const services = Array.isArray(payload.services)
      ? payload.services
      : [];

    if (!services.length) {
      node.innerHTML = `
        <div class="ow-search-empty">
          <strong>No services found</strong>
          <span>Try another word such as hotels, jobs, education, health or travel.</span>
        </div>
      `;
      return;
    }

    node.innerHTML = `
      <div class="ow-search-header">
        <strong>${services.length} result${services.length === 1 ? '' : 's'}</strong>
        <span>One World Services</span>
      </div>

      <div class="ow-search-grid">
        ${services.map(service => `
          <article class="ow-service-result">
            <div class="ow-service-icon">${esc(service.icon || '◉')}</div>

            <div class="ow-service-body">
              <div class="ow-service-category">
                ${esc(service.category || service.domain || 'One World')}
                ${service.source ? ` · ${esc(service.source)}` : ''}
              </div>

              <h3>${esc(service.name)}</h3>

              <p>${esc(service.description || '')}</p>

              <div class="ow-service-actions">
                <button class="ow-btn ow-primary" data-action="details" data-id="${esc(service.id)}">
                  View service
                </button>

                <button class="ow-btn" data-action="save" data-id="${esc(service.id)}">
                  Save
                </button>

                <button class="ow-btn" data-action="request" data-id="${esc(service.id)}">
                  Request
                </button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    `;

    node.querySelectorAll('[data-action]').forEach(button => {
      button.addEventListener('click', async event => {
        const action = event.currentTarget.dataset.action;
        const id = event.currentTarget.dataset.id;

        if (action === 'details') {
          await showService(id);
        }

        if (action === 'save') {
          await saveService(id);
        }

        if (action === 'request') {
          await requestService(id);
        }
      });
    });
  }

  async function searchServices(query) {
    const input = getSearchInput();
    const value = String(query ?? (input ? input.value : '')).trim();

    const node = getSearchResults();
    if (!node) return;

    if (!value) {
      node.hidden = true;
      node.innerHTML = '';
      return;
    }

    node.hidden = false;
    node.innerHTML = `
      <div class="ow-search-loading">Searching One World...</div>
    `;

    try {
      const payload = await api(`/api/search/live?q=${encodeURIComponent(value)}`);
      renderSearchResults({
        services: (payload.results || []).map(item => ({
          id: item.id,
          name: item.name,
          description: item.description,
          category: item.category,
          domain: item.domain,
          icon: item.icon || '◉',
          global: item.global,
          source: item.source
        }))
      });
    } catch (error) {
      node.innerHTML = `
        <div class="ow-search-empty">
          <strong>Search temporarily unavailable</strong>
          <span>${esc(error.message)}</span>
        </div>
      `;
    }
  }

  window.searchServices = searchServices;

  async function showService(id) {
    try {
      const service = await api(`/api/services/${encodeURIComponent(id)}`);

      const previous = document.querySelector('#owServiceModal');
      if (previous) previous.remove();

      const modal = document.createElement('div');
      modal.id = 'owServiceModal';
      modal.className = 'ow-modal-backdrop';

      modal.innerHTML = `
        <div class="ow-modal">
          <button class="ow-modal-close" data-close>×</button>

          <div class="ow-service-icon large">${esc(service.icon || '◉')}</div>

          <div class="ow-service-category">
            ${esc(service.category || service.domain || 'One World')}
          </div>

          <h2>${esc(service.name)}</h2>

          <p class="ow-modal-description">
            ${esc(service.description || '')}
          </p>

          <div class="ow-service-meta">
            <span>Domain: ${esc(service.domain || 'global')}</span>
            <span>${service.global ? 'Global service' : 'Regional service'}</span>
          </div>

          <div class="ow-modal-actions">
            <button class="ow-btn ow-primary" data-request>
              Request this service
            </button>
            <button class="ow-btn" data-save>
              Save service
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      modal.addEventListener('click', async event => {
        if (event.target === modal || event.target.closest('[data-close]')) {
          modal.remove();
          return;
        }

        if (event.target.closest('[data-request]')) {
          modal.remove();
          await requestService(service.id);
        }

        if (event.target.closest('[data-save]')) {
          await saveService(service.id);
        }
      });
    } catch (error) {
      openAccountModal('login', error.message);
    }
  }

  async function requireAuth() {
    if (state.token && state.user) {
      return true;
    }

    if (state.token) {
      try {
        const result = await api('/api/me');
        state.user = result.user;
        return true;
      } catch (_) {
        localStorage.removeItem('one_world_token');
        state.token = '';
      }
    }

    openAccountModal('login');
    return false;
  }

  async function saveService(serviceId) {
    if (!(await requireAuth())) return;

    try {
      await api('/api/me/saved', {
        method: 'POST',
        body: JSON.stringify({ serviceId })
      });

      alert('Service saved to My One World.');
    } catch (error) {
      alert(error.message);
    }
  }

  async function requestService(serviceId) {
    if (!(await requireAuth())) return;

    const details = window.prompt(
      'Tell One World what you need from this service:'
    );

    if (details === null) return;

    try {
      await api('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          serviceId,
          details: {
            message: details
          }
        })
      });

      alert('Your request has been created successfully.');
    } catch (error) {
      alert(error.message);
    }
  }

  function removeAccountModal() {
    const old = document.querySelector('#owAccountModal');
    if (old) old.remove();
  }

  function openAccountModal(mode = 'login', message = '') {
    removeAccountModal();

    const modal = document.createElement('div');
    modal.id = 'owAccountModal';
    modal.className = 'ow-modal-backdrop';

    modal.innerHTML = `
      <div class="ow-modal">
        <button class="ow-modal-close" data-close>×</button>

        <div class="ow-account-logo">🌍</div>

        <h2 id="owAccountTitle">
          ${mode === 'register' ? 'Create your One World account' : 'Welcome to One World'}
        </h2>

        ${
          message
            ? `<div class="ow-inline-message">${esc(message)}</div>`
            : ''
        }

        <form id="owAuthForm">
          ${
            mode === 'register'
              ? `<input id="owName" required placeholder="Full name" autocomplete="name">`
              : ''
          }

          <input id="owEmail" required type="email" placeholder="Email" autocomplete="email">

          <input id="owPassword" required type="password" minlength="6"
            placeholder="Password" autocomplete="${mode === 'register' ? 'new-password' : 'current-password'}">

          ${
            mode === 'register'
              ? `<input id="owCountry" placeholder="Country" autocomplete="country-name">`
              : ''
          }

          <button class="ow-btn ow-primary ow-submit" type="submit">
            ${mode === 'register' ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <button class="ow-link-button" id="owSwitchMode">
          ${
            mode === 'register'
              ? 'Already have an account? Sign in'
              : 'Create a new account'
          }
        </button>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('[data-close]').addEventListener('click', () => {
      modal.remove();
    });

    modal.addEventListener('click', event => {
      if (event.target === modal) modal.remove();
    });

    modal.querySelector('#owSwitchMode').addEventListener('click', () => {
      modal.remove();
      openAccountModal(mode === 'register' ? 'login' : 'register');
    });

    modal.querySelector('#owAuthForm').addEventListener('submit', async event => {
      event.preventDefault();

      const email = modal.querySelector('#owEmail').value.trim();
      const password = modal.querySelector('#owPassword').value;

      try {
        if (mode === 'register') {
          await api('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({
              name: modal.querySelector('#owName').value.trim(),
              email,
              password,
              country: modal.querySelector('#owCountry').value.trim()
            })
          });
        }

        const result = await api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });

        state.token = result.accessToken;
        state.user = result.user;

        localStorage.setItem('one_world_token', state.token);

        modal.remove();
        openAccountPanel();
      } catch (error) {
        openAccountModal(mode, error.message);
      }
    });
  }

  async function openAccountPanel() {
    if (!(await requireAuth())) return;

    removeAccountModal();

    const modal = document.createElement('div');
    modal.id = 'owAccountModal';
    modal.className = 'ow-modal-backdrop';

    modal.innerHTML = `
      <div class="ow-modal">
        <button class="ow-modal-close" data-close>×</button>

        <div class="ow-account-logo">👤</div>

        <div class="ow-service-category">MY ONE WORLD</div>

        <h2>${esc(state.user.name)}</h2>

        <p>${esc(state.user.email)}</p>

        <div class="ow-dashboard-grid">
          <button data-dashboard="saved">Saved Services</button>
          <button data-dashboard="requests">My Requests</button>
          <button data-dashboard="orders">My Orders</button>
          <button data-dashboard="notifications">Notifications</button>
        </div>

        <button class="ow-btn ow-danger" id="owLogout">
          Sign out
        </button>

        <div id="owDashboardResult"></div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('[data-close]').addEventListener('click', () => {
      modal.remove();
    });

    modal.querySelectorAll('[data-dashboard]').forEach(button => {
      button.addEventListener('click', async () => {
        const type = button.dataset.dashboard;
        const result = modal.querySelector('#owDashboardResult');

        try {
          const endpoint = {
            saved: '/api/me/saved',
            requests: '/api/me/requests',
            orders: '/api/me/orders',
            notifications: '/api/me/notifications'
          }[type];

          const payload = await api(endpoint);
          const data = Array.isArray(payload.data) ? payload.data : [];

          result.innerHTML = `
            <div class="ow-dashboard-result">
              <strong>${esc(type)}</strong>
              <span>${data.length} item${data.length === 1 ? '' : 's'}</span>
              ${
                data.length
                  ? `<pre>${esc(JSON.stringify(data, null, 2))}</pre>`
                  : '<p>No items yet.</p>'
              }
            </div>
          `;
        } catch (error) {
          result.innerHTML = `
            <div class="ow-inline-message">${esc(error.message)}</div>
          `;
        }
      });
    });

    modal.querySelector('#owLogout').addEventListener('click', async () => {
      try {
        await api('/api/auth/logout', { method: 'POST' });
      } catch (_) {}

      state.token = '';
      state.user = null;
      localStorage.removeItem('one_world_token');
      modal.remove();
      alert('Signed out.');
    });
  }

  function installUI() {
    // Replace legacy interactive nodes so old platform.js listeners
    // cannot conflict with the Product Layer handlers.
    const originalSearch = getSearchInput();
    const originalButton = document.querySelector('#searchBtn');
    const originalAccount = document.querySelector('#accountBtn');

    const search = originalSearch
      ? originalSearch.cloneNode(true)
      : null;

    const button = originalButton
      ? originalButton.cloneNode(true)
      : null;

    const account = originalAccount
      ? originalAccount.cloneNode(true)
      : null;

    if (originalSearch && search) {
      originalSearch.replaceWith(search);
    }

    if (originalButton && button) {
      originalButton.replaceWith(button);
    }

    if (originalAccount && account) {
      originalAccount.replaceWith(account);
    }

    if (search) {
      search.addEventListener(
        'input',
        event => {
          event.stopImmediatePropagation();
          searchServices(event.target.value);
        },
        true
      );

      search.addEventListener(
        'keydown',
        event => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.stopImmediatePropagation();
            searchServices(search.value);
          }
        },
        true
      );
    }

    if (button) {
      button.addEventListener(
        'click',
        event => {
          event.preventDefault();
          event.stopImmediatePropagation();
          searchServices(search ? search.value : '');
        },
        true
      );
    }

    if (account) {
      account.addEventListener(
        'click',
        event => {
          event.preventDefault();
          event.stopImmediatePropagation();

          if (state.token) {
            openAccountPanel();
          } else {
            openAccountModal('login');
          }
        },
        true
      );
    }

    window.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        removeAccountModal();
        const service = document.querySelector('#owServiceModal');
        if (service) service.remove();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', installUI, { once: true });
})();
