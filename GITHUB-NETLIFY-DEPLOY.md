# VORTEX Studio — GitHub and Netlify release steps

## Upload the project source to GitHub

1. Download and extract this ZIP on your device.
2. Open the repository upload page: https://github.com/xtgxdhhhxv-droid/vortex-studio/upload/main
3. Upload the **contents** of the `VORTEX-STUDIO` folder. Do not upload only this ZIP file.
4. Commit directly to `main`.

## Publish the website

In Netlify choose **Add new project → Import an existing project**, connect GitHub, then select `xtgxdhhhxv-droid/vortex-studio`.

- Build command: `npm install && npm run build`
- Publish directory: `.`
- Environment variable: `NODE_VERSION=22`

The root site redirects to `/studio/`. The Downloads page is part of the Studio site.

## Generate desktop installers

After the source is on GitHub, open **Actions → Build desktop installers → Run workflow** to test the Windows, Linux and macOS builds. To publish public downloads, create a tag from the latest `main` commit and push it:

```bash
git tag v3.0.0-alpha.2
git push origin v3.0.0-alpha.2
```

GitHub Actions runs tests and builds platform packages. On a successful tag build, the workflow creates a GitHub pre-release and attaches `.exe`, `.AppImage`, `.deb` and `.dmg` assets. The Downloads page links point to those release assets.

## Important

- Do not upload `node_modules`, `dist`, or `dist-core`; GitHub Actions builds generated output.
- The first public release must finish successfully before the website download buttons can retrieve installers.
- Windows/macOS signing credentials are not included. Unsigned installers may show OS security warnings.
- A macOS DMG is not notarized unless Apple Developer signing/notarization secrets are configured later.
