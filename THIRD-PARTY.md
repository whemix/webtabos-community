# Third-party notices

The websites ship no third-party JavaScript, fonts, photos, model, analytics or package binaries. System fonts and glyphs come from the device. These locked development tools are installed separately and retain their own terms.

| Package | Version | Licence | Purpose |
| --- | --- | --- | --- |
| acorn | 8.15.0 | MIT | ES5 parser |
| playwright | 1.61.1 | Apache-2.0 | Browser tests |
| playwright-core | 1.61.1 | Apache-2.0 | Browser driver |
| fsevents | 2.3.2 | MIT | Optional macOS support |

Use the exact package sources and integrity values in package-lock.json. Retain upstream copyright, licence and notice files if redistributing any dependency. Playwright browser builds, Node.js, npm and OS components are separate downloads subject to their own notices. Creative Commons provides the CC BY 4.0 legal text. Its inclusion does not imply endorsement.

## City catalogue

[GeoNames](https://www.geonames.org/) contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The 2026-12-29 snapshot uses cities5000.zip and admin1CodesASCII.txt from the [official dump directory](https://download.geonames.org/export/dump/). Changes include selecting fields, resolving regions, adding aliases, deduplicating, sorting and omitting a duplicate record with a link. No endorsement implied. Distribute the attribution in credits.txt with the data.

## News directory

Publisher names identify external destinations. The reviewed list is in
[the preset file](apps/news/presets.json) and [the national map](apps/news/app.js). No logos, articles, photographs
or headlines are supplied by those sites to the app. The DuckDuckGo Lite
search link opens only on selection. Some Straits Times and Folha stories
may require payment. Site availability and legacy Safari support vary.
No publisher account or API key is needed to use the directory.

Country labels in apps/news/countries.json were generated with Node 24
Intl.DisplayNames in English for country codes in the existing GeoNames
catalogue. No locale library is loaded on the tablet.

National defaults reuse Singapore, Philippine, Hong Kong and South African
publisher pages. Sky News UK, NPR Text, Agência Brasil and ANTARA English
cover the UK, US, Brazil and Indonesia respectively. These external sites
control their content and may also cover international news.
