'use strict';

const { read } = require('./repository');

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function bearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function sessionExpiry(session) {
  const explicitExpiry = Date.parse(session.expiresAt || '');
  if (Number.isFinite(explicitExpiry)) return explicitExpiry;

  const createdAt = Date.parse(session.createdAt || '');
  if (Number.isFinite(createdAt)) return createdAt + SESSION_TTL_MS;

  // A session without a trustworthy expiry or creation timestamp is invalid.
  return 0;
}

async function currentUser(req) {
  const token = bearerToken(req);
  if (!token) return null;

  const sessions = await read('sessions', []);
  const session = sessions.find(x => x && x.token === token);
  if (!session || !session.userId) return null;
  if (sessionExpiry(session) <= Date.now()) return null;

  return (await read('users', [])).find(x => x && x.id === session.userId) || null;
}

module.exports = { bearerToken, sessionExpiry, currentUser };
