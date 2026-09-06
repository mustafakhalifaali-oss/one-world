const { requestJSON } = require('./http');

async function searchFlights(payload) {
  const apiKey = process.env.SERPAPI_KEY || '';

  if (!apiKey) {
    return {
      enabled: false,
      provider: 'serpapi',
      error: 'SERPAPI_KEY is not configured',
      results: []
    };
  }

  const firstSlice = Array.isArray(payload.slices)
    ? payload.slices[0] || {}
    : payload;

  const departureId =
    firstSlice.origin ||
    payload.origin ||
    '';

  const arrivalId =
    firstSlice.destination ||
    payload.destination ||
    '';

  const outboundDate =
    firstSlice.departure_date ||
    payload.departureDate ||
    '';

  const params = new URLSearchParams({
    engine: 'google_flights',
    departure_id: departureId,
    arrival_id: arrivalId,
    outbound_date: outboundDate,
    currency: payload.currency || 'USD',
    hl: payload.language || 'en',
    api_key: apiKey
  });

  const secondSlice =
    Array.isArray(payload.slices) &&
    payload.slices.length > 1
      ? payload.slices[1]
      : null;

  const returnDate =
    secondSlice?.departure_date ||
    payload.returnDate ||
    '';

  if (returnDate) {
    params.set('type', '1');
    params.set('return_date', returnDate);
  } else {
    params.set('type', '2');
  }

  if (payload.cabinClass) {
    const cabinMap = {
      economy: '1',
      premium_economy: '2',
      business: '3',
      first: '4'
    };

    if (cabinMap[payload.cabinClass]) {
      params.set('travel_class', cabinMap[payload.cabinClass]);
    }
  }

  const adultCount = Array.isArray(payload.passengers)
    ? payload.passengers.length
    : Number(payload.passengers || 1);

  params.set(
    'adults',
    String(
      Number.isFinite(adultCount)
        ? Math.max(Math.floor(adultCount), 0)
        : 1
    )
  );

  const url =
    `https://serpapi.com/search.json?${params.toString()}`;

  const data = await requestJSON(url, {
    timeout: 60000
  });

  const bestFlights = Array.isArray(data.best_flights)
    ? data.best_flights
    : [];

  const otherFlights = Array.isArray(data.other_flights)
    ? data.other_flights
    : [];

  const combined = [
    ...bestFlights,
    ...otherFlights
  ];

  const results = combined.map((item, index) => ({
    id: item.flight_id || `serpapi_${index + 1}`,
    price:
      item.price ??
      item.total_price ??
      null,

    currency: payload.currency || 'USD',

    airline:
      item.flights?.[0]?.airline ||
      null,

    totalDuration:
      item.total_duration ??
      null,

    stops:
      item.stops ??
      null,

    flights: Array.isArray(item.flights)
      ? item.flights.map(segment => ({
          airline: segment.airline || null,
          flightNumber:
            segment.flight_number || null,
          departureAirport:
            segment.departure_airport?.id ||
            segment.departure_airport?.name ||
            null,
          arrivalAirport:
            segment.arrival_airport?.id ||
            segment.arrival_airport?.name ||
            null,
          departureTime:
            segment.departure_airport?.time ||
            null,
          arrivalTime:
            segment.arrival_airport?.time ||
            null,
          duration:
            segment.duration || null,
          travelClass:
            segment.travel_class || null
        }))
      : [],

    bookingUrl:
      item.booking_token
        ? `https://www.google.com/travel/flights?f=${encodeURIComponent(
            item.booking_token
          )}`
        : null,

    source: 'serpapi_google_flights'
  }));

  return {
    enabled: true,
    provider: 'serpapi',
    searchMetadata: data.search_metadata || {},
    count: results.length,
    results
  };
}

module.exports = {
  searchFlights
};
