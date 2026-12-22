# Explore Katy TX

Local guide and business directory for Katy, Texas. Next.js, TypeScript, Tailwind CSS, Supabase and MapLibre.

- **Put it online:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) (Supabase, HCode, administrator account)
- **What is finished and what is left:** [PROJECT_STATUS.md](PROJECT_STATUS.md)

## Run it on your computer

You need Node.js 22 or newer and Docker.

```bash
npm install
npx supabase start          # local database, sign-in and storage
cp .env.example .env.local  # then paste the local values that the last command printed
npm run db:reset            # tables, Katy data and sample accounts
npm run dev                 # http://localhost:3000
```

Sample accounts exist only in the local database. The script refuses to run against a live project.
Password for all: `local-test-only-1`

| Email | Opens |
| --- | --- |
| admin@example.test | `/admin/` |
| owner@example.test | `/dashboard/business/` |
| visitor@example.test | `/dashboard/` |

## Commands

| Command | What it does |
| --- | --- |
| `npm run setup` | Creates the database in a new Supabase project. On HCode this runs by itself when `DATABASE_URL` is set |
| `npm run make-admin -- you@example.com` | Makes a registered person an administrator |
| `npm run typecheck`, `npm run lint`, `npm test` | Code checks, logic tests and permission tests |
| `npm run test:e2e` | Browser test of every main workflow. Run `db:reset`, `build` and `start` first |
| `npm run test:account` | Password reset, two-step sign-in and account deletion |
| `npm run test:extras` | Brand page, Spanish, phone menu bar, map icons and newsletter. The start command is at the top of the file |
| `npm run icons` | Rebuilds the category icons after you edit `scripts/icons/categories.json` |
| `npm run test:links` | Visits every public page and link |

## Where things are

| Folder | Contents |
| --- | --- |
| `src/app/(site)` | Public pages. `[...path]` serves every landing page, category, school, event and guide |
| `src/components/pages` | Page layouts, chosen by the "Layout" of each page in Admin > Pages |
| `src/components/tools` | ZIP finder, maps, distance, fuel, prayer times, time, weather, calendar |
| `src/app/admin`, `src/app/dashboard` | The four dashboards |
| `src/lib/admin/resources.ts` | The fields shown for each content type in Admin. Add a field here and in a migration |
| `src/app/actions` | Everything that saves data. Each action checks who is asking |
| `supabase/migrations` | Tables, Row Level Security, search and reports |
| `supabase/seed/reference.sql` | Starting Katy data, built by `scripts/seed-builder` |

## Brand, icons and Spanish

- **Brand:** logo files are in `public/brand` and shown on `/brand/`. Colors are at the top of `src/app/globals.css`. The scripts that drew the logo files and the Texas footer are in `scripts/brand`.
- **Icons:** bold [Lucide](https://github.com/lucide-icons) icons. Social network logos come from [coloured-icons](https://github.com/dheereshag/coloured-icons).
- **Spanish:** the words are in `public/i18n/es.json`, English on the left and Spanish on the right. `#` stands for any number. Text that is not in the list stays in English. A link ending in `?lang=es` opens in Spanish.

## How it stays safe and fast

- Permissions live in the database (Row Level Security), so a mistake in a page cannot expose or change private data.
- Public pages are stored as static HTML. They refresh when you save something in a dashboard, and once an hour.
- Reviews, listings, events, jobs and offers always wait for approval.
- Empty categories and listings without an address or description are hidden from Google until they have content.

## Data and credits

| Data | Source | Terms |
| --- | --- | --- |
| Basic listings, parks, places | OpenStreetMap contributors | [ODbL](https://www.openstreetmap.org/copyright). Keep the footer credit. If you publish the data itself, share it under the same license |
| Boundaries, population | U.S. Census Bureau | Public domain |
| Public and private schools | National Center for Education Statistics | Public domain |
| Weather | National Weather Service | Public domain |
| Map tiles | OpenFreeMap | Free, credit shown on the map |
| Icons | Lucide and Lucide Lab | ISC |
| Social network logos | coloured-icons by Dheeresh Agarwal | MIT. The logos belong to their companies |
| Homepage photo | LaCenterra Clock Tower by Codelongandpros, Wikimedia Commons | CC0 |
