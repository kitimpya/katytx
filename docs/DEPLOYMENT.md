# Put Explore Katy TX online

Allow about an hour. You need accounts at Supabase, GitHub and Vercel, and Node.js 22 on your computer.

## 1. Supabase

1. Open your Supabase project.
2. Click **Connect**, choose **Session pooler**, and copy the URI. Put your database password in it.
3. On your computer, in the project folder:

   ```bash
   npm install
   cp .env.example .env.local
   ```

4. In `.env.local`, fill in `DATABASE_URL` with that URI, then the Supabase address, publishable key and secret key from **Project Settings > API Keys**.
5. Run `npm run setup`. It creates the tables, security rules and starting data. It is safe to run twice.

### Sign-in settings (Authentication)

- **URL Configuration:** set Site URL to `https://explorekatytx.com`. Add the redirect URLs `https://explorekatytx.com/**` and your Vercel address with `/**`.
- **Email templates:** replace the link in each template so it works on any device:
  - Confirm sign up: `{{ .SiteURL }}/auth/confirm/?token_hash={{ .TokenHash }}&type=email&next=/dashboard/`
  - Reset password: `{{ .SiteURL }}/auth/confirm/?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password/`
- **SMTP:** add your own mail service (Resend, for example). Supabase's built-in mail is only for testing and sends very few messages, so real visitors would not get their confirmation email.
- **Passwords:** set the minimum length to 10.

## 2. GitHub

```bash
git remote add origin https://github.com/YOUR-NAME/explore-katy-tx.git
git push -u origin main
```

Make the repository private. `.env.local` is never uploaded.

## 3. Vercel

1. **Add New > Project**, then import the repository. Vercel recognizes Next.js.
2. Under **Environment Variables**, add these for Production and Preview:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SITE_URL` | `https://explorekatytx.com` |
   | `NEXT_PUBLIC_SUPABASE_URL` | From Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | From Supabase |
   | `SUPABASE_SECRET_KEY` | From Supabase. Mark it Sensitive |

   Do not add `DATABASE_URL`. The optional ones are explained in `.env.example`.
3. Deploy, then add `explorekatytx.com` under **Domains** and copy the DNS records to your registrar.

`vercel.json` runs the server code in London, next to your Supabase project. If you ever move the database, change that region too. Vercel's free plan is for non-commercial use, so check its terms before you earn money from the site.

## 4. Your administrator account

1. Register on the live site and confirm your email.
2. On your computer: `npm run make-admin -- you@example.com`
3. Sign in, open `/admin/`, then turn on **Two-step sign-in** in Profile Settings. After that, the database itself refuses administrator work without the second step.

## 5. After launch

- Add the site to Google Search Console and submit `https://explorekatytx.com/sitemap.xml`.
- In Admin, open Website Settings and set your contact email. The default, info@explorekatytx.com, must exist before you use it.
- Turn on daily backups in Supabase (paid plan), or export your listings to CSV each week.
