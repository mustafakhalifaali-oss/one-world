'use strict';

const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, 'markets.json');
let cached = null;

function loadDirectory() {
  if (cached) return cached;
  const value = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  if (value.schemaVersion !== 1 || !Array.isArray(value.markets) || !Array.isArray(value.countries) || !Array.isArray(value.currencies)) {
    throw new Error('OWM_MARKET_DIRECTORY_INVALID');
  }
  const marketCodes = new Set(value.markets.map(item => item.code));
  const countryCodes = new Set();
  for (const country of value.countries) {
    if (!/^[A-Z]{2}$/.test(country.code) || countryCodes.has(country.code) || !marketCodes.has(country.marketCode)) {
      throw new Error('OWM_MARKET_COUNTRY_INVALID');
    }
    if (!/^[A-Z]{3}$/.test(country.currency) || !country.defaultLocale || country.availabilityState !== 'FOUNDATION_ONLY') {
      throw new Error('OWM_MARKET_COUNTRY_CONFIG_INVALID');
    }
    countryCodes.add(country.code);
  }
  cached = value;
  return cached;
}

function getDirectory() { return loadDirectory(); }
function getMarket(code) {
  const key = String(code || '').trim().toUpperCase();
  return loadDirectory().markets.find(item => item.code === key) || null;
}
function getCountry(code) {
  const key = String(code || '').trim().toUpperCase();
  return loadDirectory().countries.find(item => item.code === key) || null;
}
function getCountries(marketCode) {
  const key = String(marketCode || '').trim().toUpperCase();
  const all = loadDirectory().countries;
  return key ? all.filter(item => item.marketCode === key) : all;
}

module.exports = { getDirectory, getMarket, getCountry, getCountries };
