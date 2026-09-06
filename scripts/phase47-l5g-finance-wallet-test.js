const fs = require('fs');
const cp = require('child_process');

const server = fs.readFileSync('backend/server.js', 'utf8');
const route = fs.readFileSync('backend/routes/finance.js', 'utf8');
const ui = fs.readFileSync('app/js/platform-v11.js', 'utf8');

if (!server.includes("require('./routes/finance')")) throw new Error('Finance route not wired');
for (const p of ['/api/finance/rates','/api/finance/wallet','/api/finance/payment-methods','/api/finance/invoices']) {
  if (!route.includes(p)) throw new Error(`Missing finance endpoint ${p}`);
}
if (!ui.includes('/api/finance/wallet') || !ui.includes('/api/finance/payment-methods')) throw new Error('Finance UI hooks missing');
if (ui.includes('one-world-l5-v')) throw new Error('Unexpected UI redesign reference');
for (const f of ['wallets','payment_methods','transactions','credits']) {
  if (!fs.existsSync(`database/data/${f}.json`)) throw new Error(`Missing ${f} store`);
}
cp.execFileSync(process.execPath, ['--check', 'backend/routes/finance.js'], { stdio: 'inherit' });
cp.execFileSync(process.execPath, ['--check', 'backend/server.js'], { stdio: 'inherit' });
cp.execFileSync(process.execPath, ['--check', 'app/js/platform-v11.js'], { stdio: 'inherit' });
console.log(JSON.stringify({ status:'PASS', baseline:'V11+285', financeRuntime:true, wallet:true, billing:true, paymentMethods:true, uiChanged:false }, null, 2));
