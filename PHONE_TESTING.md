# Run Atlas.OS on your phone

Atlas remains the same browser app and SwiftUI iOS host. This release adds a manifest, icons and an offline worker to the browser build. Your existing data stays with the browser origin it was recorded on. Use Privacy & Account → Export data and Import backup if you want to move it to the phone’s browser.

## GitHub Pages

Create or connect an Atlas.OS repository. Use the supplied clean source snapshot if publishing a new GitHub repository. It excludes local history, personal reference images, personal demo fields, exports, and credentials. Commit the source to `main`, including `.github/workflows/pages.yml`, then set Settings → Pages → Build and deployment → Source to GitHub Actions. Run the Deploy Atlas to GitHub Pages workflow if the initial push preceded that setting.

Every production build uses `node scripts/build.js --web-only`. CI tests the source and publishes only `dist/web`. The manifest, worker and assets are relative to the site root so project sites work under a repository path. Open the published root and then directly open and reload `<published-root>/#nutrition`.

## Install on iPhone

Open the HTTPS link in Safari. Use Share → Add to Home Screen, enable Open as Web App if shown, then select Add. Use the icon from the home screen. Verify the top status area and home indicator, open Nutrition and log a meal, then open Alfred and check that the keyboard leaves its composer accessible. Relaunch from the icon and verify your test entry is still present.

## Hosting

Static hosting serves tracking, local storage, offline load after the first visit, and on-device Alfred. Connected Alfred uses a separate authenticated HTTPS backend. Keep provider credentials server-side. The Apple Health and local notification bridges belong to the separate Xcode app.
