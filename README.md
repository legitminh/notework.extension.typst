# Typst extension for Notework

Local, signed Typst editing and rendering support for `.typ` files in Notework. The extension includes a browser-compatible Typst compiler and fonts; document contents never leave the device.

## Features

- Typst diagnostics and source colors
- SVG preview generated locally
- source, preview, mixed, and split editor modes
- a signed `.notework-extension` package usable by the native app and PWA
- no arbitrary native code or host filesystem access

## Build

Install dependencies with `pnpm install`, then run `pnpm build`. The signed package is written to `dist/typst.notework-extension`.

Signing uses Ed25519. On macOS the build reads the private key from the `notework-extension-signing-key` Keychain item for account `notework`. CI reads the same PEM from the `NOTEWORK_EXTENSION_PRIVATE_KEY` secret. The private key must never be committed. Notework contains only the public verification key.

Run `pnpm test` to validate the manifest and compile a real Typst document to SVG in Chromium.
