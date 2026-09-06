const http = require('http');

const port = Number(process.env.PORT || 3000);

function get(path) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path, method: 'GET' }, res => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        let data;
        try { data = JSON.parse(body); } catch (error) {
          reject(new Error(`Invalid JSON from ${path}: ${error.message}`));
          return;
        }
        resolve({ status: res.statusCode, data });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

(async () => {
  const result = await get('/api/database/status');
  const db = result.data && result.data.database;

  if (result.status !== 200) {
    throw new Error(`Expected HTTP 200, got ${result.status}: ${JSON.stringify(result.data)}`);
  }
  if (!db || !db.driver || typeof db.runtimeReady !== 'boolean') {
    throw new Error(`Malformed database status response: ${JSON.stringify(result.data)}`);
  }

  console.log('PASS: database status runtime');
  console.log(`driver=${db.driver}`);
  console.log(`mode=${db.mode}`);
  console.log(`runtimeReady=${db.runtimeReady}`);
})().catch(error => {
  console.error(`FAIL: ${error.message}`);
  process.exit(1);
});
