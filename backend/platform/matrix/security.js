'use strict';

const crypto = require('crypto');
const { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);

const SCRYPT = Object.freeze({ N: 65536, r: 8, p: 2, keyLength: 64, maxmem: 128 * 1024 * 1024 });

function id() { return crypto.randomUUID(); }
function randomToken(bytes = 48) { return crypto.randomBytes(bytes).toString('base64url'); }
function tokenHash(token) { return crypto.createHash('sha256').update(String(token)).digest('hex'); }
function digestIp(ip) {
  if (!ip || !process.env.OWM_IP_HASH_SALT) return null;
  return crypto.createHash('sha256').update(String(process.env.OWM_IP_HASH_SALT)).update(String(ip)).digest('hex');
}
function normalizeEmail(value) { return String(value || '').trim().toLowerCase(); }
function validEmail(value) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function validatePassword(value) {
  return typeof value === 'string' && value.length >= 12 && value.length <= 128;
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = await scrypt(password, salt, SCRYPT.keyLength, {
    N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: SCRYPT.maxmem
  });
  return {
    hash: Buffer.from(derived).toString('base64url'),
    salt: salt.toString('base64url'),
    parameters: { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, keyLength: SCRYPT.keyLength }
  };
}

async function verifyPassword(password, saltText, hashText, parameters = {}) {
  const N = Number(parameters.N || SCRYPT.N);
  const r = Number(parameters.r || SCRYPT.r);
  const p = Number(parameters.p || SCRYPT.p);
  const keyLength = Number(parameters.keyLength || SCRYPT.keyLength);
  if (![N, r, p, keyLength].every(Number.isInteger) || N < 16384 || N > 131072 || r < 1 || r > 16 || p < 1 || p > 4 || keyLength !== 64) return false;
  try {
    const salt = Buffer.from(saltText, 'base64url');
    const expected = Buffer.from(hashText, 'base64url');
    if (salt.length !== 16 || expected.length !== keyLength) return false;
    const derived = Buffer.from(await scrypt(password, salt, keyLength, {
      N, r, p, maxmem: Math.max(SCRYPT.maxmem, 128 * 1024 * 1024)
    }));
    return crypto.timingSafeEqual(derived, expected);
  } catch (_) {
    return false;
  }
}

function slugify(value) {
  const slug = String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return slug || `workspace-${crypto.randomBytes(4).toString('hex')}`;
}

function safeAccount(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    countryCode: row.country_code || null,
    emailVerified: Boolean(row.email_verified_at),
    status: row.status,
    createdAt: row.created_at
  };
}

module.exports = {
  SCRYPT, id, randomToken, tokenHash, digestIp, normalizeEmail,
  validEmail, validatePassword, hashPassword, verifyPassword, slugify, safeAccount
};
