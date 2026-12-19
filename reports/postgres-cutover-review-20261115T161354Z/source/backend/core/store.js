const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', '..', 'database', 'data');

function file(name) {
  return path.join(DATA_DIR, `${name}.json`);
}

function ensure(name) {
  const target = file(name);

  if (!fs.existsSync(target)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(target, '[]\n');
  }

  return target;
}

function read(name, fallback = []) {
  const target = ensure(name);

  try {
    const value = JSON.parse(fs.readFileSync(target, 'utf8'));
    return value;
  } catch {
    return fallback;
  }
}

function write(name, value) {
  const target = ensure(name);
  const temp = `${target}.tmp`;

  fs.writeFileSync(temp, JSON.stringify(value, null, 2));
  fs.renameSync(temp, target);

  return value;
}

function id(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

module.exports = {
  read,
  write,
  id
};
