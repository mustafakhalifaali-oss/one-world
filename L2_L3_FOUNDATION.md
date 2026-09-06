# One World — L2/L3 Foundation

## L2
13 locale catalogs are now loaded by the runtime, replacing the hard-coded ar/en-only capability flag. Core UI coverage is expanded through locale catalogs. Service-level translations for all 110 services are **not yet claimed complete**; they remain a separate semantic translation pass before the final global-language release.

## L3
Raw SHA-256 password storage is replaced with scrypt using per-password salt. Existing legacy SHA-256 records are migrated to scrypt after a successful login. Password digest comparisons use timingSafeEqual.

This package is a foundation checkpoint, not the final multilingual production release.
