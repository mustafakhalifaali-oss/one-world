'use strict';
const catalog = require('../../app/data/service-catalog-2026.json');
const services = Array.isArray(catalog.services) ? catalog.services : [];
function servicesRoute(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const search = (url.searchParams.get('search') || '').trim().toLocaleLowerCase();
  const category = (url.searchParams.get('category') || '').trim().toLocaleLowerCase();
  const domain = (url.searchParams.get('domain') || '').trim().toLocaleLowerCase();
  const filtered = services.filter(service => {
    const haystack = [service.name, service.description, service.domain, service.category, service.domainName?.ar, service.domainName?.en].filter(Boolean).join(' ').toLocaleLowerCase();
    return (!search || haystack.includes(search)) && (!category || String(service.category || '').toLocaleLowerCase() === category) && (!domain || String(service.domain || '').toLocaleLowerCase() === domain);
  });
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify({ version: catalog.version, schema: catalog.schema, count: filtered.length, total: services.length, services: filtered }));
}
module.exports = { servicesRoute };
