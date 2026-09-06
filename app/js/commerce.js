(function () {
  'use strict';

  function esc(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  async function openListingDetails(listingId) {
    const response = await fetch(
      `/api/marketplace/listings/${encodeURIComponent(listingId)}`,
      {
        cache: 'no-store'
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || `HTTP ${response.status}`
      );
    }

    renderListingModal(data);
  }

  function renderListingModal(item) {
    const old = document.querySelector(
      '#owListingDetailModal'
    );

    if (old) old.remove();

    const modal = document.createElement('div');

    modal.id = 'owListingDetailModal';
    modal.className = 'ow-modal-backdrop';

    modal.innerHTML = `
      <div class="ow-modal ow-commerce-modal">
        <button
          class="ow-modal-close"
          data-close
        >×</button>

        <div class="ow-account-logo">🌍</div>

        <div class="ow-service-category">
          ${esc(
            item.serviceName ||
            'ONE WORLD SERVICE'
          )}
        </div>

        <h2>${esc(item.title)}</h2>

        <div class="ow-commerce-business">
          <strong>
            ${esc(item.business.businessName)}
          </strong>

          <span>
            ${esc(
              item.business.category ||
              'Business'
            )}
          </span>

          ${
            item.business.city ||
            item.business.country
              ? `
                <span>
                  📍
                  ${esc(
                    [
                      item.business.city,
                      item.business.country
                    ]
                      .filter(Boolean)
                      .join(', ')
                  )}
                </span>
              `
              : ''
          }
        </div>

        <p class="ow-commerce-description">
          ${esc(
            item.listing.description || ''
          )}
        </p>

        <div class="ow-commerce-actions">
          <button
            class="ow-btn ow-primary"
            data-request
          >
            Request service
          </button>

          <button
            class="ow-btn ow-secondary"
            data-order
          >
            Start booking / order
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector(
      '[data-close]'
    ).addEventListener(
      'click',
      () => modal.remove()
    );

    modal.addEventListener(
      'click',
      event => {
        if (event.target === modal) {
          modal.remove();
        }
      }
    );

    modal.querySelector(
      '[data-request]'
    ).addEventListener(
      'click',
      () => sendLead(item.listing.id)
    );

    modal.querySelector(
      '[data-order]'
    ).addEventListener(
      'click',
      () => createOrder(item.listing.id)
    );
  }

  async function sendLead(listingId) {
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
      }
      return;
    }

    const message = window.prompt(
      'What do you need from this business?'
    );

    if (message === null) return;

    const response = await fetch(
      `/api/marketplace/listings/${encodeURIComponent(
        listingId
      )}/lead`,
      {
        method: 'POST',
        headers: {
          'Content-Type':
            'application/json',
          Authorization:
            `Bearer ${token}`
        },
        body: JSON.stringify({ message }),
        cache: 'no-store'
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || 'Request failed'
      );
    }

    alert(
      'Your request has been sent successfully.'
    );
  }

  async function createOrder(listingId) {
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
      }
      return;
    }

    const details = window.prompt(
      'Describe the booking or order you need:'
    );

    if (details === null) return;

    const response = await fetch(
      `/api/marketplace/listings/${encodeURIComponent(
        listingId
      )}/order`,
      {
        method: 'POST',
        headers: {
          'Content-Type':
            'application/json',
          Authorization:
            `Bearer ${token}`
        },
        body: JSON.stringify({
          details: {
            message: details
          },
          amount: 0,
          currency: 'USD'
        }),
        cache: 'no-store'
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || 'Order creation failed'
      );
    }

    alert(
      `Order ${data.order.id} created successfully.`
    );
  }

  document.addEventListener(
    'click',
    event => {
      const card =
        event.target.closest(
          '[data-marketplace-listing]'
        );

      if (!card) return;

      openListingDetails(
        card.dataset.marketplaceListing
      ).catch(error => {
        alert(error.message);
      });
    }
  );

  window.OneWorldCommerce = {
    openListingDetails
  };
})();
