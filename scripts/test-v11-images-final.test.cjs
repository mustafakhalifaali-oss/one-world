'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {findFunctionRange, patchSource, patchIndex} = require('./fix-v11-images-final.cjs');

const projectRoot = path.resolve(__dirname, '..');
const v11 = path.join(projectRoot, 'app', 'js', 'platform-v11.js');
const index = path.join(projectRoot, 'app', 'index.html');

test('brace-aware function locator survives nested blocks, strings and templates', () => {
  const source = `function hydrateImages(){const s="}";const t=\`x { y }\`;if(true){try{throw new Error("}")}catch{return {ok:true};}}}function after(){}`;
  const range = findFunctionRange(source, 'hydrateImages');
  assert.equal(source.slice(range.start, range.end).startsWith('function hydrateImages'), true);
  assert.equal(source.slice(range.end).startsWith('function after'), true);
});

test('patchSource replaces hydrateImages without relying on renderDomainRows text', () => {
  const fixture = `function hydrateImages(root=document){return root;}\nfunction renderDomainRows(filter){return filter;}\n`;
  const patched = patchSource(fixture);
  assert.match(patched, /async function hydrateImages\(root=document\)/);
  assert.match(patched, /\/api\/images\?q=/);
  assert.match(patched, /IntersectionObserver/);
  assert.match(patched, /MutationObserver/);
  assert.match(patched, /ONE_WORLD_V11_IMAGE_BOOTSTRAP_V21/);
  assert.match(patched, /function renderDomainRows\(filter\)/);
  assert.doesNotThrow(() => new vm.Script(patched));
});

test('patchSource is idempotent with respect to bootstrap marker', () => {
  const fixture = `function hydrateImages(root=document){return root;}\n`;
  const once = patchSource(fixture);
  const twice = patchSource(once);
  const count = twice.split('ONE_WORLD_V11_IMAGE_BOOTSTRAP_V21').length - 1;
  assert.equal(count, 1);
  assert.doesNotThrow(() => new vm.Script(twice));
});

test('patchIndex updates only the V11 cache version', () => {
  const input = `<script src="js/platform-v11.js?v=11"></script><script src="x.js?v=4"></script>`;
  const output = patchIndex(input);
  assert.match(output, /platform-v11\.js\?v=21/);
  assert.match(output, /x\.js\?v=4/);
});

test('actual project V11 file is valid and contains the repaired image path when the patch has been run', () => {
  if(!fs.existsSync(v11)) return;
  const source = fs.readFileSync(v11, 'utf8');
  assert.doesNotThrow(() => new vm.Script(source, {filename:v11}));
  if(source.includes('ONE_WORLD_V11_IMAGE_BOOTSTRAP_V21')){
    assert.match(source, /\/api\/images\?q=/);
    assert.match(source, /IntersectionObserver/);
    assert.match(source, /MutationObserver/);
  }
});

test('actual index keeps a V11 script reference', () => {
  if(!fs.existsSync(index)) return;
  const source = fs.readFileSync(index, 'utf8');
  assert.match(source, /js\/platform-v11\.js\?v=\d+/);
});
