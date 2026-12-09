import test from 'node:test';
import assert from 'node:assert/strict';
import manifest from '../extension.json' with { type: 'json' };

test('manifest scopes Typst files and all editor modes', () => {
  assert.deepEqual(manifest.fileExtensions, ['typ']);
  assert.deepEqual(manifest.renderModes, ['source', 'preview', 'mixed', 'split']);
  assert.equal(manifest.schema, 1);
});
