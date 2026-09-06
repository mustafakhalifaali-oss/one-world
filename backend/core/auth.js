const { read } = require('./repository');

function bearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

async function currentUser(req) {
  const token = bearerToken(req);
  if (!token) return null;

  const sessions = await read('sessions', []);
  const session = sessions.find(x => x.token === token);
  if (!session || !session.userId) return null;

  const expiresAt = Date.parse(session.expiresAt || '');
  if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) return null;

  return (await read('users', [])).find(x => x.id === session.userId) || null;
}

module.exports = { currentUser };
