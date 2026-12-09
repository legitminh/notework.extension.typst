import { $typst, TypstSnippet } from '@myriaddreamin/typst.ts/contrib/all-in-one-lite';

export interface Diagnostic { severity: 'error' | 'warning'; message: string; from?: number; to?: number }

let active = false;

export async function activate(assets: Record<string, Uint8Array>) {
  if (active) return;
  $typst.setCompilerInitOptions({ getModule: () => assets['compiler.wasm'] });
  $typst.setRendererInitOptions({ getModule: () => assets['renderer.wasm'] });
  $typst.use(TypstSnippet.disableDefaultFontAssets(), TypstSnippet.preloadFonts(
    ['NewCMMath-Regular.otf', 'NewCMMath-Bold.otf', 'NewCMMath-Book.otf'].map((name) => assets[name])));
  active = true;
}

export async function render(source: string): Promise<{ svg: string; diagnostics: Diagnostic[] }> {
  if (!active) throw new Error('Typst is not activated.');
  try {
    return { svg: await $typst.svg({ mainContent: source }), diagnostics: [] };
  } catch (error) {
    return { svg: '', diagnostics: [{ severity: 'error' as const, message: error instanceof Error ? error.message : String(error) }] };
  }
}

export function highlightRules() {
  return {
    comment: '//.*$', string: '"(?:[^"\\\\]|\\\\.)*"', keyword: '#(?:let|set|show|if|else|for|while|import|include|return|context)\\b',
    heading: '^=+\\s.*$', math: '\\$[^$]*\\$', label: '<[A-Za-z0-9_:-]+>'
  };
}
