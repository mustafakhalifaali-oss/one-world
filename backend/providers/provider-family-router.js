'use strict';

const { searchWeb } = require('./serpapi-search');
const { searchPlaces } = require('./geoapify');
const { searchBooks } = require('./openlibrary');
const { searchWorks } = require('./crossref');
const { searchHealthTopics } = require('./who-health-topics');
const { searchEmergencyTopics } = require('./who-emergencies');
const { searchEducationData } = require('./unesco-uis');
const { getOfficialSources } = require('./official-sources');
const { latestRates } = require('./frankfurter');
const { forecast } = require('./open-meteo');
const { searchJobs } = require('./serpapi-jobs');
const { searchHotels } = require('./serpapi-hotels');
const { searchFlights } = require('./serpapi-flights');
const { searchScholarships } = require('./scholarshipapi');
const { indicator } = require('./worldbank');

function text(v) { return String(v || '').trim(); }
function limitOf(v, d = 10) { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 50) : d; }

function buildQuery(service, q, location) {
  const base = text(q) || service.replaceAll('-', ' ');
  const loc = text(location);
  return loc && !base.toLowerCase().includes(loc.toLowerCase()) ? `${base} in ${loc}` : base;
}

function familyForService(service) {
  if (/^safety-(government|visas-documents)$/.test(service) || /government-navigation|immigration-navigation|visas-immigration/.test(service)) return 'official';
  if (/^(health-(doctors|nurses-home-care|medicines-pharmacies|dental|vision|medical-services|health|mental-wellbeing)|exp-healthcare-navigation)$/.test(service)) return 'health';
  if (/^safety-(emergency-assistance|crisis-disaster-assistance)$/.test(service) || /emergency-services|sos|local-emergency-numbers|public-safety|disaster-alerts|travel-alerts|road-alerts|missing-persons|lost-and-found|global-emergency-information|disaster-response/.test(service)) return 'emergency';
  if (/education-research/.test(service)) return 'research';
  if (/education-books-resources/.test(service)) return 'books';
  if (/education-knowledge-learning/.test(service)) return 'education-data';
  if (/^(food-|exp-(local-shops|product-discovery|price-comparison|groceries|food-delivery|pharmacy-delivery))/.test(service)) return 'places';
  if (/^(living-|daily-|community-|entertainment-|environment-)/.test(service) && !/^(living-utilities|daily-calendar|daily-to-do)/.test(service)) return 'places-or-web';
  if (/^(technology-|exp-(ai-|privacy|security|login|two-factor|account-recovery|data-export|one-world-messages|support-center|accessibility-center|writing|service-router|search))/.test(service)) return 'web';
  if (/^(work-|exp-(job|career|professional|remote-work|freelancing|internships|professional-networking|financial-literacy))/.test(service)) return 'web';
  if (/^(global-|exp-(one-world-ai|one-world-passport|verified-identity|universal-profile|universal-preferences))/.test(service)) return 'web';
  if (/^(travel-(travel|hospitality|transport-trips|transportation|relocation|destinations-places|parking|local-transport)|travel-hotels)$/.test(service)) return 'places-or-web';
  if (/^travel-flights$/.test(service)) return 'travel-search';
  if (/^travel-(visas-immigration)$/.test(service)) return 'official';
  if (/^(education-education-scholarships|education-courses-skills|education-technology|education-languages-translation)$/.test(service)) return 'web';
  if (/^safety-(safety-emergency|legal-services|security-privacy)$/.test(service)) return 'web';
  if (/^living-utilities$/.test(service)) return 'web';
  if (/^work-(finance|payments|banking-financial-services|budget-personal-finance|gold-metals)$/.test(service)) return 'finance-data';
  if (/^exp-(user-dashboard|personal-profile|saved-services|favorites|history|recent-activity|personalized-recommendations|my-|personal-|business-|merchant-|products|services|offers|coupons|orders|customer-management|reviews|analytics|revenue-analytics|marketing-tools|sponsored-listings|advertising-center|business-messaging|business-staff-accounts|business-subscription-plans|one-world-wallet|balances|currencies|live-exchange|transaction-history|payment-methods|invoices|receipts|refunds|subscriptions-and-billing|promo-codes|credits|gift-cards|merchant-payments|universal-|contact-us|complaints|reports|dispute-center|fraud-reports|safety-center|trust-center|community-guidelines|privacy-center|terms-center|accessibility-center|delete-my-account|login-sessions-and-devices|two-factor-authentication|account-recovery|data-export)$/.test(service)) return 'internal';
  if (/^(daily-|community-|entertainment-|environment-)/.test(service)) return 'places-or-web';
  return 'web';
}

