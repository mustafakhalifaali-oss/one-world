'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', '..', 'database', 'data');

function validateName(name) {
  if (
    typeof name !== 'string' ||
    !/^[a-zA-Z0-9_-]+$/.test(name)
  ) {
    const error = new Error('INVALID_COLLECTION_NAME');
    error.code = 'INVALID_COLLECTION_NAME';
    throw error;
  }
  return name;
}

function file(name) {
  return path.join(DATA_DIR, `${validateName(name)}.json`);
}

function ensure(name) {
  const target = file(name);

  if (!fs.existsSync(target)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const fd = fs.openSync(target, 'wx', 0o600);
    try {
      fs.writeFileSync(fd, '[]\n', 'utf8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
  }

  return target;
}

function read(name, fallback = []) {
  const target = ensure(name);

  let content;
  try {
    content = fs.readFileSync(target, 'utf8');
  } catch (error) {
    error.code = error.code || 'JSON_STORE_READ_FAILED';
    throw error;
  }

  try {
    return JSON.parse(content);
  } catch (cause) {
    const error = new Error(
      `JSON_STORE_PARSE_FAILED: ${path.basename(target)}`
    );
    error.code = 'JSON_STORE_PARSE_FAILED';
    error.cause = cause;
    throw error;
  }
}

function write(name, value) {
  const target = ensure(name);
  const serialized = JSON.stringify(value, null, 2);

  if (typeof serialized !== 'string') {
    const error = new Error('JSON_STORE_SERIALIZATION_FAILED');
    error.code = 'JSON_STORE_SERIALIZATION_FAILED';
    throw error;
  }

  const temp = `${target}.${process.pid}.${crypto.randomBytes(8).toString('hex')}.tmp`;
  let fd;

  try {
    fd = fs.openSync(temp, 'wx', 0o600);
    fs.writeFileSync(fd, `${serialized}\n`, 'utf8');
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = undefined;

    fs.renameSync(temp, target);

    return value;
  } catch (error) {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch {}
    }
    try {
      if (fs.existsSync(temp)) fs.unlinkSync(temp);
    } catch {}
    error.code = error.code || 'JSON_STORE_WRITE_FAILED';
    throw error;
  }
}

function id(prefix) {
  const safePrefix = String(prefix || 'id');
  return `${safePrefix}_${Date.now()}_${crypto.randomBytes(9).toString('hex')}`;
}

module.exports = { read, write, id };
