# OWM Foundation v1

This package adds a non-invasive architecture foundation:
- Standalone module registry and JSON manifest.
- Dependency validation for module descriptors.
- Automated tests using Node.js built-in test runner.
- Architecture, catalog reconciliation, security/financial invariants and roadmap documents.

It does NOT migrate PostgreSQL, change existing routes, enable modules, connect payment providers, or claim that planned capabilities are live. Existing files are never overwritten by the installer.

Run the test:

    cd ~/one-world
    node --test backend/platform/module-registry.test.js

Inspect the manifest:

    node -e "const {loadModuleManifest}=require('./backend/platform/load-module-manifest'); const r=loadModuleManifest(); console.log(JSON.stringify(r.summary(), null, 2))"
