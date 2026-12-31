import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {openScene} from './ready.mjs';

test('uses Playwright options after the function argument', async () => {
  const page = new EventEmitter();
  page.goto = async (url, options) => assert.equal(options.timeout, 180000);
  let waited = false;
  page.waitForFunction = async (fn, arg, options) => {
    assert.equal(arg, undefined);
    assert.equal(options.timeout, 180000);
    waited = true;
  };
  await openScene(page, 'scene.html', []);
  assert.ok(waited);
});

test('surfaces shader failure without waiting for seek', async () => {
  const page = new EventEmitter();
  page.goto = async () => page.emit('pageerror', new Error('shader compile failed'));
  await assert.rejects(openScene(page, 'scene.html', []), /shader compile failed/);
});

test('keeps browser and timeout diagnostics together', async () => {
  const page = new EventEmitter();
  page.goto = async () => {};
  page.waitForFunction = async () => {
    page.emit('console', {type: () => 'error', text: () => 'context lost'});
    throw Error('timeout');
  };
  await assert.rejects(openScene(page, 'scene.html', []), /context lost\ntimeout/);
});
