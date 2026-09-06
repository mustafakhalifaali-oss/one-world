(function () {
  'use strict';

  const state = {
    token: ''
  };

  function uiText(key, fallback) {
    return window.OneWorldI18n?.t?.(key) || fallback || key;
  }

  async function api(path, options = {}) {
    state.token = localStorage.getItem('one_world_token') || '';

    const headers = {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(state.token ? {
        Authorization: `Bearer ${state.token}`
      } : {})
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
      if (response.status === 401) {
        localStorage.removeItem('one_world_token');
        state.token = '';

        if (typeof window.openAccountModal === 'function') {
          window.openAccountModal(
            'login',
            'Your session expired. Please sign in again.'
          );
        }

        throw new Error('Session expired. Please sign in again.');
      }

      throw new Error(
        data.error || `HTTP ${response.status}`
      );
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

  async function getServices() {
    const result = await api('/api/services');
    return Array.isArray(result.services)
      ? result.services
      : [];
  }

  function openBusinessConsole() {
    state.token =
      localStorage.getItem('one_world_token') || '';

    const old = document.querySelector(
      '#owBusinessModal'
    );

    if (old) old.remove();

    if (!state.token) {
      if (
        typeof window.openAccountModal ===
        'function'
      ) {
        window.openAccountModal('login');
      } else {
        alert('Please sign in first.');
      }

      return;
    }

    const modal = document.createElement('div');

    modal.id = 'owBusinessModal';
    modal.className = 'ow-modal-backdrop';

    modal.innerHTML = `
      <div class="ow-modal ow-business-modal">
        <button
          class="ow-modal-close"
          data-close
          aria-label="Close"
        >×</button>

        <div class="ow-account-logo">🏢</div>

        <div class="ow-service-category">
          ONE WORLD FOR BUSINESS
        </div>

        <h2>${esc(uiText('businessWorkspace', 'Business Workspace'))}</h2>

        <div
          id="owBusinessContent"
          class="ow-business-content"
        >
          <div class="ow-search-loading">
            Loading business workspace...
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal
      .querySelector('[data-close]')
      .addEventListener('click', () => {
        modal.remove();
      });

    modal.addEventListener('click', event => {
      if (event.target === modal) {
        modal.remove();
      }
    });

    loadBusiness(modal);
  }

  async function loadBusiness(modal) {
    const content = modal.querySelector(
      '#owBusinessContent'
    );

    try {
      const [
        dashboard,
        plans,
        profile,
        subscription,
        listings,
        leads,
        revenue,
        services
      ] = await Promise.all([
        api('/api/business/dashboard'),
        api('/api/business/plans'),
        api('/api/business/profile').catch(() => null),
        api('/api/business/subscription'),
        api('/api/business/listings'),
        api('/api/business/leads'),
        api('/api/business/revenue').catch(() => ({
          gross: 0,
          platformFees: 0,
          providerAmount: 0,
          records: []
        })),
        getServices()
      ]);

      renderBusiness(
        content,
        dashboard,
        plans,
        profile,
        subscription,
        listings,
        leads,
        revenue,
        services
      );
    } catch (error) {
      content.innerHTML = `
        <div class="ow-inline-message">
          <strong>${esc(uiText('businessUnavailable', 'Business Console unavailable'))}</strong>
          <p>${esc(error.message)}</p>
        </div>
      `;
    }
  }

  function renderBusiness(
    container,
    dashboard,
    plans,
    profile,
    subscription,
    listings,
    leads,
    revenue,
    services
  ) {
    const metrics =
      dashboard.metrics || {};

    container.innerHTML = `
      <div class="ow-business-tabs">
        <button class="active" data-tab="overview">
          ${esc(uiText('overview', 'Overview'))}
        </button>
        <button data-tab="profile">
          ${esc(uiText('profile', 'Profile'))}
        </button>
        <button data-tab="services">
          ${esc(uiText('services', 'Services'))}
        </button>
        <button data-tab="billing">
          ${esc(uiText('billing', 'Billing'))}
        </button>
      </div>

      <section
        class="ow-business-tab-panel active"
        data-panel="overview"
      >
        <div class="ow-business-metrics">
          <div>
            <strong>
              ${metrics.listings || 0}
            </strong>
            <span>${esc(uiText('listings', 'Listings'))}</span>
          </div>

          <div>
            <strong>
              ${metrics.leads || 0}
            </strong>
            <span>${esc(uiText('leads', 'Leads'))}</span>
          </div>

          <div>
            <strong>
              ${metrics.revenueRecords || 0}
            </strong>
            <span>${esc(uiText('revenueRecords', 'Revenue records'))}</span>
          </div>

          <div>
            <strong>
              ${
                metrics.activeSubscription
                  ? 'Active'
                  : 'None'
              }
            </strong>
            <span>${esc(uiText('subscription', 'Subscription'))}</span>
          </div>
        </div>

        ${
          profile
            ? `
              <div class="ow-business-card ow-business-hero-card">
                <div class="ow-service-category">
                  ACTIVE BUSINESS
                </div>

                <h3>
                  ${esc(profile.businessName)}
                </h3>

                <p>
                  ${
                    esc(
                      profile.description ||
                      'Your One World business workspace.'
                    )
                  }
                </p>

                <div class="ow-business-meta">
                  <span>
                    ${esc(profile.category || 'Business')}
                  </span>

                  <span>
                    ${
                      esc(profile.city || '')
                    }${
                      profile.city &&
                      profile.country
                        ? ', '
                        : ''
                    }${
                      esc(profile.country || '')
                    }
                  </span>
                </div>
              </div>
            `
            : `
              <div class="ow-business-card">
                <div class="ow-service-category">
                  GET STARTED
                </div>

                <h3>
                  Create your business
                </h3>

                <p>
                  Publish your company,
                  services and offers across
                  One World.
                </p>

                <button
                  class="ow-btn ow-primary"
                  data-goto="profile"
                >
                  Create Business Profile
                </button>
              </div>
            `
        }

        <div class="ow-business-section">
          <h3>Recent listings</h3>

          <div class="ow-listing-list">
            ${
              (listings.data || [])
                .slice(0, 5)
                .map(item => `
                  <div class="ow-business-card">
                    <strong>
                      ${esc(item.title)}
                    </strong>
                    <span>
                      ${esc(item.serviceName)}
                    </span>
                    <span>
                      ${esc(item.status)}
                    </span>
                  </div>
                `)
                .join('')
              || '<p>No listings yet.</p>'
            }
          </div>
        </div>
      </section>

      <section
        class="ow-business-tab-panel"
        data-panel="profile"
      >
        <div class="ow-business-section">
          <h3>${esc(uiText('profile', 'Business Profile'))}</h3>

          ${
            profile
              ? `
                <div class="ow-business-card">
                  <strong>
                    ${esc(profile.businessName)}
                  </strong>

                  <span>
                    ${esc(profile.legalName || '')}
                  </span>

                  <span>
                    ${esc(profile.category || '')}
                  </span>

                  <span>
                    ${esc(profile.city || '')}
                    ${
                      profile.city &&
                      profile.country
                        ? ', '
                        : ''
                    }
                    ${esc(profile.country || '')}
                  </span>

                  ${
                    profile.website
                      ? `
                        <a
                          href="${esc(profile.website)}"
                          target="_blank"
                          rel="noopener"
                        >
                          Website
                        </a>
                      `
                      : ''
                  }
                </div>
              `
              : `
                <form
                  id="owBusinessProfileForm"
                  class="ow-business-form"
                >
                  <input
                    name="businessName"
                    required
                    placeholder="Business name"
                  >

                  <input
                    name="legalName"
                    placeholder="Legal name"
                  >

                  <input
                    name="category"
                    placeholder="Business category"
                  >

                  <input
                    name="country"
                    placeholder="Country"
                  >

                  <input
                    name="city"
                    placeholder="City"
                  >

                  <input
                    name="website"
                    placeholder="Website"
                  >

                  <textarea
                    name="description"
                    placeholder="Business description"
                  ></textarea>

                  <button
                    class="ow-btn ow-primary"
                    type="submit"
                  >
                    Create Business Profile
                  </button>
                </form>
              `
          }
        </div>
      </section>

      <section
        class="ow-business-tab-panel"
        data-panel="services"
      >
        <div class="ow-business-section">
          <h3>${esc(uiText('publishService', 'Publish a Service'))}</h3>

          <form
            id="owListingForm"
            class="ow-business-form"
          >
            <label>
              <span>One World Service</span>

              <select
                name="serviceId"
                required
              >
                <option value="">
                  Select a service
                </option>

                ${
                  services
                    .map(service => `
                      <option
                        value="${esc(service.id)}"
                      >
                        ${esc(service.name)}
                        —
                        ${esc(
                          service.category ||
                          service.domain ||
                          ''
                        )}
                      </option>
                    `)
                    .join('')
                }
              </select>
            </label>

            <input
              name="title"
              placeholder="Listing title"
            >

            <textarea
              name="description"
              placeholder="Describe your offer"
            ></textarea>

            <label
              class="ow-checkbox-row"
            >
              <input
                type="checkbox"
                name="sponsored"
              >

              <span>
                Request sponsored placement
              </span>
            </label>

            <button
              class="ow-btn ow-primary"
              type="submit"
            >
              Publish Listing
            </button>
          </form>
        </div>

        <div class="ow-business-section">
          <h3>Your Listings</h3>

          <div class="ow-listing-list">
            ${
              (listings.data || [])
                .map(item => `
                  <div class="ow-business-card">
                    <strong>
                      ${esc(item.title)}
                    </strong>

                    <span>
                      ${esc(item.serviceName)}
                    </span>

                    <span>
                      Status:
                      ${esc(item.status)}
                    </span>

                    ${
                      item.sponsored
                        ? '<span>Sponsored</span>'
                        : ''
                    }
                  </div>
                `)
                .join('')
              || '<p>No listings yet.</p>'
            }
          </div>
        </div>

        <div class="ow-business-section">
          <h3>${esc(uiText('leads', 'Leads'))}</h3>
          <p>
            ${leads.count || 0}
            leads currently recorded.
          </p>
        </div>
      </section>

      <section
        class="ow-business-tab-panel"
        data-panel="billing"
      >
        <div class="ow-business-section">
          <h3>${esc(uiText('revenue', 'Revenue'))}</h3>

          <div class="ow-business-metrics">
            <div>
              <strong>
                ${Number(revenue.gross || 0).toFixed(2)}
              </strong>
              <span>Gross volume</span>
            </div>

            <div>
              <strong>
                ${Number(revenue.platformFees || 0).toFixed(2)}
              </strong>
              <span>${esc(uiText('platformRevenue', 'Platform revenue'))}</span>
            </div>

            <div>
              <strong>
                ${Number(revenue.providerAmount || 0).toFixed(2)}
              </strong>
              <span>${esc(uiText('providerAmount', 'Provider amount'))}</span>
            </div>
          </div>
        </div>

        <div class="ow-business-section">
          <h3>Plans</h3>

          <div class="ow-plan-grid">
            ${
              (plans.data || [])
                .map(plan => `
                  <article class="ow-plan-card">
                    <div
                      class="ow-service-category"
                    >
                      ${esc(plan.id)}
                    </div>

                    <h4>
                      ${esc(plan.name)}
                    </h4>

                    <div class="ow-plan-price">
                      ${
                        plan.monthlyPrice === null
                          ? 'Custom'
                          : `$${Number(
                              plan.monthlyPrice
                            ).toFixed(0)}/mo`
                      }
                    </div>

                    <ul>
                      ${
                        (plan.features || [])
                          .map(feature => `
                            <li>
                              ${esc(feature)}
                            </li>
                          `)
                          .join('')
                      }
                    </ul>

                    <button
                      class="ow-btn ow-primary"
                      data-plan="${esc(plan.id)}"
                    >
                      ${
                        subscription.count
                          ? 'Current / Upgrade'
                          : 'Choose plan'
                      }
                    </button>
                  </article>
                `)
                .join('')
            }
          </div>
        </div>
      </section>
    `;

    // Tabs
    container
      .querySelectorAll('[data-tab]')
      .forEach(button => {
        button.addEventListener('click', () => {
          const tab = button.dataset.tab;

          container
            .querySelectorAll('[data-tab]')
            .forEach(item => {
              item.classList.toggle(
                'active',
                item === button
              );
            });

          container
            .querySelectorAll(
              '.ow-business-tab-panel'
            )
            .forEach(panel => {
              panel.classList.toggle(
                'active',
                panel.dataset.panel === tab
              );
            });
        });
      });

    container
      .querySelectorAll('[data-goto]')
      .forEach(button => {
        button.addEventListener('click', () => {
          const tab = button.dataset.goto;
          const target =
            container.querySelector(
              `[data-tab="${tab}"]`
            );

          if (target) {
            target.click();
          }
        });
      });

    // Business creation
    const profileForm = container.querySelector(
      '#owBusinessProfileForm'
    );

    if (profileForm) {
      profileForm.addEventListener(
        'submit',
        async event => {
          event.preventDefault();

          const formData =
            new FormData(profileForm);

          const payload =
            Object.fromEntries(formData.entries());

          try {
            await api(
              '/api/business/profile',
              {
                method: 'POST',
                body: JSON.stringify(payload)
              }
            );

            const modal =
              document.querySelector(
                '#owBusinessModal'
              );

            if (modal) {
              await loadBusiness(modal);
            }
          } catch (error) {
            alert(error.message);
          }
        }
      );
    }

    // Listing creation
    const listingForm = container.querySelector(
      '#owListingForm'
    );

    if (listingForm) {
      listingForm.addEventListener(
        'submit',
        async event => {
          event.preventDefault();

          const formData =
            new FormData(listingForm);

          try {
            await api(
              '/api/business/listings',
              {
                method: 'POST',
                body: JSON.stringify({
                  serviceId:
                    formData.get('serviceId'),
                  title:
                    formData.get('title'),
                  description:
                    formData.get('description'),
                  sponsored:
                    formData.get('sponsored') ===
                    'on'
                })
              }
            );

            const modal =
              document.querySelector(
                '#owBusinessModal'
              );

            if (modal) {
              await loadBusiness(modal);
            }
          } catch (error) {
            alert(error.message);
          }
        }
      );
    }

    // Plan selection
    container
      .querySelectorAll('[data-plan]')
      .forEach(button => {
        button.addEventListener(
          'click',
          async () => {
            try {
              await api(
                '/api/business/subscription',
                {
                  method: 'POST',
                  body: JSON.stringify({
                    planId:
                      button.dataset.plan
                  })
                }
              );

              const modal =
                document.querySelector(
                  '#owBusinessModal'
                );

              if (modal) {
                await loadBusiness(modal);
              }
            } catch (error) {
              alert(error.message);
            }
          }
        );
      });
  }

  window.openBusinessConsole =
    openBusinessConsole;

  document.addEventListener(
    'DOMContentLoaded',
    () => {
      const accountButton =
        document.querySelector(
          '#accountBtn'
        );

      if (!accountButton) return;

      if (
        document.querySelector(
          '.ow-business-launcher'
        )
      ) {
        return;
      }

      const businessButton =
        document.createElement('button');

      businessButton.className =
        'ow-business-launcher';

      businessButton.type = 'button';
      businessButton.textContent =
        `🏢 ${uiText('business', 'Business')}`;

      accountButton.insertAdjacentElement(
        'afterend',
        businessButton
      );

      businessButton.addEventListener(
        'click',
        openBusinessConsole
      );
    }
  );
})();
