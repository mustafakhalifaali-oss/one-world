'use strict';

const { ONE_WORLD_SERVICES = [] } = require('../../app/data/services.js');
const { searchPlaces } = require('../providers/geoapify');

const STOPWORDS = new Set([
  'a','an','the','for','in','on','at','to','of','and','or','with','near','me','my',
  'i','want','need','find','show','please','looking','for','is','are','from','in',
  'على','في','من','الى','إلى','و','أريد','اريد','أحتاج','احتاج','ابحث','عن','لي','قريب','قرب','أنا','انا'
]);

const INTENTS = [
  { id: 'health-doctors', words: ['doctor','doctors','physician','clinic','hospital','طبيب','أطباء','دكتور','عيادة','مستشفى'], keywords: ['health-doctors'] },
  { id: 'health-dental', words: ['dentist','dental','teeth','tooth','أسنان','أسنان','طبيب أسنان'], keywords: ['health-dental'] },
  { id: 'health-medicines-pharmacies', words: ['pharmacy','pharmacies','medicine','medicines','drugstore','صيدلية','صيدليات','دواء','أدوية'], keywords: ['health-medicines-pharmacies'] },
  { id: 'travel-hotels', words: ['hotel','hotels','accommodation','فندق','فنادق','إقامة'], keywords: ['travel-hotels'] },
  { id: 'work-jobs', words: ['job','jobs','career','work','employment','وظيفة','وظائف','عمل','توظيف'], keywords: ['work-jobs'] },
  { id: 'global-weather', words: ['weather','forecast','climate','temperature','طقس','توقعات','حرارة'], keywords: ['global-weather'] },
  { id: 'global-currency-exchange', words: ['currency','exchange','rate','rates','forex','عملة','عملات','صرف','أسعار الصرف'], keywords: ['global-currency-exchange'] },
  { id: 'education-education-scholarships', words: ['scholarship','scholarships','grant','grants','منحة','منح','منحة دراسية','منح دراسية'], keywords: ['education-education-scholarships'] },
  { id: 'education-books-resources', words: ['book','books','resource','resources','كتاب','كتب','مراجع','موارد'], keywords: ['education-books-resources'] },
  { id: 'education-research', words: ['research','papers','paper','researcher','بحث','أبحاث','ورقة','أوراق علمية'], keywords: ['education-research'] },
  { id: 'safety-government', words: ['government','ministry','official','حكومة','حكومي','وزارة','رسمي'], keywords: ['safety-government'] },
  { id: 'safety-visas-documents', words: ['visa','visas','immigration','passport','document','documents','تأشيرة','تأشيرات','هجرة','جواز','وثيقة','وثائق'], keywords: ['safety-visas-documents'] },
  { id: 'work-finance', words: ['finance','economy','gdp','financial','تمويل','مالية','اقتصاد'], keywords: ['work-finance'] }
];

function norm(value) {
  return String(value || '').toLowerCase().replace(/[؟?,.!؛:()[\]{}"']/g, ' ').replace(/\s+/g, ' ').trim();
}

function tokens(text) {
  return norm(text).split(' ').filter(Boolean).filter(x => !STOPWORDS.has(x));
}

function guessLocation(text) {
  const value = String(text || '').trim();
  const match = value.match(/\b(?:in|near|at)\s+([\p{L}\d .'-]{2,80})$/iu);
  if (match) return match[1].trim();
  const ar = value.match(/(?:في|ب|قرب|بالقرب من)\s+([\p{L}\d .'-]{2,80})$/iu);
  return ar ? ar[1].trim() : '';
}

function scoreService(service, ts) {
  const hay = norm([
    service.id, service.name, service.description, service.domain, service.category, service.imageQuery
  ].filter(Boolean).join(' '));
  let score = 0;
  for (const token of ts) {
    if (hay.includes(token)) score += token.length > 3 ? 2 : 1;
  }
  return score;
}

function intentFor(text) {
  const n = norm(text);
  let best = null;
  let bestScore = 0;
  for (const intent of INTENTS) {
    let score = 0;
    for (const word of intent.words) {
      if (n.includes(norm(word))) score += Math.max(1, norm(word).length / 3);
    }
    if (score > bestScore) {
      best = intent;
      bestScore = score;
    }
  }
  return best ? { ...best, confidence: Math.min(1, bestScore / 8) } : null;
}

async function aiRoute(req, res) {
  if (req.method !== 'GET' || !req.url.startsWith('/api/ai/assist')) return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const q = String(url.searchParams.get('q') || '').trim();
  const lang = url.searchParams.get('lang') || 'en';
  const limit = Math.max(1, Math.min(12, Number(url.searchParams.get('limit') || 6)));
  if (!q) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ error: 'q is required' }));
    return true;
  }

  const intent = intentFor(q);
  const ts = tokens(q);
  const suggestions = ONE_WORLD_SERVICES
    .map(service => ({ service, score: scoreService(service, ts) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(x => ({
      type: 'service',
      serviceId: x.service.id,
      name: x.service.name,
      domain: x.service.domain,
      category: x.service.category,
      description: x.service.description || '',
      execution: x.service.execution || null
    }));

  let nearby = null;
  const location = url.searchParams.get('location') || guessLocation(q);
  if (intent && location && ['health-doctors','health-dental','health-medicines-pharmacies','travel-hotels'].includes(intent.id)) {
    const category = intent.id === 'travel-hotels'
      ? 'accommodation.hotel'
      : intent.id === 'health-doctors'
        ? 'healthcare.clinic_or_praxis'
        : intent.id === 'health-dental'
          ? 'healthcare.dentist'
          : 'healthcare.pharmacy';
    try {
      const data = await searchPlaces({ category, categories: category, location, languageCode: lang, limit: Math.min(6, limit) });
      if (data.enabled) nearby = { provider: 'geoapify', count: data.count || 0, results: data.results || [] };
    } catch (error) {
      nearby = { provider: 'geoapify', unavailable: true, message: error.message };
    }
  }

  const response = {
    status: 'ok',
    mode: 'local-intent-router',
    honestNote: 'One World AI currently uses deterministic intent routing and the platform service catalog. It does not claim an external generative model is active.',
    query: q,
    language: lang,
    intent: intent ? { id: intent.id, confidence: Number(intent.confidence.toFixed(2)) } : null,
    suggestedServices: suggestions,
    location: location || null,
    nearby
  };

  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(response));
  return true;
}

module.exports = { aiRoute, intentFor };
