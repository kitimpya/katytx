# Internal links

The site links its own pages automatically. It follows [Google's link advice](https://developers.google.com/search/docs/crawling-indexing/links-crawlable): normal `<a href>` links, words that describe the page, related pages only, and every page linked from at least one other page.

- **Related pages** (`src/lib/links.ts`, shown by `src/components/site/related.tsx`): under every business, category, school, attraction, neighborhood, ZIP code, event, guide and topic page. It uses the ZIP code, neighborhood, category family and topic. Lists go around in a circle (`ring`, `spread`), so every page in a group gets a fair share.
- **Links inside texts** (`src/lib/autolink.ts`): names of our pages become links in guides, page texts, business descriptions and answers. Each page is linked once, never to itself, never in headings, and up to the limit set by the administrator. The stored text is not changed.
- **Complete listings first**: "Nearby" and "More" show businesses with an address before those without, because listings without one stay out of Google.
- **Admin > Internal Links**: turn text links on or off, set the limit, add your own words, block words, and check the whole site for broken links and pages with few links.

New content joins by itself. To add another name for a page, use the admin page or `ALSO` in `src/lib/links.ts`.
