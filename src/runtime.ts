import { CompileError, createTypstCompiler, type TypstCompiler } from 'typst-wasm';

export interface Diagnostic { severity: 'error' | 'warning'; message: string; from?: number; to?: number }

let compiler: TypstCompiler | undefined;

export async function activate(assets: Record<string, Uint8Array>) {
  const module = (name: string) => WebAssembly.compile(assets[name]);
  compiler = await createTypstCompiler({ backend: 'jspi', packageCache: false, coreModules: {
    'engine.core.wasm': module('engine.core.wasm'),
    'engine.core2.wasm': module('engine.core2.wasm'),
    'engine.core3.wasm': module('engine.core3.wasm')
  }});
  await compiler.addFonts(...['NewCMMath-Regular.otf', 'NewCMMath-Bold.otf', 'NewCMMath-Book.otf'].map((name) => assets[name]));
  await compiler.addSource('main.typ', '');
  await compiler.setMain('main.typ');
}

export async function render(source: string): Promise<{ svg: string; diagnostics: Diagnostic[] }> {
  if (!compiler) throw new Error('Typst is not activated.');
  try {
    await compiler.addSource('main.typ', source);
    const output = await compiler.compile({ main: 'main.typ', format: 'svg' });
    return { svg: output.pages.map((page) => page.output).join('\n'), diagnostics: output.diagnostics };
  } catch (error) {
    const diagnostics = error instanceof CompileError ? error.diagnostics : [{ severity: 'error' as const, message: error instanceof Error ? error.message : String(error) }];
    return { svg: '', diagnostics };
  }
}

export function highlightRules() {
  return {
    comment: '//.*$', string: '"(?:[^"\\\\]|\\\\.)*"', keyword: '#(?:let|set|show|if|else|for|while|import|include|return|context)\\b',
    heading: '^=+\\s.*$', math: '\\$[^$]*\\$', label: '<[A-Za-z0-9_:-]+>'
  };
}
