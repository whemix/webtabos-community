# FR-07 · dated sample content
- DATA-01 Only version 1 original synthetic schedules, UTC+8 calendar dates, exact keys, a fourteen-day window, bounded plain text, fixed provenance and no links. Reject bad dates, duplicate days, future issue dates, excess size and unsafe files before replacing a build.
- DATA-02 Daily generation runs at 00:05 UTC+8 only when explicitly started locally. Produce a review candidate separate from the packaged source. Never publish. Invalid changes leave the last good output intact.
- DATA-03 A same-origin JSON request gets at most five seconds. On failure use a previously validated in-memory schedule or the prior packaged sample. Mark stale and offline states clearly. An authentication response clears the view with an unavailable message. Do not persist content in browser storage.
- DATA-04 Keep Home independent of content. No third-party requests or user identifiers. Keep private no-store headers on new files. Verify headers on direct paths.
Verification: tests/content.js, tests/content-ui.js, tests/offline-home.js and README.md.
