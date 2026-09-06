One World Phase 1.3 Localization Patch

Built from the current Phase 1.2 archive.

Apply from the repository root:
  tar -xzf /sdcard/Download/one-world-phase1-3-localization-current-patch.tar.gz
  node scripts/phase13-localization-current-test.js

This patch fixes the current localization wiring:
- shared language event compatibility
- OneWorldI18n.translateDomain()
- catalog re-render on language change
- explicit localized markers in index.html
- core Business and Travel UI labels through OneWorldI18n
- focused localization gate

The patch does not change the backend, services catalog, capabilities registry, or provider configuration.
