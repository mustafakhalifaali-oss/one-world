#!/usr/bin/env node
require('../backend/core/env');
const { databaseInfo } = require('../backend/core/database');
const { migrate, close } = require('../backend/core/postgres');

(async () => {
  const info = databaseInfo();
  if (info.driver !== 'postgres') {
    console.error(JSON.stringify({ status: 'FAIL', code: 'DATABASE_DRIVER_NOT_POSTGRES', driver: info.driver }, null, 2));
    process.exitCode = 1;
    return;
  }

  try {
    const result = await migrate();
    console.log(JSON.stringify({ status: 'PASS', driver: 'postgres', ...result }, null, 2));
  } catch (error) {
    console.error(JSON.stringify({ status: 'FAIL', code: error.code || 'DATABASE_MIGRATION_FAILED', message: error.message }, null, 2));
    process.exitCode = 1;
  } finally {
    await close().catch(() => {});
  }
})();
