# One World — L4-H Education / Health Expansion

This patch expands specialization without overstating global coverage.

## Education
- Courses & Skills: specialized search discovery
- Technology: specialized search discovery
- Languages & Translation: specialized search discovery

These are search-discovery capabilities, not official institution catalogs.

## Health
- Doctors: Geoapify discovery
- Pharmacies: Geoapify discovery
- Dental: Geoapify discovery

These are directory/discovery capabilities only. They are not diagnosis or treatment.

## Official sources
Official-source registry responses now report coverage explicitly:
- `country_verified` when a country-specific entry exists
- `global_partial` otherwise

This prevents the product from implying complete official-government coverage for every country.
