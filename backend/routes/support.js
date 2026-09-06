const { read, write, id } = require('../core/repository');
const { currentUser } = require('../core/auth');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 256 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const publicDocs = {
  security: {
    title: 'Security Center',
    summary: 'Protect your One World account, sessions, devices and personal data.',
    topics: ['Account security', 'Session and device review', 'Two-factor authentication roadmap', 'Fraud and suspicious activity reporting']
  },
  privacy: {
    title: 'Privacy & Protection',
    summary: 'Control the information stored by One World and review how it is used.',
    topics: ['Data minimization', 'Account privacy', 'Data export and deletion roadmap', 'Security incident reporting']
  },
  accessibility: {
    title: 'Accessibility',
    summary: 'Accessibility support for users with different abilities and assistive technologies.',
    topics: ['Keyboard navigation', 'Screen-reader support', 'Readable contrast', 'Reduced motion']
  },
  terms: {
    title: 'Terms & Conditions',
    summary: 'General terms for using One World services, accounts and business features.',
    topics: ['Acceptable use', 'Service availability', 'Third-party providers', 'Disputes and limitations']
  },
  emergency: {
    title: 'Emergency & Safety',
    summary: 'Use local emergency authorities for immediate danger. One World provides navigation and information, not emergency dispatch.',
    topics: ['Local emergency information', 'Crisis and disaster guidance', 'Travel safety information', 'Fraud/scam reporting']
  }
};

async function supportRoute(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const path = url.pathname;

  if (req.method === 'GET' && path.startsWith('/api/support/docs/')) {
    const key = path.split('/').pop();
    const doc = publicDocs[key];
    if (!doc) return json(res, 404, { error: 'Document not found' });
    return json(res, 200, { ...doc, source: 'One World Matrix' });
  }

  if (req.method === 'GET' && path === '/api/support/emergency') {
    return json(res, 200, {
      status: 'available',
      disclaimer: publicDocs.emergency.summary,
      categories: publicDocs.emergency.topics
    });
  }

  const user = await currentUser(req);

  if (req.method === 'POST' && path === '/api/support/contact') {
    try {
      const payload = await body(req);
      const message = String(payload.message || '').trim();
      const name = String(payload.name || '').trim().slice(0, 120);
      const email = String(payload.email || '').trim().slice(0, 160);
      if (!message) return json(res, 400, { error: 'message is required' });
      const rows = await read('support_tickets', []);
      const ticket = {
        id: id('sup'),
        userId: user?.id || null,
        type: 'contact',
        name,
        email,
        subject: String(payload.subject || 'General enquiry').trim().slice(0, 160),
        message: message.slice(0, 5000),
        status: 'open',
        createdAt: new Date().toISOString()
      };
      rows.push(ticket);
      await write('support_tickets', rows);
      return json(res, 201, { status: 'received', ticketId: ticket.id });
    } catch (error) {
      return json(res, 400, { error: error.message || 'contact request failed' });
    }
  }

  if (['/api/support/complaints', '/api/support/reports', '/api/support/disputes'].includes(path)) {
    if (!user) return json(res, 401, { error: 'Unauthorized' });
    if (req.method === 'GET' && path === '/api/support/complaints') {
      const rows = (await read('support_tickets', [])).filter(x => x.userId === user.id && x.type === 'complaint');
      return json(res, 200, { count: rows.length, data: rows });
    }
    if (req.method !== 'POST') return false;
    try {
      const payload = await body(req);
      const message = String(payload.message || '').trim();
      if (!message) return json(res, 400, { error: 'message is required' });
      const type = path.endsWith('complaints') ? 'complaint' : path.endsWith('reports') ? 'report' : 'dispute';
      const rows = await read('support_tickets', []);
      const ticket = {
        id: id(type.slice(0, 3)),
        userId: user.id,
        type,
        category: String(payload.category || '').trim().slice(0, 100),
        subject: String(payload.subject || '').trim().slice(0, 160),
        message: message.slice(0, 5000),
        status: 'open',
        createdAt: new Date().toISOString()
      };
      rows.push(ticket);
      await write('support_tickets', rows);
      return json(res, 201, { status: 'received', ticketId: ticket.id, type });
    } catch (error) {
      return json(res, 400, { error: error.message || 'submission failed' });
    }
  }

  if (req.method === 'GET' && path === '/api/support/my-requests') {
    if (!user) return json(res, 401, { error: 'Unauthorized' });
    const rows = (await read('support_tickets', [])).filter(x => x.userId === user.id);
    return json(res, 200, { count: rows.length, data: rows });
  }

  return false;
}

module.exports = { supportRoute };
