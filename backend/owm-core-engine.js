'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// تحميل .env تلقائياً إذا لم يُحمّل مسبقاً
const envPath = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
    }
  }
}

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const STORE_FILE = path.join(DATA_DIR, 'owm-runtime-store.json');

class OwmError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function hashSecret(val) {
  return crypto.createHash('sha256').update(String(val)).digest('hex');
}

function createToken() {
  return crypto.randomBytes(24).toString('hex');
}

function normalizeUserRow(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    email: row.email || '',
    full_name: row.full_name || '',
    role: row.role || 'user',
    country_code: row.country || row.country_code || 'EG',
    preferred_currency: row.preferred_currency || 'USD',
    preferred_language: row.language || row.preferred_language || 'ar',
    created_at: row.created_at
  };
}

class OwmRepository {
  constructor() {
    this.dbUrl = process.env.DATABASE_URL || '';
    this.pgPool = null;
    this.usePostgres = false;
    this.store = this._loadLocalStore();
  }

  _loadLocalStore() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(STORE_FILE)) {
      try {
        return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      } catch (_) {}
    }
    const initial = {
      users: [],
      sessions: [],
      orders: [],
      subscriptions: [],
      paymentIntents: []
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }

  _saveLocalStore() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(this.store, null, 2), 'utf8');
  }

  async init() {
    if (!this.dbUrl) {
      this.usePostgres = false;
      return { driver: 'local-json-fallback', postgresConnected: false };
    }
    try {
      const { Pool } = require('pg');
      this.pgPool = new Pool({
        connectionString: this.dbUrl,
        ssl: this.dbUrl.includes('localhost') || this.dbUrl.includes('127.0.0.1')
          ? false
          : { rejectUnauthorized: false }
      });
      await this.pgPool.query('SELECT 1');
      this.usePostgres = true;
      return { driver: 'postgresql', postgresConnected: true };
    } catch (err) {
      this.usePostgres = false;
      return { driver: 'local-json-fallback', postgresConnected: false, reason: err.message };
    }
  }

  async registerUser({ email, password, fullName, countryCode = 'EG', currency = 'USD', language = 'ar' }) {
    if (!email || !password || !fullName) {
      throw new OwmError(400, 'INVALID_INPUT', 'Email, password, and full name are required.');
    }
    const normEmail = String(email).trim().toLowerCase();
    const pwHash = hashSecret(password);

    if (this.usePostgres) {
      const existing = await this.pgPool.query('SELECT id FROM users WHERE LOWER(email) = $1', [normEmail]);
      if (existing.rows.length) {
        throw new OwmError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
      }
      const userId = 'usr_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      const res = await this.pgPool.query(
        `INSERT INTO users (id, full_name, email, password_hash, language, country)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, full_name, email, language, country, created_at`,
        [userId, String(fullName).trim(), normEmail, pwHash, language, countryCode]
      );
      return normalizeUserRow({ ...res.rows[0], preferred_currency: currency });
    }

    if (this.store.users.some((u) => u.email === normEmail)) {
      throw new OwmError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }
    const user = {
      id: String(this.store.users.length + 1),
      email: normEmail,
      password_hash: pwHash,
      full_name: String(fullName).trim(),
      role: 'user',
      country: countryCode,
      preferred_currency: currency,
      language,
      created_at: new Date().toISOString()
    };
    this.store.users.push(user);
    this._saveLocalStore();
    return normalizeUserRow(user);
  }

  async loginUser({ email, password }) {
    if (!email || !password) {
      throw new OwmError(400, 'INVALID_CREDENTIALS', 'Email and password are required.');
    }
    const normEmail = String(email).trim().toLowerCase();
    const pwHash = hashSecret(password);
    let user = null;

    if (this.usePostgres) {
      const res = await this.pgPool.query(
        'SELECT id, full_name, email, password_hash, language, country, created_at FROM users WHERE LOWER(email) = $1',
        [normEmail]
      );
      const row = res.rows[0];
      if (row && row.password_hash === pwHash) {
        user = normalizeUserRow(row);
      }
    } else {
      const found = this.store.users.find((u) => u.email === normEmail && u.password_hash === pwHash);
      if (found) user = normalizeUserRow(found);
    }

    if (!user) {
      throw new OwmError(401, 'AUTH_FAILED', 'Invalid email or password.');
    }

    const rawToken = createToken();
    const storedToken = this.usePostgres ? rawToken : hashSecret(rawToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

    if (this.usePostgres) {
      await this.pgPool.query(
        'INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)',
        [storedToken, String(user.id), expiresAt]
      );
    } else {
      this.store.sessions.push({ user_id: String(user.id), token_hash: storedToken, expires_at: expiresAt });
      this._saveLocalStore();
    }

    return { token: rawToken, expiresAt, user };
  }

  async getSessionUser(rawToken) {
    if (!rawToken) return null;
    if (this.usePostgres) {
      const res = await this.pgPool.query(
        `SELECT u.id, u.full_name, u.email, u.language, u.country, u.created_at
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token = $1 AND s.expires_at > NOW()`,
        [rawToken]
      );
      return res.rows[0] ? normalizeUserRow(res.rows[0]) : null;
    }
    const tokenHash = hashSecret(rawToken);
    const sess = this.store.sessions.find((s) => s.token_hash === tokenHash && new Date(s.expires_at) > new Date());
    if (!sess) return null;
    const u = this.store.users.find((x) => String(x.id) === String(sess.user_id));
    return u ? normalizeUserRow(u) : null;
  }

  async preparePaymentIntent({ userId, orderId = null, amountCents, currency = 'USD' }) {
    if (typeof amountCents !== 'number' || Number.isNaN(amountCents) || amountCents < 0) {
      throw new OwmError(400, 'INVALID_AMOUNT', 'Amount must be a non-negative number in cents.');
    }
    const liveChargeAllowed = process.env.OWM_LIVE_CHARGES_ENABLED === 'true';
    const intent = {
      id: this.store.paymentIntents.length + 1,
      user_id: String(userId),
      order_id: orderId,
      amount_cents: amountCents,
      currency: String(currency).toUpperCase(),
      gateway_mode: liveChargeAllowed ? 'commercial_ready' : 'staging_hold',
      charge_enabled: liveChargeAllowed,
      status: liveChargeAllowed ? 'ready_for_gateway' : 'prepared_hold_no_charge',
      created_at: new Date().toISOString()
    };
    this.store.paymentIntents.push(intent);
    this._saveLocalStore();
    return intent;
  }
}

function handleApiError(res, err) {
  if (err instanceof OwmError) {
    res.writeHead(err.status, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ ok: false, error: { code: err.code, message: err.message, details: err.details } }));
  }
  res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
  return res.end(JSON.stringify({ ok: false, error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.' } }));
}

module.exports = { OwmRepository, OwmError, handleApiError };
