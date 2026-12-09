import { build } from 'esbuild';
import { zipSync, strToU8 } from 'fflate';
import { createHash, sign } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
await mkdir(dist, { recursive: true });
await build({ entryPoints: [new URL('../src/runtime.ts', import.meta.url).pathname], outfile: new URL('runtime.js', dist).pathname,
  bundle: true, format: 'esm', platform: 'browser', minify: true, external: ['./compiler.wasm'] });
const manifest = JSON.parse(await readFile(new URL('../extension.json', import.meta.url), 'utf8'));
const files = { 'runtime.js': new Uint8Array(await readFile(new URL('runtime.js', dist))) };
const engineSources = {
  'compiler.wasm': '../node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm',
  'renderer.wasm': '../node_modules/@myriaddreamin/typst-ts-renderer/pkg/typst_ts_renderer_bg.wasm'
};
for (const name of manifest.engines) {
  files[name] = new Uint8Array(await readFile(new URL(engineSources[name], import.meta.url)));
  await writeFile(new URL(name, dist), files[name]);
}
for (const name of manifest.fonts) {
  files[name] = new Uint8Array(await readFile(new URL(`../node_modules/@typst-wasm/fonts/dist/files/${name}`, import.meta.url)));
  await writeFile(new URL(name, dist), files[name]);
}
manifest.files = Object.fromEntries(Object.entries(files).map(([name, bytes]) => [name, createHash('sha256').update(bytes).digest('hex')]));
const canonical = Buffer.from(JSON.stringify(manifest));
let privateKey = process.env.NOTEWORK_EXTENSION_PRIVATE_KEY;
if (!privateKey && process.platform === 'darwin') privateKey = execFileSync('security', ['find-generic-password', '-a', 'notework', '-s', 'notework-extension-signing-key', '-w'], { encoding: 'utf8' });
if (!privateKey) throw new Error('set NOTEWORK_EXTENSION_PRIVATE_KEY or add the signing key to macOS Keychain');
const signature = sign(null, canonical, privateKey.trim().replaceAll('\\n', '\n')).toString('base64');
const archive = zipSync({ 'extension.json': canonical, 'signature.ed25519': strToU8(signature), ...files }, { level: 9 });
await writeFile(new URL('typst.notework-extension', dist), archive);
console.log(`built signed Typst extension (${(archive.length / 1048576).toFixed(1)} MB)`);
