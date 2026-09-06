require("../../app/data/services");
const services = global.ONE_WORLD_SERVICES || [];

function servicesRoute(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);

  const search = (url.searchParams.get('search') || '').trim().toLowerCase();
  const category = (url.searchParams.get('category') || '').trim().toLowerCase();
  const domain = (url.searchParams.get('domain') || '').trim().toLowerCase();

  const filtered = services.filter(service => {
    const matchesSearch =
      !search ||
      service.name?.toLowerCase().includes(search) ||
      service.description?.toLowerCase().includes(search) ||
      service.domain?.toLowerCase().includes(search) ||
      service.category?.toLowerCase().includes(search);

    const matchesCategory =
      !category ||
      service.category?.toLowerCase() === category;

    const matchesDomain =
      !domain ||
      service.domain?.toLowerCase() === domain;

    return matchesSearch && matchesCategory && matchesDomain;
  });

  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8'
  });

  res.end(JSON.stringify({
    count: filtered.length,
    services: filtered
  }));
}

module.exports = { servicesRoute };
