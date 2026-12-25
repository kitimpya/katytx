# Put Explore Katy TX online with HCode

You need your Supabase project, this GitHub repository and HCode. Nothing has to be installed on your computer.

## 1. Collect four values from Supabase

| Value | Where in Supabase |
| --- | --- |
| Project URL | Project Settings > API Keys (or Connect) |
| Publishable key | Project Settings > API Keys |
| Secret key | Project Settings > API Keys. Never share it |
| Database address | Connect > Session pooler. Copy the URI and put your database password in it |

## 2. Create the app in HCode

Choose the repository `kitimpya/katytx`, branch `main`, **Dockerfile** mode, root `/`, context `/` and port **80**. Leave the build and start commands and the health check path empty. HCode's automatic build also works. Give the app at least 1 GB of memory if your plan allows it.

Add these environment variables:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://www.explorekatytx.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key |
| `SUPABASE_SECRET_KEY` | Secret key |
| `DATABASE_URL` | Database address, for the first start only |
| `SUPER_ADMIN_EMAIL` | Your own email |

They are read when the site starts. The public ones are also used by the build, see Speed below.

## 3. Deploy

On the first start, the site creates its tables, security rules and the Katy data by itself. In the HCode log you should see `Ready: 1220 businesses, 118 schools, 79 attractions, 75 pages.` and then `The site is ready.`

After that, **delete `DATABASE_URL`** in HCode. The running site does not need it. Put it back for one start whenever an update adds a file to `supabase/migrations`. It never repeats finished steps or replaces your data.

Point `explorekatytx.com` at HCode and turn on HTTPS.

## 4. Sign-in settings in Supabase (Authentication)

- **URL Configuration:** set Site URL to `https://www.explorekatytx.com` and add the redirect URL `https://www.explorekatytx.com/**`.
- **Email templates:** replace the link in each template:
  - Confirm sign up: `{{ .SiteURL }}/auth/confirm/?token_hash={{ .TokenHash }}&type=email&next=/dashboard/`
  - Reset password: `{{ .SiteURL }}/auth/confirm/?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password/`
- **SMTP:** turn on custom SMTP with Resend: host `smtp.resend.com`, port `465`, user `resend`, password = a Resend API key, sender `notifications@explorekatytx.com`. Supabase's built-in mail sends very few messages, so visitors would not get their confirmation email.
- **Passwords:** set the minimum length to 10.

## 5. Your super administrator account

1. Register on the live site with the address in `SUPER_ADMIN_EMAIL` and confirm your email. If you already made the account in Supabase, just sign in.
2. Open `/admin/`, then turn on **Two-step sign-in** in Profile settings.

Only you can add or remove other administrators, in Admin > Users.

## 6. Email and newsletter

1. Verify your domain in [Resend](https://resend.com).
2. In HCode, add `RESEND_API_KEY`, then restart. Mail comes from `notifications@explorekatytx.com`; set `MAIL_FROM` to change it. Administrators, owners and visitors then get their notifications by email too.
3. In Admin > Newsletter, add your postal address. U.S. law requires one in every newsletter.
4. Press **Email a confirmation link to people waiting**. Only confirmed people get the newsletter.

## Google Maps photos (optional)

Business pages without a cover can show a photo straight from Google. Only Google's place ID is stored, as its rules require.

1. In [Google Cloud](https://console.cloud.google.com/), make a project and turn on billing. Google asks for a card.
2. Turn on **Places API (New)** and **Maps Embed API**.
3. Make two keys under APIs and Services > Credentials:
   - First key: limit it to Places API (New). Add it in HCode as `GOOGLE_PLACES_KEY`.
   - Second key: limit it to the Maps Embed API and to your website address. Add it as `GOOGLE_EMBED_KEY`.
4. In Google Cloud > Quotas, set a low daily limit for Places API as a second safety net. Add a budget alert too.
5. Deploy. Admin > Cover Photos shows how many photos were used this month.

The site stops at 950 photos a month. Google gives 1,000 free and charges for more. Change `GOOGLE_PHOTOS_PER_MONTH` to raise it.

## 7. After launch

- Add the site to Google Search Console and submit `https://www.explorekatytx.com/sitemap.xml`.
- Turn on daily backups in Supabase (paid plan), or export your listings to CSV each week.
- After each push to GitHub, press **Redeploy** in HCode.
- Run one copy of the site. With two or more, a saved change can take up to an hour to show on the others.

## Speed

- The build makes every page, so the live server only sends finished files. For this, the public values `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` must also reach the build. The build log says "All pages were made with live data" when they do. If it says "No database during the build", the server makes the pages after each start, slowly, to leave room for visitors.
- Never pass `SUPABASE_SECRET_KEY` to the build.
- Links load their page before the click: when you point at them, when a menu opens, and for the main menu while the page is idle. See `src/components/site/preload.tsx`.
- Photos are stored as WebP in two sizes, 1200 and 400 pixels wide, and go straight from Supabase to the visitor.
- Saving in a dashboard changes the affected pages at once. Other pages answer instantly and renew themselves in the background.
- Keep the app and the Supabase project in regions close to each other.

## Badges

The badge pictures are in `public/badges`, drawn by `python3 scripts/brand/badges.py`. Badges need the database update `20261223000007_session_badges.sql`. The site works without it, but badges cannot be given until it has been run.
