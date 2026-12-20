# Search discovery for Suren Ayvazyan / RZY

The public portfolio is at https://rzy.is-a.dev/.
Its identity metadata associates **Suren Ayvazyan**, **RZY**, **count-rzy**, and **COUnT** with one person.
These changes do not alter the page's visual design.

## Repository checks

The static export must include:

- `robots.txt` pointing to `https://rzy.is-a.dev/sitemap.xml`
- `sitemap.xml` containing only the canonical home and archive URLs
- `ProfilePage` structured data, with one `Person` as `mainEntity`
- Canonical links on both pages, and matching name/alias metadata

Run `npm run check && npm test && npm run build && npm run check:export` before merging.
After deployment, verify that both public crawl files return HTTP 200 and that the JSON-LD is present in the rendered HTML.

## Google Search Console: account owner steps

Search Console is an external Google service. Adding a repository file does **not** automatically verify ownership or submit the sitemap.

1. Sign in at https://search.google.com/search-console with the Google account intended to manage the site.
2. Add a **URL-prefix** property: `https://rzy.is-a.dev/`.
3. Complete one of the ownership-verification methods shown by Google. For HTML-file or meta-tag verification, use the *exact* token generated for that property. Do not invent a token or commit account credentials. The Cloudflare-owned `pages.dev` parent domain is not a domain you can verify via its DNS.
4. In **Sitemaps**, submit `https://rzy.is-a.dev/sitemap.xml`.
5. In **URL Inspection**, inspect `https://rzy.is-a.dev/` and `https://rzy.is-a.dev/archive/`; use **Request indexing** where available.
6. Check Indexing, Search results, and any structured-data warnings after Google has processed the pages.

Google indexing, rankings, Search AI Overviews, and exact snippets are not guaranteed. Do not manufacture duplicate profiles or unverifiable biographical information just to increase search exposure.

Reference: https://developers.google.com/search/docs/monitor-debug/search-console-start/

## Domain migration

Keep the previous Cloudflare Pages URL available as the underlying hosting address. Switch canonical URLs and the Search Console URL-prefix property to `https://rzy.is-a.dev/` only after HTTPS serves the site correctly at both `/` and `/archive/`. Retain the prior Search Console property for historical performance comparison.
