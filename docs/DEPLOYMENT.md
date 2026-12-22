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

4. In `.env.local`, put your own email in `SUPER_ADMIN_EMAIL`. Then fill in `DATABASE_URL` with that URI, then the Supabase address, publishable key and secret key from **Project Settings > API Keys**.
5. In Supabase, open **Database > Settings > SSL Configuration** and download the certificate. Save it in the project folder as `supabase-ca.crt`.
6. Run `npm run setup`. It creates the tables, security rules and starting data. It is safe to run twice.

### Sign-in settings (Authentication)

- **URL Configuration:** set Site URL to `https://explorekatytx.com`. Add the redirect URLs `https://explorekatytx.com/**` and your Vercel address with `/**`.
- **Email templates:** replace the link in each template so it works on any device:
  - Confirm sign up: `{{ .SiteURL }}/auth/confirm/?token_hash={{ .TokenHash }}&type=email&next=/dashboard/`
  - Reset password: `{{ .SiteURL }}/auth/confirm/?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password/`
- **SMTP:** add your own mail service (Resend, for example). Supabase's built-in mail is only for testing and sends very few messages, so real visitors would not get their confirmation email.
- **Passwords:** set the minimum length to 10.

## 2. GitHub

```bash
git clone https://github.com/kitimpya/katytx.git
```

The code is already there. The repository is public, so anyone can read it. To hide it, open **Settings > General > Danger Zone > Change visibility**. `.env.local` is never uploaded.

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

## 4. Your super administrator account

1. Register on the live site with the address you put in `SUPER_ADMIN_EMAIL`, then confirm your email. You are super administrator from that moment.
2. Sign in, open `/admin/`, then turn on **Two-step sign-in** in Profile Settings. After that, nothing private opens without the code.

Only you can add or remove other administrators, in Admin > Users. If you skipped `SUPER_ADMIN_EMAIL`, register first, then run `npm run make-admin -- you@example.com`.

## 5. Newsletter

Sign-ups are saved from the first day. To send:

1. Add your domain in [Resend](https://resend.com) and wait until it is verified.
2. In Vercel, add `RESEND_API_KEY` and `NEWSLETTER_FROM`, for example `Explore Katy TX <news@explorekatytx.com>`, then redeploy.
3. In Admin > Newsletter, add your postal address. U.S. law requires one in every newsletter.
4. Press **Email a confirmation link to people waiting**. Only confirmed people get the newsletter.

## 6. After launch

- Add the site to Google Search Console and submit `https://explorekatytx.com/sitemap.xml`.
- In Admin, open Website Settings and set your contact email. The default, info@explorekatytx.com, must exist before you use it.
- Turn on daily backups in Supabase (paid plan), or export your listings to CSV each week.
