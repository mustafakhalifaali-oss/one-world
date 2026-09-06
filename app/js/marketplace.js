(function () {
  'use strict';

  let controller = null;

  function escapeHTML(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  async function searchMarketplace(query) {
    const node = document.querySelector(
      '#marketplaceResults'
    );

    if (!node) return;

    const q = String(query || '').trim();

    if (q.length < 2) {
      node.innerHTML = '';
      return;
    }

    if (controller) {
      controller.abort();
    }

    controller = new AbortController();

    node.innerHTML = `
      <div class="ow-marketplace-loading">
        Searching One World businesses...
      </div>
    `;

    try {
      const response = await fetch(
        `/api/marketplace/search?q=${encodeURIComponent(q)}`,
        {
          cache: 'no-store',
          signal: controller.signal
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || `HTTP ${response.status}`
        );
      }

      renderMarketplace(node, data);
    } catch (error) {
      if (error.name === 'AbortError') {
        return;
      }

      node.innerHTML = `
        <div class="ow-marketplace-error">
          Marketplace search unavailable.
        </div>
      `;
    }
  }

  function renderMarketplace(node, data) {
    const results = Array.isArray(data.results)
      ? data.results
      : [];

    if (!results.length) {
      node.innerHTML = `
        <section class="ow-marketplace-section">
          <div class="ow-marketplace-heading">
            <span>ONE WORLD MARKETPLACE</span>
            <strong>0 business listings</strong>
          </div>

          <div class="ow-marketplace-empty">
            No matching One World business listings yet.
          </div>
        </section>
      `;

      return;
    }

    node.innerHTML = `
      <section class="ow-marketplace-section">
        <div class="ow-marketplace-heading">
          <span>ONE WORLD MARKETPLACE</span>
          <strong>
            ${results.length}
            ${
              results.length === 1
                ? 'business'
                : 'businesses'
            }
          </strong>
        </div>

        <div class="ow-marketplace-grid">
          ${results.map(renderCard).join('')}
        </div>
      </section>
    `;

    node
      .querySelectorAll('[data-marketplace-lead]')
      .forEach(button => {
        button.addEventListener(
          'click',
          () => createLead(
            button.dataset.marketplaceLead,
            button.dataset.business
          )
        );
      });
  }

  function renderCard(item) {
    return `
      <article class="ow-marketplace-card">
        ${
          item.sponsored
            ? `
              <div class="ow-marketplace-sponsored">
                Sponsored
              </div>
            `
            : ''
        }

        <div class="ow-marketplace-card-top">
          <div class="ow-marketplace-icon">
            🏢
          </div>

          <div>
            <div class="ow-marketplace-business">
              ${escapeHTML(
                item.businessName
              )}
            </div>

            <div class="ow-marketplace-category">
              ${escapeHTML(
                item.category ||
                item.serviceName ||
                'Business'
              )}
            </div>
          </div>
        </div>

        <h3>
          ${escapeHTML(item.title)}
        </h3>

        <p>
          ${escapeHTML(
            item.description || ''
          )}
        </p>

        <div class="ow-marketplace-meta">
          ${
            item.city || item.country
              ? `
                <span>
                  📍
                  ${escapeHTML(
                    [
                      item.city,
                      item.country
                    ]
                      .filter(Boolean)
                      .join(', ')
                  )}
                </span>
              `
              : ''
          }

          <span>
            ${escapeHTML(
              item.serviceName || 'One World Service'
            )}
          </span>
        </div>

        <button
          class="ow-marketplace-request"
          data-marketplace-lead="${escapeHTML(
            item.listingId
          )}"
          data-business="${escapeHTML(
            item.businessName
          )}"
        >
          Request service
        </button>
      </article>
    `;
  }

  async function createLead(
    listingId,
    businessName
  ) {
    const token =
      localStorage.getItem(
        'one_world_token'
      ) || '';

    if (!token) {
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

    const message = window.prompt(
      `What do you need from ${businessName}?`
    );

    if (message === null) return;

    try {
      const response = await fetch(
        `/api/marketplace/listings/${encodeURIComponent(
          listingId
        )}/lead`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type':
              'application/json',
            Authorization:
              `Bearer ${token}`
          },
          body: JSON.stringify({
            message
          }),
          cache: 'no-store'
        }
      );

      const data =
        await response.json();

      if (response.status === 401) {
        localStorage.removeItem(
          'one_world_token'
        );

        if (
          typeof window.openAccountModal ===
          'function'
        ) {
          window.openAccountModal(
            'login',
            'Your session expired. Please sign in again.'
          );
        }

        return;
      }

      if (!response.ok) {
        throw new Error(
          data.error ||
          `HTTP ${response.status}`
        );
      }

      alert(
        'Your request has been sent to the business.'
      );
    } catch (error) {
      alert(error.message);
    }
  }

  document.addEventListener(
    'DOMContentLoaded',
    () => {
      const search =
        document.querySelector(
          '#globalSearch'
        );

      const button =
        document.querySelector(
          '#searchBtn'
        );

      if (search) {
        search.addEventListener(
          'input',
          event => {
            searchMarketplace(
              event.target.value
            );
          }
        );
      }

      if (button && search) {
        button.addEventListener(
          'click',
          () => {
            searchMarketplace(
              search.value
            );
          }
        );
      }
    }
  );

  window.OneWorldMarketplace = {
    search: searchMarketplace
  };
})();
