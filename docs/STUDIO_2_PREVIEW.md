# VORTEX Studio 2.1 Preview

This preview keeps the VORTEX TypeScript compiler and test suite from 1.3.0 and updates the browser workbench.

## UI and workflow
- Restrained graphite/slate interface with limited warm-metal accent.
- Landing page with web IDE, Termux workflow, and native-package status.
- Monaco editor with VORTEX completion snippets, file explorer, tabs, import, drag-and-drop, check, build, run, preview, and workspace export.
- Google and GitHub integration entry points are informational placeholders only. No OAuth flow or repository sync is implemented. A secure backend and provider app registration are required before enabling either integration.

## Install as an app
The Studio includes a web app manifest, SVG app icon, and service worker. Serve it from HTTPS or localhost. On supported browsers, use the Install App prompt. On iOS Safari, use Share → Add to Home Screen. On Android Chrome, use the browser menu → Install app / Add to Home screen. Browser and OS support varies.

The service worker caches the Studio shell and same-origin compiled core modules after they are fetched. Monaco is loaded from a CDN and therefore needs an internet connection unless bundled locally in a future release.

## Run on Termux
Keep the project in Termux private home storage (for example `~/VORTEX-STUDIO`), not shared Android storage, so npm can create executable links.

```sh
npm install
npm test
npm run studio
```

Then open `http://127.0.0.1:4173/studio/`.

## Release status
This is a preview, not a signed native installer. PWA installation is available only where the browser supports it. Windows, Linux, macOS, Android APK, and iOS native packages require separate platform builds, testing, and (where applicable) signing. Google and GitHub are planned, not connected in this version.
