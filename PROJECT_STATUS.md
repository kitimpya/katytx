# Project status

Last updated December 23, 2026.

## Finished

| Phase | Status |
| --- | --- |
| 1. Setup, database, sign-in, design | Done |
| 2. Homepage, navigation, directory, listings, search, maps | Done |
| 3. Administrator dashboard and content management | Done |
| 4. Business owner dashboard | Done |
| 5. Visitor dashboard | Done |
| 6. Analytics and event tracking | Done |
| 7. CSV import and export, with undo | Done |
| 8. Tools and landing pages | Done |
| 9. SEO, speed, tests | Done. Deployment needs your accounts |

Added from the Katy Magazine and keyword review: jobs hub with employer links, weather page, shopping, Buc-ee's and Katy Mills pages, hospitals, apartments, churches and other directory categories.

### Test results

- 30 logic and permission tests: pass
- 115 browser checks across all four dashboards: pass
- 1,635 public pages crawled: no broken links, duplicate titles or missing descriptions
- Lighthouse, simulated mobile: performance 91 to 98, accessibility 100, SEO 100

## Left for you

1. Deploy. See `docs/DEPLOYMENT.md`.
2. Add photos. Only the homepage has one. Nothing else could be confirmed as free to use.
3. Verify the busiest listings first: hospitals, restaurants, hotels. Imported listings say "Not yet verified by us".
4. Fill empty categories: plumbers, electricians, photographers, halal.
5. Confirm kids-eat-free, happy hour and deals, and add events. Those pages stay hidden from Google until they have content.
6. Have a lawyer read the Privacy Policy and Terms.

## Not connected until you add a key

| Feature | Setting | Until then |
| --- | --- | --- |
| Live driving routes in the distance tool | `ROUTING_URL` | Shows straight-line distance and says so. The four main city pages already have road distances |
| Texas average gas price | `EIA_API_KEY` (free) | Visitors type the price |
| Google Analytics 4 | `NEXT_PUBLIC_GA_ID` | The built-in analytics works without it |
| Visitor locations | None, comes from Vercel | Empty on a local computer |

## Known limits

- Large CSV files import at roughly 50 rows every few seconds. Keep the tab open.
- Text that contains a table opens as HTML in the editor, to keep the table intact.
- "Open now" appears on a business page, in search and after you filter. Stored category pages leave it out because it could be out of date.
