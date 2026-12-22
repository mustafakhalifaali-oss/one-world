export const sectors = [
  "Aviation & Air Travel",
  "Hotels & Hospitality",
  "International Real Estate",
  "Education & Universities",
  "Healthcare & Hospitals",
  "Jobs & Careers",
  "Technology & AI",
  "Banking & Finance",
  "Shipping & Logistics",
  "Law & Immigration",
  "Local & Daily Services",
  "Family & Children",
  "Luxury Shopping",
  "Events & Experiences",
  "Automotive & Mobility",
  "Energy & Utilities",
  "Construction & Engineering",
  "Manufacturing & Industry",
  "Agriculture & Food Systems",
  "Media & Entertainment",
  "Telecommunications",
  "Insurance & Risk",
  "Professional Consulting",
  "Marketing & Commerce",
  "Environment & Sustainability",
  "Sports & Wellness",
  "Government & Public Services",
  "Research & Innovation",
  "Security & Cybersecurity",
  "Arts & Creative Industries"
];

export const specializations = [
  "Planning",
  "Discovery",
  "Consultation",
  "Assessment",
  "Comparison",
  "Booking",
  "Reservation",
  "Purchasing",
  "Rental",
  "Leasing",
  "Installation",
  "Maintenance",
  "Repair",
  "Management",
  "Operations",
  "Optimization",
  "Development",
  "Design",
  "Training",
  "Certification",
  "Compliance",
  "Documentation",
  "Translation",
  "Delivery",
  "Tracking",
  "Financing",
  "Investment",
  "Recruitment",
  "Relocation",
  "Support",
  "Emergency Support",
  "Premium Solutions",
  "Enterprise Solutions",
  "Digital Solutions",
  "International Solutions"
];

export const serviceActions = [
  "Find",
  "Compare",
  "Book",
  "Request",
  "Schedule",
  "Purchase",
  "Rent",
  "Lease",
  "Apply for",
  "Register for",
  "Consult about",
  "Get an estimate for",
  "Get support for",
  "Manage",
  "Track",
  "Verify",
  "Review",
  "Optimize",
  "Plan",
  "Design",
  "Build",
  "Install",
  "Maintain",
  "Repair",
  "Deliver",
  "Finance",
  "Insure",
  "Learn",
  "Discover",
  "Connect with"
];

const slug = (value) => value
  .toLowerCase()
  .replace(/&/g, "and")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

const catalog = [];

for (let sectorIndex = 0; sectorIndex < sectors.length; sectorIndex += 1) {
  const sector = sectors[sectorIndex];

  for (let domainIndex = 0; domainIndex < specializations.length; domainIndex += 1) {
    const specialization = specializations[domainIndex];
    const domain = `${sector} — ${specialization}`;
    const domainId = `${slug(sector)}-${slug(specialization)}`;

    for (let serviceIndex = 0; serviceIndex < serviceActions.length; serviceIndex += 1) {
      const action = serviceActions[serviceIndex];

      catalog.push({
        id: `${domainId}-${String(serviceIndex + 1).padStart(2, "0")}`,
        sector,
        sectorId: slug(sector),
        domain,
        domainId,
        specialization,
        action,
        title: `${action} ${domain}`,
        index: catalog.length + 1,
        status: "indexed"
      });
    }
  }
}

export const catalogStats = Object.freeze({
  sectors: sectors.length,
  specializationsPerSector: specializations.length,
  servicesPerDomain: serviceActions.length,
  domains: sectors.length * specializations.length,
  services: catalog.length
});

export function getCatalogPage({
  query = "",
  sector = "all",
  page = 1,
  pageSize = 24
} = {}) {
  const normalizedQuery = query.trim().toLowerCase();
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(100, Math.max(1, Number(pageSize) || 24));

  const filtered = catalog.filter((item) => {
    const matchesSector = sector === "all" || item.sectorId === sector;
    const searchable = [
      item.title,
      item.sector,
      item.domain,
      item.specialization,
      item.action
    ].join(" ").toLowerCase();

    return matchesSector && (!normalizedQuery || searchable.includes(normalizedQuery));
  });

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / safePageSize));
  const currentPage = Math.min(safePage, pages);
  const start = (currentPage - 1) * safePageSize;

  return {
    items: filtered.slice(start, start + safePageSize),
    pagination: {
      page: currentPage,
      pageSize: safePageSize,
      total,
      pages,
      hasNext: currentPage < pages,
      hasPrevious: currentPage > 1
    }
  };
}

export function getFeaturedSectors(limit = 12) {
  return sectors.slice(0, Math.max(1, Math.min(limit, sectors.length)))
    .map((name) => ({
      id: slug(name),
      name,
      serviceCount: specializations.length * serviceActions.length
    }));
}

export function getSectorById(id) {
  return sectors.find((sector) => slug(sector) === id) || null;
}

export function getCatalogService(id) {
  return catalog.find((item) => item.id === id) || null;
}

export default catalog;
