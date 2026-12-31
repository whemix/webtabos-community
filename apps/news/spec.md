# News links · 2.2.2 review candidate

This directory supersedes the earlier headline reader. Its entry point is Home → News.
No feed, embedded publisher page, preview, proxy, background poll or headline cache
is part of this interface. A group displays a publisher name and destination host.
Opening a page leaves this tab. Use Safari Back to return. Home works in the
loaded page offline, but launching an app or opening a publisher needs a connection.

## Acceptance

1. Select cities in Weather → Manage cities. Reopen News. Preserve the device's
   order for retained IDs and append new members. The sample build reads only
   local settings and static geography. The family build reads membership on
   entry, never saves it from News, and labels local fallback when unavailable.
2. Check Singapore, Manila, New York City, London, Hong Kong, Johannesburg and
   São Paulo by GeoNames ID. London starts with BBC alone. World and Business /
   Markets are always present. These are bookmarks only. For Jakarta and other
   cities without presets, show an explicit DuckDuckGo Lite link. Encode city
   name, country and the word news, with the country code as a fallback.
   For other cities, use the GeoNames country code to offer national links
   alongside search. Check Cebu City (Philippines), Manchester (UK), Jakarta
   (Indonesia) and Tokyo (search only). A city preset or saved group, including
   an empty group, takes precedence over country defaults. Keep groups independent.
3. Manage links on this device. Add, edit, move, hide, show or remove a row.
   A changed group retains its own ordered copy. Restore this group removes
   overrides only for that group after confirmation. Unselected cities retain
   local choices. A corrupt record disables writes. Another tab's changes and
   quota failures must leave the saved data intact.
4. Test touch, label focus, both themes, portrait and landscape, offline Home,
   external return and every publisher on the physical iPad. No device result
   is implied by automated tests. Replace or hide a destination that fails.
5. Check a valid picture and a rejected file. Reuse the bounded JPEG/PNG
   decoder and JPEG conversion. Maximum input is 4,000,000 bytes, five million
   pixels and 4,096 per side. Maximum output edge is 1,024 with 160,000 encoded
   characters per picture and eight pictures across edited groups. No album access.

## Backup contract

Weather → Manage cities → Local backup exports the draft city order and saved
News overrides. Version 1 contains only version and cities and preserves News.
Version 2 adds news, a dictionary of up to 32 edited group IDs, with at most
64 links in total. Each row contains label, url and hidden. An empty array
means deliberately empty. A missing group inherits current presets. Pictures
never enter clipboard text. A matching URL in the same group can retain a local
picture. Restoring replaces other overrides and drops unmatched pictures.

Parse at most 65,536 characters. Reject unsupported versions, unknown fields,
invalid links and repeated city IDs. Resolve roster IDs before staging. Loading
does not save. Review the order and confirm replacement explicitly. The family
city write retains the v1 protocol and last successful save wins. Do not apply
News on a rejected city save. Browser storage and a remote save cannot form one
transaction. Report local failure separately and retain the prior directory.
A later version can add a separately validated Markets section with explicit
migration from both formats. Older readers reject it without changing storage.

Run npm test, including tests/news.cjs. Use generated photos and intercepted
requests only. A publisher tap is a manual check, outside automated tests.

## Saved cities

Weather → Manage cities → Save cities updates the list. Wait for confirmation before Home.
News reads the saved order on entry, Refresh cities, resume and reconnect. Offline it uses
the last readable device copy. World and Business / Markets remain visible. Removing
a city hides its group and keeps saved links and pictures for its return. An open
editor can finish a link for later. Order and link edits stay on this device.
The demo uses local cities only.
