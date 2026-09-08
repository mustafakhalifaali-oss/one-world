'use strict';

const COUNTRY_ALIASES = Object.freeze({
  'egypt': 'eg',
  'egypt, arab republic of': 'eg',
  'جمهورية مصر العربية': 'eg',
  'مصر': 'eg',
  'eg': 'eg',

  'united kingdom': 'uk',
  'great britain': 'uk',
  'britain': 'uk',
  'uk': 'uk',

  'united states': 'us',
  'united states of america': 'us',
  'usa': 'us',
  'us': 'us',

  'germany': 'de',
  'deutschland': 'de',
  'de': 'de',

  'france': 'fr',
  'français': 'fr',
  'fr': 'fr',

  'italy': 'it',
  'italia': 'it',
  'it': 'it',

  'spain': 'es',
  'españa': 'es',
  'es': 'es',

  'turkey': 'tr',
  'türkiye': 'tr',
  'türkiye cumhuriyeti': 'tr',
  'tr': 'tr',

  'saudi arabia': 'sa',
  'المملكة العربية السعودية': 'sa',
  'sa': 'sa',

  'united arab emirates': 'ae',
  'uae': 'ae',
  'الإمارات العربية المتحدة': 'ae',
  'ae': 'ae'
});

function normalizeCountryCode(value) {
  if (value === null || value === undefined) return '';

  const raw = String(value).trim();
  if (!raw) return '';

  const normalized = raw
    .toLowerCase()
    .replace(/\s+/g, ' ');

  if (/^[a-z]{2}$/.test(normalized)) {
    return normalized;
  }

  return COUNTRY_ALIASES[normalized] || '';
}

module.exports = {
  normalizeCountryCode
};
