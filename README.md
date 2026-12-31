# WebTabOS 2.2.2 · Community edition

## News links · 2.2.2

The v2.2.2 release passed a physical iPad 2 check on 31 December 2026.
In the demo, adding Cebu City showed Philippine national links to Philstar
and GMA alongside local DuckDuckGo Lite search. Individual publisher pages
remain unverified on legacy Safari.

Choose cities in **Weather → Manage cities**, then open **News** from Home.
Select a city, World or Business / Markets. **Manage links** lets you rename
a publisher, replace its address, add a picture, change its position or hide
it. Select **Done** to read. Use Safari Back after visiting a publisher.
Beyond the seven city presets, DuckDuckGo Lite searches for the city on tap.
Where available, country-wide publishers appear separately. Saved groups
keep their own links. Restore a group only if you want to discard its edits.

In Weather, copy the Local backup text before changing devices. It includes
city order and edited links, even hidden ones. Keep it private. Paste it,
choose **Load backup**, review, then save. Older city-only backups retain links.
Pictures stay on this device. See the [News spec](apps/news/spec.md).


[Project website](https://webtabos.com/) · [Try the public demo](https://demo.webtabos.com/)

A browser home screen with ten tiles. Use Calendar, Daily pause, Letter Cove, Mini Sudoku, Pocket palette, Word Trail, Coastlines, Guide mock, Weather and News. Weather uses real city names and fictional readings. News link pictures stay on the device. No account, upload, model, telemetry or live feed. Guide mock starts off and offers fixed tips when enabled. Code is [MIT](LICENSE). Original docs, content and art are [CC BY 4.0](LICENSE-CC-BY-4.0.txt) by WebTabOS contributors. Read the [scope and credit](NOTICE.txt) and [dependency notices](THIRD-PARTY.md). See [provenance](PROVENANCE.md).

## Run locally
Use Node 24 and npm in the unpacked source root.

    npm ci --ignore-scripts
    npm run validate
    npm run build
    npm run serve

Open http://127.0.0.1:8080/ and stop with Ctrl+C. Serve site/ separately for the project homepage. Read the [builder guide](site/guide.html) for editing, manifest fields, offline limits, contribution and hosting. No scheduled job is needed. Daily pause starts with fourteen dated sample cards, then rotates through 21 original prompts based on the date in UTC+8; it keeps working beyond 4 January 2027 without a feed or rebuild. Preferences and game progress can disappear if browser data is cleared. Keep the tab open for offline play. Reconnect to launch apps. Stop on certificate warnings. Legacy hardware and assistive technology require device testing.

## Extend and test
Edit apps/pocket-palette/style.css or run the following to add a tile without editing the launcher.

    npm run new-app -- tide-notes "Tide Notes"
    npm run build
    npx playwright install chromium webkit
    npm test

Use a fresh ID and keep the folder and manifest ID identical. Update the app spec, code, art provenance and tests together. Use ES5, local assets, plain text and accessible controls. Review every contribution because all scripts share an origin. Never add secrets or personal data. Tests run in isolated browser profiles and temporary build folders.

## Self-host
Run npm run build for standalone use or npm run build:demo for the sample demo. Each replaces dist. Use distinct trusted HTTPS origins with the matching _headers rules. Deploy only dist contents, retain the previous build and roll back atomically. Run node tests/demo.cjs after building the demo. The project website is a separate static tree in site/. Each self-hosted copy uses its own origin and browser storage. The sample edition does not depend on a managed feed or private deployment; future live integrations will require their own configuration. Verify the repository and demo destinations before publishing it.

## Contribute
See [security and privacy](SECURITY.md) and the contributor section of the builder guide. Include focused tests and provenance with every change. By submitting original contributions, confirm you have permission to provide them under the applicable terms in NOTICE.txt. For isolated demo testing, use a fresh unmodified checkout, run npm run build:demo, then node tests/demo.cjs. The demo test expects exactly ten tiles.

## Weather samples

Open Weather → Manage cities. Start with New York City, London, Hong Kong, Johannesburg and São Paulo. Search by city or alias, check the region and choose up to ten places. Save your order or copy a local backup. New searches may need a connection. Clearing browser data can erase your list.

Self-host over HTTPS using the complete dist directory including geo, serving JSON as application/json. The included geography is pinned and requires no service or key. Forecasts are fictional. A live feed would require a separate implementation, permission to display the data, server-side secrets and request limits. Never put credentials into a browser build.
