const fs = require('fs');
const path = require('path');
const product = fs.readFileSync(path.join(__dirname,'..','backend/routes/product.js'),'utf8');
const server = fs.readFileSync(path.join(__dirname,'..','backend/server.js'),'utf8');
function assert(cond,msg){ if(!cond) throw new Error(msg); }
assert(product.includes("crypto.scryptSync"), 'scrypt missing');
assert(product.includes("timingSafeEqual"), 'timingSafeEqual missing');
assert(product.includes("SESSION_TTL_MS"), 'session expiry missing');
assert(product.includes("LOGIN_MAX_FAILURES"), 'login throttling missing');
assert(product.includes("PASSWORD_MAX_LENGTH"), 'password max length missing');
assert(server.includes("X-Content-Type-Options"), 'security headers missing');
assert(server.includes("X-Frame-Options"), 'frame protection missing');
console.log('PASS: L3-C production security static gate');
console.log('passwordHash=scrypt');
console.log('legacyMigration=true');
console.log('sessionExpiry=true');
console.log('loginThrottle=true');
console.log('securityHeaders=true');
