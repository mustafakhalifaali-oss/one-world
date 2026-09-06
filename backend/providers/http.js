'use strict';

const https = require('https');

const circuit = new Map();
const FAILURE_THRESHOLD = 3;
const OPEN_MS = 15000;
const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

function hostKey(url) {
  return new URL(url).hostname;
}

function circuitState(host) {
  const now = Date.now();
  const state = circuit.get(host);
  if (!state) return { open: false, failures: 0 };
  if (state.openUntil && now < state.openUntil) return { open: true, failures: state.failures };
  if (state.openUntil && now >= state.openUntil) {
    circuit.set(host, { failures: 0, openUntil: 0 });
    return { open: false, failures: 0 };
  }
  return { open: false, failures: state.failures };
}

function recordFailure(host) {
  const prev = circuit.get(host) || { failures: 0, openUntil: 0 };
  const failures = prev.failures + 1;
  circuit.set(host, {
    failures,
    openUntil: failures >= FAILURE_THRESHOLD ? Date.now() + OPEN_MS : 0
  });
}

function recordSuccess(host) {
  circuit.set(host, { failures: 0, openUntil: 0 });
}

function requestOnce(url, options = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const timeout = Math.max(1000, Math.min(15000, Number(options.timeout || 7000)));
    const req = https.request(target, {
      method: options.method || 'GET',
      headers: { Accept: 'application/json', ...(options.headers || {}) },
      timeout
    }, res => {
      let raw = '';
      res.on('data', chunk => { raw += chunk; });
      res.on('end', () => {
        let data = {};
        try { data = raw ? JSON.parse(raw) : {}; }
        catch {
          const error = new Error(`Invalid JSON from ${target.hostname}`);
          error.retryable = true;
          return reject(error);
        }
        if (res.statusCode < 200 || res.statusCode >= 300) {
          const message = data?.error?.message || data?.error || data?.message || data?.error_code || (raw ? raw.slice(0, 500) : null) || `Upstream HTTP ${res.statusCode}`;
          const error = new Error(String(message));
          error.statusCode = res.statusCode;
          error.providerBody = data;
          error.retryable = RETRYABLE_STATUS.has(res.statusCode);
          return reject(error);
        }
        resolve(data);
      });
    });
    req.on('timeout', () => {
      const err = new Error(`Timeout contacting ${target.hostname}`);
      err.retryable = true;
      req.destroy(err);
    });
    req.on('error', error => { error.retryable = error.retryable !== false; reject(error); });
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function requestJSON(url, options = {}) {
  const host = hostKey(url);
  const state = circuitState(host);
  if (state.open) {
    const error = new Error(`Provider temporarily unavailable: ${host}`);
    error.code = 'PROVIDER_CIRCUIT_OPEN';
    error.retryable = false;
    throw error;
  }

  const retries = options.retry === false ? 0 : Math.max(0, Math.min(2, Number(options.retries ?? 2)));
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const data = await requestOnce(url, options);
      recordSuccess(host);
      return data;
    } catch (error) {
      lastError = error;
      recordFailure(host);
      const canRetry = Boolean(error.retryable) && options.method !== 'POST';
      if (!canRetry || attempt >= retries) break;
      const delay = 250 * (2 ** attempt) + Math.round(Math.random() * 150);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

module.exports = { requestJSON };
