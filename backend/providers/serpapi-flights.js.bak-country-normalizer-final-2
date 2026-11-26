'use strict';

const { normalizeCountryCode } = require('../utils/country-normalizer');

const { requestJSON } = require('./http');

async function searchFlights(options = {}) {
  const apiKey = process.env.SERPAPI_KEY || '';

  if (!apiKey) {
    return {
      enabled: false,
      provider: 'serpapi_google_flights',
      error: 'SERPAPI_KEY is not configured',
      results: []
    };
  }

  const departureId = String(options.departureId || '').trim();
  const arrivalId = String(options.arrivalId || '').trim();
  const outboundDate = String(options.outboundDate || '').trim();
  const returnDate = String(options.returnDate || '').trim();
  const type = String(options.type || '2').trim();
  const travelClass = String(options.travelClass || '1').trim();
  const currency = String(options.currency || 'USD').trim();
  const languageCode = String(options.languageCode || 'en').trim();
  const countryCode = normalizeCountryCode(options.countryCode);

  if (!departureId || !arrivalId) {
    return {
      enabled: true,
      provider: 'serpapi_google_flights',
      error: 'departureId and arrivalId are required',
      results: []
    };
  }

  if (!outboundDate) {
    return {
      enabled: true,
      provider: 'serpapi_google_flights',
      error: 'outboundDate is required',
      results: []
    };
  }

  if (type === '1' && !returnDate) {
    return {
      enabled: true,
      provider: 'serpapi_google_flights',
      error: 'returnDate is required for round trip',
      results: []
    };
  }

  const params = new URLSearchParams({
    engine: 'google_flights',
    departure_id: departureId,
    arrival_id: arrivalId,
    outbound_date: outboundDate,
    type,
    travel_class: travelClass,
    currency,
    hl: languageCode,
    api_key: apiKey
  });

  if (returnDate && type === '1') params.set('return_date', returnDate);
  if (countryCode) params.set('gl', countryCode);

  const data = await requestJSON(
    `https://serpapi.com/search.json?${params.toString()}`,
    { timeout: 60000 }
  );

  const groups = []
    .concat(Array.isArray(data.best_flights) ? data.best_flights : [])
    .concat(Array.isArray(data.other_flights) ? data.other_flights : []);

  const results = groups.map((group, index) => {
    const segments = Array.isArray(group.flights) ? group.flights : [];
    const first = segments[0] || {};
    const last = segments[segments.length - 1] || first;

    return {
      id: `flight-${index + 1}`,
      price: group.price ?? null,
      currency,
      totalDuration: group.total_duration ?? null,
      stops: group.number_of_stops ?? Math.max(0, segments.length - 1),
      airline: first.airline || null,
      airlineLogo: first.airline_logo || null,
      flightNumber: first.flight_number || null,
      travelClass: first.travel_class || null,
      departure: first.departure_airport || null,
      arrival: last.arrival_airport || null,
      segments: segments.map(segment => ({
        departureAirport: segment.departure_airport || null,
        arrivalAirport: segment.arrival_airport || null,
        duration: segment.duration ?? null,
        airplane: segment.airplane || null,
        airline: segment.airline || null,
        airlineLogo: segment.airline_logo || null,
        flightNumber: segment.flight_number || null,
        travelClass: segment.travel_class || null,
        extensions: Array.isArray(segment.extensions) ? segment.extensions : []
      })),
      bookingToken: group.booking_token || null,
      source: 'serpapi_google_flights'
    };
  });

  return {
    enabled: true,
    provider: 'serpapi_google_flights',
    capability: 'LIVE_FLIGHT_SEARCH',
    count: results.length,
    hasMore: false,
    nextOffset: null,
    results
  };
}

module.exports = { searchFlights };
