#!/usr/bin/env node
'use strict';

const http = require('http');

const PORT = Number(process.env.OW_DISCOVERY_PORT || 3000);
const BASE = `http://127.0.0.1:${PORT}`;

function get(pathname) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1',
      port: PORT,
      path: pathname,
      method: 'GET'
    }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        let data = null;
        try { data = JSON.parse(body); } catch {}
        resolve({ status: res.statusCode, data });
      });
    });

    req.on('error', reject);
    req.end();
  });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const cities = [
    ['Cairo', 'eg'],
    ['Madrid', 'es'],
    ['New York', 'us']
  ];

  const hasKey = Boolean(process.env.GEOAPIFY_API_KEY);

  for (const [city, country] of cities) {
    const path =
      `/api/discovery?service=travel-hotels` +
      `&location=${encodeURIComponent(city)}` +
      `&country=${country}&lang=en&limit=3&offset=0`;

    const result = await get(path);

    if (!hasKey) {
      assert(result.status === 200, `${city}: expected HTTP 200 while provider is disabled; got ${result.status}`);
      assert(result.data?.provider === 'geoapify', `${city}: provider must be geoapify`);
      assert(result.data?.enabled === false, `${city}: expected enabled=false without GEOAPIFY_API_KEY`);
      console.log(`${city} | status=200 | provider=geoapify | enabled=false`);
      continue;
    }

    assert(
      result.status === 200,
      `${city}: discovery runtime failed with HTTP ${result.status}; ` +
      `${result.data?.message || result.data?.error || 'no provider error returned'}`
    );
    assert(result.data?.provider === 'geoapify', `${city}: provider mismatch`);
    assert(result.data?.enabled === true, `${city}: provider is not enabled`);
    assert(Number.isInteger(result.data?.count), `${city}: missing numeric count`);
    assert(Array.isArray(result.data?.results), `${city}: missing results array`);
    assert(Number.isInteger(result.data?.nextOffset) || result.data?.nextOffset === null,
      `${city}: invalid nextOffset`);

    console.log(
      `${city} | status=200 | provider=geoapify | enabled=true | ` +
      `count=${result.data.count} | hasMore=${Boolean(result.data.hasMore)} | ` +
      `nextOffset=${result.data.nextOffset}`
    );
  }

  console.log(`PASS: global discovery runtime (${hasKey ? 'live' : 'disabled-provider contract'})`);
}

main().catch(error => {
  console.error(`FAIL: ${error.message}`);
  process.exit(1);
});
