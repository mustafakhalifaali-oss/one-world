const fs = require('fs');
const assert = require('assert');
const { forecast } = require('../backend/providers/open-meteo');
const { searchScholarships } = require('../backend/providers/scholarshipapi');

for (const f of [
  'backend/providers/open-meteo.js',
  'backend/providers/scholarshipapi.js',
  'backend/routes/service-actions.js'
]) {
  assert.ok(fs.readFileSync(f, 'utf8').length > 0, `${f} is empty`);
}

const caps = JSON.parse(fs.readFileSync('app/data/launch-capabilities.json', 'utf8'));
assert.equal(Object.keys(caps).length, 110);
assert.equal(caps['global-weather'].provider, 'open_meteo');
assert.equal(caps['global-weather'].capability, 'LIVE_DATA');
assert.equal(caps['education-education-scholarships'].provider, 'scholarshipapi');
assert.equal(caps['education-education-scholarships'].capability, 'LIVE_SEARCH');
assert.equal(caps['work-finance'].provider, 'worldbank');
assert.equal(caps['work-finance'].capability, 'LIVE_DATA');

(async () => {
  const weather = await forecast({ location: '' });
  assert.equal(weather.enabled, false);
  assert.equal(weather.provider, 'open_meteo');

  const scholarships = await searchScholarships({ query: 'engineering' });
  assert.equal(scholarships.enabled, false);
  assert.equal(scholarships.provider, 'scholarshipapi');

  console.log('PASS: L4-F2 provider specialization gate');
  console.log('services=110');
  console.log('weather=open_meteo');
  console.log('scholarships=scholarshipapi');
  console.log('finance=worldbank');
  console.log('optional-provider-fallbacks=true');
})().catch(err => {
  console.error('FAIL:', err.message);
  process.exit(1);
});
