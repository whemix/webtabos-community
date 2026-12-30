# Security and privacy

Host each edition at the root of its own HTTPS origin. Do not share sign-in cookies or store confidential material there. This is a public static app with no authentication boundary. The sample demo uses only generated scenes and fixed local tips. It has no file picker, upload target, external model or analytics. Web hosts can still see ordinary requests, and the device keyboard or browser may retain information. Use only the example commands. Settings and game progress can be viewed or changed by others with the same browser profile. Clearing site data removes them.

Every app runs with the origin’s privileges. A compromised app, hosting account or build dependency can read browser storage or mislead users. A storage prefix is not a security boundary. Review every asset, dependency change, manifest and script. Keep the lockfile, ignore dependency installation scripts, reject untrusted content and avoid third-party scripts. Serve the supplied security headers and preserve strict MIME types, 404s and HTTPS. Check the live responses because some hosts ignore _headers. Never expose a development server or deploy source as a website. Replace the entire build on rollback. Recheck cached data and storage compatibility.

Older operating systems lack security updates. Use a supported device for sensitive tasks. Stop on certificate warnings. Use private vulnerability reporting on GitHub if enabled, or request a private contact channel without disclosing the issue. Never attach private data or credentials.

## Hosted project website

The portable site/ tree keeps analytics disabled. Only the hosted project pages at webtabos.com use Cloudflare Web Analytics for aggregate visits and performance without analytics cookies. Edge providers may separately log ordinary requests. This exception does not apply to demo.webtabos.com. The project site saves the theme locally when possible.

For the proxied apex only, run `node scripts/hosted-site.js ../hosted-site` from the source root with a fresh output directory. The only output difference is _headers. Allow the exact HTTPS beacon.min.js path and its slash-delimited version suffix on static.cloudflareinsights.com. Same-origin connections support /cdn-cgi/rum. Cloudflare handles injection at the edge. Do not add a token, inline script or extra origins. The hosted script runs with page privileges. Keep the project website isolated from apps and private storage. A legacy browser may reject the script and should still display the website.

Check the final HTML, CSP, network requests, cookies and analytics dashboard after the host change. If a different path or endpoint appears, stop for review. Keep the demo excluded and leave other hosts unchanged. See https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/.

Weather search loads numbered static files from the same origin. The browser keeps the search text locally, but requested file numbers can hint at a region or name in edge logs. Backups contain only public geographic identifiers and can still reveal places of interest. Keep them private.
