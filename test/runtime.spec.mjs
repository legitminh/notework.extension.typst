import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

test('the local compiler renders Typst to SVG in a browser', { timeout: 120_000 }, async () => {
  const root = new URL('../dist/', import.meta.url);
  const server = createServer(async (request, response) => {
    const name = request.url === '/' ? 'test.html' : request.url.slice(1);
    if (name === 'test.html') {
      response.setHeader('content-type', 'text/html');
      response.end('<p>Typst runtime test</p>'); return;
    }
    try {
      response.setHeader('content-type', name.endsWith('.js') ? 'text/javascript' : 'application/octet-stream');
      response.end(await readFile(new URL(name, root)));
    } catch { response.statusCode = 404; response.end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert(address && typeof address === 'object');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${address.port}`);
    const result = await page.evaluate(async () => {
      const runtime = await import('/runtime.js');
      const names = ['engine.core.wasm', 'engine.core2.wasm', 'engine.core3.wasm', 'NewCMMath-Regular.otf', 'NewCMMath-Bold.otf', 'NewCMMath-Book.otf'];
      const assets = Object.fromEntries(await Promise.all(names.map(async (name) => [name, new Uint8Array(await (await fetch(`/${name}`)).arrayBuffer())])));
      await runtime.activate(assets);
      return runtime.render('= hello from Notework');
    });
    assert.match(result.svg, /<svg/);
    assert.equal(result.diagnostics.filter((item) => item.severity === 'error').length, 0);
  } finally { await browser.close(); server.close(); }
});