async function routeByFamily({
  service,
  query = '',
  location = '',
  country = '',
  lang = 'en',
  limit = 10,
  offset = 0,
  departureId = '',
  arrivalId = '',
  outboundDate = '',
  returnDate = '',
  flightType = '2',
  travelClass = '1',
  currency = 'USD'
}) {
  const family = familyForService(service);
  const lim = limitOf(limit);
  const q = buildQuery(service, query, location);

  if (!family) return null;

  // Direct provider adapters for services with specialized providers.
  if (service === 'global-weather') {
    const data = await forecast({
      location: location || q,
      languageCode: lang,
      countryCode: text(country).toLowerCase(),
      latitude: '',
      longitude: '',
      days: Math.max(1, Math.min(Number(limit) || 7, 14))
    });
    return { family: 'weather', capability: 'LIVE_DATA', provider: 'open_meteo', ...data };
  }
  if (service === 'global-currency-exchange') {
    const data = await latestRates({
      base: 'USD',
      quotes: 'EUR,GBP,EGP,SAR,AED,JPY,CNY'
    });
    return { family: 'finance-data', capability: 'LIVE_DATA', provider: 'frankfurter', ...data };
  }
  if (service === 'work-jobs') {
    const data = await searchJobs({ query: query || 'jobs', location, languageCode: lang, limit: lim, cursor: '' });
    return { family: 'work', capability: 'LIVE_SEARCH', provider: 'serpapi_google_jobs', ...data };
  }
  if (service === 'travel-hotels') {
    const data = await searchHotels({
      query: query || (location ? `hotels in ${location}` : 'hotels'),
      countryCode: text(country).toLowerCase(),
      languageCode: lang,
      checkIn: '',
      checkOut: '',
      adults: 1,
      currency: 'USD',
      cursor: ''
    });
    return { family: 'travel', capability: 'LIVE_SEARCH', provider: 'serpapi_google_hotels', ...data };
  }

  if (service === 'travel-flights') {
    const data = await searchFlights({
      departureId,
      arrivalId,
      outboundDate,
      returnDate,
      type: flightType,
      travelClass,
      currency,
      languageCode: lang,
      countryCode: text(country).toLowerCase()
    });

    return {
      family: 'travel',
      capability: 'LIVE_FLIGHT_SEARCH',
      provider: 'serpapi_google_flights',
      ...data
    };
  }
  if (service === 'education-education-scholarships') {
    const data = await searchScholarships({ query, university: '', status: 'open', limit: lim });
    return { family: 'education', capability: 'LIVE_SEARCH', provider: 'scholarshipapi', ...data };
  }
  if (service === 'work-finance') {
    const data = await indicator(text(country) || 'all', 'NY.GDP.MKTP.CD', '');
    return { family: 'finance-data', capability: 'LIVE_DATA', provider: 'worldbank', ...data };
  }

  if (family === 'internal') return null;
  if (family === 'travel-search') {
    const data = await searchWeb({ query: q, location, languageCode: lang, limit: lim, offset });
    return { family, capability: 'LIVE_SEARCH', provider: 'serpapi_google_search', coverageNote: 'Discovery/search only; not a booking engine', ...data };
  }
  if (family === 'finance-data') {
    const data = await searchWeb({ query: q, location, languageCode: lang, limit: lim, offset });
    return { family, capability: 'LIVE_SEARCH', provider: 'serpapi_google_search', coverageNote: 'Web discovery only; not regulated financial execution', ...data };
  }
  if (family === 'official') {
    const data = getOfficialSources(text(country), 'government');
    return { family, capability: 'OFFICIAL_SOURCE', provider: 'official_source_registry', ...data };
  }
  if (family === 'health') {
    const categories = service === 'health-doctors' ? 'healthcare.clinic_or_praxis' : service === 'health-medicines-pharmacies' ? 'healthcare.pharmacy' : service === 'health-dental' ? 'healthcare.dentist' : 'healthcare';
    const data = await searchPlaces({ categories, location, countryCode: text(country).toLowerCase(), languageCode: lang, limit: lim, offset });
    return { family, capability: 'LIVE_DISCOVERY', provider: 'geoapify', ...data };
  }
  if (family === 'emergency') {
    const data = await searchEmergencyTopics({ query: q, limit: lim, offset });
    return { family, capability: 'LIVE_CONTENT', provider: 'who_emergencies', ...data };
  }
  if (family === 'research') {
    const data = await searchWorks({ query: text(query) || service.replaceAll('-', ' '), limit: lim, offset });
    return { family, capability: 'LIVE_CONTENT', provider: 'crossref', ...data };
  }
  if (family === 'books') {
    const data = await searchBooks({ query: text(query) || 'books', languageCode: lang, limit: lim, offset });
    return { family, capability: 'LIVE_CONTENT', provider: 'openlibrary', ...data };
  }
  if (family === 'education-data') {
    const data = await searchEducationData({ query: text(query), country: text(country), limit: lim, offset });
    return { family, capability: 'LIVE_DATA', provider: 'unesco_uis', ...data };
  }
  if (family === 'places') {
    const data = await searchPlaces({ categories: 'commercial,service', location, countryCode: text(country).toLowerCase(), languageCode: lang, limit: lim, offset });
    return { family, capability: 'LIVE_DISCOVERY', provider: 'geoapify', ...data };
  }
  if (family === 'places-or-web') {
    if (location || country) {
      const data = await searchPlaces({ categories: 'commercial,service,leisure,amenity', location, countryCode: text(country).toLowerCase(), languageCode: lang, limit: lim, offset });
      return { family, capability: 'LIVE_DISCOVERY', provider: 'geoapify', ...data };
    }
    const data = await searchWeb({ query: q, location, languageCode: lang, limit: lim, offset });
    return { family, capability: 'LIVE_SEARCH', provider: 'serpapi_google_search', ...data };
  }
  const data = await searchWeb({ query: q, location, languageCode: lang, limit: lim, offset });
  return { family, capability: 'LIVE_SEARCH', provider: 'serpapi_google_search', ...data };
}

module.exports = { familyForService, routeByFamily };
