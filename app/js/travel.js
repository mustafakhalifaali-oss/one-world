(function () {
  'use strict';

  function uiText(key, fallback) {
    return window.OneWorldI18n?.t?.(key) || fallback || key;
  }

  function esc(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  async function searchFlights(form) {
    const output =
      document.querySelector('#owFlightResults');

    if (!output) return;

    const data =
      Object.fromEntries(new FormData(form));

    output.innerHTML = `
      <div class="ow-flight-loading">
        ${uiText('loading', 'Searching live flight offers...')}
      </div>
    `;

    try {
      const response = await fetch(
        '/api/travel/flights/search',
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/json',
            Accept:
              'application/json'
          },
          body: JSON.stringify({
            origin: data.origin,
            destination:
              data.destination,
            departureDate:
              data.departureDate,
            returnDate:
              data.returnDate,
            passengers:
              Number(data.passengers || 1),
            cabinClass:
              data.cabinClass || 'economy'
          }),
          cache: 'no-store'
        }
      );

      const payload =
        await response.json();

      if (!response.ok) {
        throw new Error(
          payload.message ||
          payload.error ||
          `HTTP ${response.status}`
        );
      }

      renderFlights(output, payload);
    } catch (error) {
      output.innerHTML = `
        <div class="ow-flight-error">
          ${esc(error.message)}
        </div>
      `;
    }
  }

  function renderFlights(node, payload) {
    const offers = Array.isArray(payload.offers)
      ? payload.offers
      : [];

    if (!offers.length) {
      node.innerHTML = `
        <div class="ow-flight-empty">
          <strong>${uiText('noFlightOffers', 'No live flight offers found.')}</strong>
          ${
            payload.error
              ? `<p>${esc(payload.error)}</p>`
              : ''
          }
        </div>
      `;
      return;
    }

    const sorted = [...offers];

    const cheapest = [...sorted].sort(
      (a, b) =>
        Number(a.price || Infinity) -
        Number(b.price || Infinity)
    )[0];

    const fastest = [...sorted].sort(
      (a, b) =>
        Number(a.totalDuration || Infinity) -
        Number(b.totalDuration || Infinity)
    )[0];

    const badgeFor = offer => {
      if (!offer) return '';

      if (offer.id === cheapest?.id) {
        return `<span class="ow-flight-badge">${uiText('cheapest', 'Cheapest')}</span>`;
      }

      if (offer.id === fastest?.id) {
        return `<span class="ow-flight-badge">${uiText('fastest', 'Fastest')}</span>`;
      }

      return '';
    };

    node.innerHTML = `
      <div class="ow-flight-summary">
        <div>
          <strong>${offers.length} ${uiText('liveResults', 'live results')}</strong>
          <span>${uiText('source', 'Source')}: ${esc(payload.provider || 'Travel')}</span>
        </div>
      </div>

      <div class="ow-flight-list">
        ${offers.map(offer => `
          <article class="ow-flight-card">
            <div class="ow-flight-card-header">
              <div>
                <div class="ow-flight-airline">
                  ${esc(offer.airline || 'Airline')}
                </div>
                ${badgeFor(offer)}
              </div>

              <div class="ow-flight-price">
                ${esc(offer.price ?? '—')}
                ${esc(offer.currency || 'USD')}
              </div>
            </div>

            <div class="ow-flight-route">
              ${
                (offer.flights || [])
                  .map((segment, index) => `
                    <div class="ow-flight-segment">
                      <div class="ow-flight-time">
                        <strong>
                          ${esc(segment.departureTime || '—')}
                        </strong>
                        <span>
                          ${esc(segment.departureAirport || '')}
                        </span>
                      </div>

                      <div class="ow-flight-line">
                        <span>
                          ${esc(segment.flightNumber || '')}
                        </span>
                        <i></i>
                      </div>

                      <div class="ow-flight-time">
                        <strong>
                          ${esc(segment.arrivalTime || '—')}
                        </strong>
                        <span>
                          ${esc(segment.arrivalAirport || '')}
                        </span>
                      </div>
                    </div>
                  `)
                  .join('')
              }
            </div>

            <div class="ow-flight-meta">
              <span>
                ${esc(
                  offer.stops === null
                    ? 'Stops not specified'
                    : `${offer.stops} stop${
                        Number(offer.stops) === 1 ? '' : 's'
                      }`
                )}
              </span>

              <span>
                ${esc(
                  offer.totalDuration
                    ? `${offer.totalDuration} min`
                    : ''
                )}
              </span>

              <span>Economy</span>
            </div>

            <div class="ow-flight-actions">
              <button
                class="ow-flight-select"
                data-offer="${esc(offer.id)}"
                data-amount="${esc(offer.price || 0)}"
                data-currency="${esc(
                  offer.currency || 'USD'
                )}"
                data-booking-url="${esc(
                  offer.bookingUrl || ''
                )}"
              >
                ${uiText('continue', 'Continue')}
              </button>

              ${
                offer.bookingUrl
                  ? `
                    <button
                      class="ow-flight-view"
                      data-booking-url="${esc(
                        offer.bookingUrl
                      )}"
                    >
                      View booking
                    </button>
                  `
                  : ''
              }
            </div>
          </article>
        `).join('')}
      </div>
    `;

    node
      .querySelectorAll('[data-offer]')
      .forEach(button => {
        button.addEventListener(
          'click',
          () => selectFlight(button)
        );
      });

    node
      .querySelectorAll('[data-booking-url]')
      .forEach(button => {
        if (
          !button.classList.contains(
            'ow-flight-select'
          )
        ) {
          button.addEventListener(
            'click',
            () => {
              const url =
                button.dataset.bookingUrl;

              if (url) {
                window.open(
                  url,
                  '_blank',
                  'noopener,noreferrer'
                );
              }
            }
          );
        }
      });
  }

  async function selectFlight(button) {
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

    try {
      const response = await fetch(
        '/api/travel/flights/select',
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/json',
            Authorization:
              `Bearer ${token}`
          },
          body: JSON.stringify({
            offerId:
              button.dataset.offer,
            amount:
              Number(
                button.dataset.amount || 0
              ),
            currency:
              button.dataset.currency || 'USD'
          }),
          cache: 'no-store'
        }
      );

      const payload =
        await response.json();

      if (!response.ok) {
        throw new Error(
          payload.error ||
          `HTTP ${response.status}`
        );
      }

      alert(
        `Flight order ${payload.order.id} created. Continue to partner booking.`
      );
    } catch (error) {
      alert(error.message);
    }
  }

  document.addEventListener(
    'DOMContentLoaded',
    () => {
      const form =
        document.querySelector(
          '#owFlightSearch'
        );

      if (!form) return;

      form.addEventListener(
        'submit',
        event => {
          event.preventDefault();
          searchFlights(form);
        }
      );
    }
  );
})();
