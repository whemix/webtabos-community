# Tablet home · FR-02/06/08
- HOME-01 Display local time, date, release and legible app tiles. One activation opens an app. Home returns to launcher. Support touch and keyboard, ≥44px controls and both target orientations.
- HOME-02 Settings allow changing contrast theme, toggling visibility and restoring defaults. Immediate changes survive normal reload when available. Temporarily apply settings if storage fails. Preserve unreadable records until explicit reset. New apps default visible.
- HOME-03 If registry is empty or all apps hidden, explain how to recover. On malformed, stale, expired or offline registry show a safe message with retry. No app code runs at home.
Verify tests/ui.js then repeat on physical Safari before release. No offline cold start guarantee.

- HOME-04 (1.0.1) After an app finishes loading, its Home link returns to the full launcher with zero requests, even without a reliable connectivity signal. Restore persisted preferences and stop the previous app timer. While reported offline, explain why app links require reconnection. After reconnection allow normal navigation. No promise of offline cold start, browser Back, reload, new app launch, or recovery after a discarded tab. Verify tests/offline-home.js and hardware checks in the builder guide.

- HOME-05 The saved Settings preference applies to Home, Settings and every built-in app, including after navigation, rotation, reload and return. Preserve existing app classes and validated v1 records. Respect storage changes while a page remains open. Without writable storage, temporary changes are page-local. Keep swatches and artwork faithful to their original colours. Verify text contrast, labelled targets and game state in tests/theme.js and tests/focus.js.
